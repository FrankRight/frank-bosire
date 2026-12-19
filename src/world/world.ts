import {
  Color,
  DirectionalLight,
  Fog,
  HemisphereLight,
  Mesh,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  Texture,
  Vector3,
  WebGLRenderer,
  type Material,
} from "three";
import { Boards } from "./boards";
import { Bus } from "./bus";
import { City, type Glow } from "./city";
import { clamp, mix } from "./kit";
import { Name } from "./name";
import { layOut } from "./route";
import { newShine } from "./shine";
import { Street } from "./street";
import { View } from "./view";

// The light at six moments from morning to night. They match the skies in sky.ts.
const LIGHT = {
  key: ["#ffedc8", "#fff6e4", "#fffaf0", "#ffcb80", "#ff9466", "#93a6ff"],
  sky: ["#c4e4ff", "#cdeaff", "#c9e7ff", "#ffdcb4", "#c585d8", "#4350a8"],
  ground: ["#c49a7c", "#b3a684", "#a6a684", "#bb8660", "#74405f", "#241d46"],
  haze: ["#dcebe6", "#d0ebee", "#c9e8f4", "#f6cb9c", "#cc6690", "#2f3379"],
  glass: ["#6c98bb", "#5c92bf", "#5289b9", "#9c7886", "#553677", "#171d47"],
  cloud: ["#ffffff", "#ffffff", "#ffffff", "#ffe4c2", "#f09ab8", "#343a78"],
  zenith: ["#6fb7f0", "#5fb0f2", "#57abf2", "#7f9be0", "#5a43ac", "#1b2360"],
  street: ["#8f8290", "#8b8390", "#88828f", "#94727a", "#5a3560", "#1d1a38"],
} as const;
const STRENGTH = { key: [3.1, 3.4, 3.5, 3.3, 2.1, 0.95], fill: [1.75, 1.85, 1.9, 1.7, 1.4, 1.5], cloud: [0.96, 0.96, 0.94, 0.92, 0.8, 0.42], night: [0, 0, 0, 0.12, 0.75, 1], spark: [1, 1, 1, 0.95, 0.6, 0.3] };
// Where the light comes from. It stays on the viewer's side, so the front of everything is lit.
const SUN = [[0.8, 0.72, 0.62], [0.5, 0.95, 0.62], [0.12, 1, 0.62], [-0.45, 0.78, 0.62], [-0.8, 0.46, 0.6], [0.4, 0.85, 0.62]] as const;

const PALETTE = Object.fromEntries(Object.entries(LIGHT).map(([name, list]) => [name, list.map((c) => new Color(c))])) as Record<keyof typeof LIGHT, Color[]>;

export type Moment = {
  now: number;
  dt: number;
  /** How far the billboards have moved, in pixels. */
  x: number;
  /** How far the bus still has to come in, in pixels. */
  entering: number;
  /** 0 is morning, 5 is night. */
  day: number;
  /** 0 at the first stop, 1 at the second, and so on. */
  p: number;
  lean: number;
  bump: number;
  look: { x: number; y: number };
};

const pause = () => new Promise<void>((done) => setTimeout(done));

/** Does the work in short turns, so the page keeps answering while the world is built. */
async function inTurns(work: Generator<void>, gone: AbortSignal) {
  let from = performance.now();
  for (const _ of work) {
    if (gone.aborted) return;
    if (performance.now() - from < 10) continue;
    await pause();
    from = performance.now();
  }
}

export class World {
  private scene = new Scene();
  private camera = new PerspectiveCamera(30, 1, 6, 620);
  private sun = new DirectionalLight("#fff", 3);
  private fill = new HemisphereLight("#fff", "#fff", 1.8);
  private glow: Glow = { lit: { value: 0 }, rise: { value: 0 }, glass: { value: new Color() }, time: { value: 0 } };
  private bus: Bus;
  private name: Name;
  private boards = new Boards();
  private city: City | null = null;
  private street: Street | null = null;
  private view: View;
  private shine = newShine();
  private touch = matchMedia("(pointer: coarse)").matches;
  private hop = 0;
  private solid = 0;
  private started = 0;
  private times: number[] = [];
  private level = 0;
  private haze = new Fog("#fff", 45, 560);

  static async create(canvas: HTMLCanvasElement, stage: HTMLElement, last: number, gone: AbortSignal) {
    // A computer without a real graphics chip would be too slow, so it keeps the drawn scene.
    const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true });
    await pause();
    if (gone.aborted) return renderer.dispose(), null;
    const world = new World(renderer, stage, last);
    await pause();
    await inTurns(world.lay(), gone);
    if (gone.aborted) return world.destroy(), null;
    // At night, when every lamp is on, so nothing is left to prepare at dusk
    const { cloud, haze } = world.light(5);
    world.street!.step(0, 0, 1);
    world.city!.step(0, cloud, haze);
    world.aim(0);
    await renderer.compileAsync(world.scene, world.camera);
    if (!gone.aborted) await inTurns(world.warmUp(), gone);
    if (gone.aborted) return world.destroy(), null;
    return world;
  }

  private constructor(
    private renderer: WebGLRenderer,
    private stage: HTMLElement,
    private last: number,
  ) {
    const { touch } = this;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, touch ? 1.75 : 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    this.view = this.look();
    this.scene.fog = this.haze;
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.setScalar(touch ? 1024 : 2048);
    this.sun.shadow.normalBias = 0.04;
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.radius = 3;
    this.bus = new Bus(this.shine, !touch);
    this.name = new Name(this.shine);
    this.scene.add(this.sun, this.sun.target, this.fill, this.bus.group, this.name.group, this.boards.group);
  }

  private look() {
    const view = new View(this.stage, this.stage.querySelector<HTMLElement>(".bus")!);
    this.renderer.setSize(view.w, view.h, false);
    return view;
  }

  /** Builds everything that depends on the size of the screen. */
  private *lay() {
    const { stage } = this;
    this.name.build(this.view, stage.querySelector<HTMLElement>(".name")!);
    yield;
    this.boards.build(this.view, stage);
    yield;
    for (const part of [this.city, this.street]) if (part) this.drop(part.group);
    this.city = new City(this.shine, this.glow);
    this.street = new Street(this.shine, this.glow.time);
    this.scene.add(this.city.group, this.street.group);
    yield;
    yield* layOut(this.view, this.city, this.street, this.last);
    // Shadows are only worked out for what the screen shows
    const { w, focus } = this.view;
    const half = (w * 36) / focus / 2 + 9;
    const { camera } = this.sun.shadow;
    Object.assign(camera, { left: -half, right: half, top: 20, bottom: -17, near: 1, far: 130 });
    camera.updateProjectionMatrix();
  }

  /** Sends everything to the graphics chip in small parts. Otherwise the first view of each thing would make the ride stutter. */
  private *warmUp() {
    const { renderer, scene } = this;
    const meshes: Mesh[] = [];
    scene.traverse((o) => o instanceof Mesh && meshes.push(o));
    const before = meshes.map((m) => [m.visible, m.frustumCulled] as const);
    meshes.forEach((m) => ((m.visible = false), (m.frustumCulled = false)));
    renderer.setViewport(0, 0, 1, 1);
    for (let i = 0; i < meshes.length; i += 5) {
      const some = meshes.slice(i, i + 5);
      some.forEach((m) => (m.visible = true));
      renderer.render(scene, this.camera);
      some.forEach((m) => (m.visible = false));
      yield;
    }
    meshes.forEach((m, i) => ([m.visible, m.frustumCulled] = before[i]!));
    // The bus's sign changes at every stop, so its first change is prepared here too
    this.bus.board("NAIROBI", true);
    renderer.render(scene, this.camera);
    renderer.setViewport(0, 0, this.view.w, this.view.h);
  }

  private drop(group: World["scene"]["children"][number]) {
    this.scene.remove(group);
    group.traverse((o) => o instanceof Mesh && o.geometry.dispose());
  }

  resize() {
    const { w, h } = this.view;
    if (this.stage.clientWidth === w && this.stage.clientHeight === h) return;
    this.view = this.look();
    for (const _ of this.lay());
  }

  board(text: string, still?: boolean) {
    this.bus.board(text, still);
  }

  honk() {
    this.hop = 1;
  }

  /** Shows the city at once, without the opening. */
  settle() {
    this.glow.rise.value = this.solid = 1;
    this.started = 1;
  }

  private light(day: number) {
    const i = Math.min(Math.floor(day), 4);
    const t = clamp(day - i, 0, 1);
    const tone = (name: keyof typeof LIGHT, out: Color) => out.copy(PALETTE[name][i]!).lerp(PALETTE[name][i + 1]!, t);
    const power = (name: keyof typeof STRENGTH) => mix(STRENGTH[name][i]!, STRENGTH[name][i + 1]!, t);
    tone("key", this.sun.color);
    tone("sky", this.fill.color);
    tone("ground", this.fill.groundColor);
    tone("haze", this.haze.color);
    tone("glass", this.glow.glass.value);
    tone("zenith", this.shine.zenith.value);
    tone("street", this.shine.ground.value);
    this.shine.horizon.value.copy(this.haze.color);
    this.shine.spark.value = power("spark");
    this.sun.intensity = power("key");
    this.fill.intensity = power("fill");
    const from = SUN[i]!;
    const to = SUN[i + 1]!;
    this.toSun.set(mix(from[0], to[0], t), mix(from[1], to[1], t), mix(from[2], to[2], t)).normalize();
    const night = power("night");
    this.glow.lit.value = night;
    this.bus.light(night);
    this.boards.step(night);
    return { night, cloud: tone("cloud", this.cloud), haze: power("cloud") };
  }

  private toSun = new Vector3();
  private cloud = new Color();

  /** Draws one moment. Returns how far the billboards have to move with the viewer's head, in pixels. */
  draw({ now, dt, x, entering, day, p, lean, bump, look }: Moment) {
    const { view, bus } = this;
    const time = now / 1000;
    this.glow.time.value = time;
    const travel = x / view.scale(-4.6);
    const { night, cloud, haze } = this.light(day);

    // The opening: the letters become solid and the city grows
    if (this.started < 1) {
      this.started = Math.min(1, this.started + dt / 2.4);
      this.solid = clamp(this.started * 1.7, 0, 1);
      this.glow.rise.value = this.started;
    }
    this.name.step(this.solid, clamp(p / 0.85, 0, 1));

    const ahead = travel - entering / view.scale(1.2);
    bus.group.position.x = view.busX + ahead;
    this.hop = Math.max(0, this.hop - dt / 0.62);
    const hop = this.hop > 0 ? Math.abs(Math.sin((1 - this.hop) * Math.PI * 2)) * 0.28 * this.hop : 0;
    bus.pose(dt, ahead / Bus.radius, -lean * 0.0105, bump * 0.016, hop);

    const centre = this.aim(travel);
    this.street!.step(time, centre, night);
    this.city!.step(time, cloud, haze);

    const shift = view.aim(this.camera, travel, look);
    this.renderer.render(this.scene, this.camera);
    return shift;
  }

  /** Points the light at what the screen shows. Returns the middle of it. */
  private aim(travel: number) {
    const centre = this.view.across(0, 0.5, -8) + travel;
    this.sun.target.position.set(centre, 0, -6);
    this.sun.position.copy(this.sun.target.position).addScaledVector(this.toSun, 60);
    return centre;
  }

  /** Lowers the quality when the device can't keep up. Returns false when even the lowest is too slow. */
  keepUp(dt: number) {
    const { times, renderer } = this;
    times.push(dt);
    if (times.length < 50) return true;
    // The typical frame decides. One slow frame says nothing.
    const usual = times.sort((a, b) => a - b)[30]!;
    times.length = 0;
    if (usual < 0.022) return true;
    this.level++;
    if (this.level > 5) return usual < 0.048;
    renderer.setPixelRatio(Math.max(0.8, renderer.getPixelRatio() * 0.8));
    if (this.level === 3) this.sun.castShadow = false;
    return true;
  }

  destroy() {
    this.scene.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      o.geometry.dispose();
      for (const m of [o.material].flat() as Material[]) {
        for (const value of Object.values(m)) if (value instanceof Texture) value.dispose();
        m.dispose();
      }
    });
    this.renderer.dispose();
  }
}
