import { stops } from "./content";
import { openWorld, useDrawnScene } from "./open";
import { Petals } from "./petals";
import { NIGHT, skyPainter } from "./sky";
import type { World } from "./world/world";

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
const smooth = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

/** How far the page scrolls between two stops, in screen heights. App.tsx uses it for the page height and the snap points. */
export const LEG = 1.35;

/** The bus slows down into each stop, then creeps instead of freezing. */
function distance(p: number) {
  const i = Math.floor(p);
  const t = p - i;
  return i + 0.92 * smooth(clamp((t - 0.12) / 0.76, 0, 1)) + 0.08 * t;
}

type Layer = { el: HTMLElement; speed: number; tile: number; drawn: boolean };

/** Turns page scroll into a drive: one number, p, runs from stop 0 to the last stop. */
export class Journey {
  private layers: Layer[] = [];
  private wheels: SVGElement[];
  private bus: HTMLElement;
  private body: SVGElement;
  private name: HTMLElement;
  private sun: HTMLElement;
  private moon: HTMLElement;
  private moonX = 0;
  private moonY = 0;
  private marker: HTMLElement;
  private petals: Petals;
  private paint: ReturnType<typeof skyPainter>;
  private skyTop = "";
  private intro: HTMLElement;
  private bar = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!;
  private raf = 0;
  private gap = 0;
  private last = 0;
  private p: number;
  private x: number | null = null;
  private v = 0;
  private lean = 0;
  private arrive = 0;
  private painted = -1;
  private stop = -1;
  private w = 0;
  private h = 0;
  private room = 1;
  private morning = this.bar.content;
  private top = 0;
  private radius = 1;
  private off = new AbortController();
  private stage: HTMLElement;
  private world: World | null = null;
  /** The bus waits for the 3D world, but not for long. */
  private waiting = document.documentElement.classList.contains("solid");
  private opened = 0;
  private look = { x: 0, y: 0 };
  private pointer = { x: 0, y: 0 };

  constructor(
    private root: HTMLElement,
    private lastStop: number,
    private onStop: (stop: number) => void,
  ) {
    const part = <T extends Element>(name: string) => root.querySelector<T>(`[data-part="${name}"]`)!;
    this.stage = root.querySelector<HTMLElement>(".stage")!;
    this.bus = part("bus");
    this.body = part("body");
    this.name = part("name");
    this.sun = part("sun");
    this.moon = part("moon");
    this.marker = part("marker");
    this.intro = root.querySelector(".intro")!;
    this.paint = skyPainter(root);
    this.wheels = [...root.querySelectorAll<SVGElement>('[data-part="wheel"]')];
    this.petals = new Petals(part("petals"));
    this.measure();
    this.p = this.target();
    if (this.p > 0.05) this.arrive = 1; // reloaded mid-journey: skip the entrance
    const { signal } = this.off;
    addEventListener("resize", this.measure, { signal });
    root.addEventListener("honk", () => this.world?.honk(), { signal });
    if (matchMedia("(hover: hover) and (pointer: fine)").matches)
      addEventListener("pointermove", (e) => (this.pointer = { x: e.clientX / this.w - 0.5, y: e.clientY / this.h - 0.5 }), { signal, passive: true });
    if (this.waiting) void this.open();
    this.raf = requestAnimationFrame(this.frame);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    clearTimeout(this.rebuild);
    this.off.abort();
    this.world?.destroy();
    this.world = null;
    document.body.style.backgroundColor = "";
    this.bar.content = this.morning;
  }

  private async open() {
    const giveUpAfter = setTimeout(() => {
      if (this.off.signal.aborted) return;
      this.waiting = false;
      useDrawnScene(this.stage);
    }, 6000);
    const world = await openWorld(this.stage, this.lastStop, this.off.signal);
    clearTimeout(giveUpAfter);
    if (!world) return void (this.waiting = false);
    const late = !this.waiting;
    this.waiting = false;
    document.documentElement.classList.add("solid");
    world.board(stops[Math.round(this.p)]!.sign, true);
    if (late || this.p > 0.05) world.settle();
    world.resize();
    this.world = world;
    this.stage.dataset.world = "on";
    this.stage.querySelector(".scene")!.addEventListener("webglcontextlost", () => this.close(), { signal: this.off.signal });
  }

  /**
   * Draws every stop once, too faint to see, while the visitor reads the first screen.
   * The first time a browser draws a shadow, a mask or a large picture it needs a moment, and that moment would make the ride stutter.
   */
  private async rehearse() {
    const frames = async (n: number) => {
      while (n--) await new Promise(requestAnimationFrame);
    };
    for (const stop of this.root.querySelectorAll(".stop:not(:first-child)")) {
      // The ride has begun, so there's nothing left to prepare for.
      if (this.off.signal.aborted || this.target() > 0.02) break;
      stop.classList.add("rehearsal");
      await frames(3);
      stop.classList.remove("rehearsal");
      await frames(6);
    }
    this.rehearsal = "over";
  }
  private rehearsal: "due" | "on" | "over" = "due";

  /** Back to the drawn scene. */
  private close() {
    this.world?.destroy();
    this.world = null;
    useDrawnScene(this.stage);
    this.measure();
  }

  goTo(stop: number, behavior: ScrollBehavior = "smooth") {
    scrollTo({ top: this.top + (stop / this.lastStop) * this.room, behavior });
  }

  private target() {
    return clamp((scrollY - this.top) / this.room, 0, 1) * this.lastStop;
  }

  // Sizes are read here only, so a frame never has to wait for layout.
  private measure = () => {
    this.w = this.stage.clientWidth;
    this.h = this.stage.clientHeight;
    this.room = this.lastStop * LEG * this.h;
    this.top = this.root.offsetTop;
    // The moon goes beside the route map when there's room for it
    const beside = (this.w - Math.min(this.w * 0.92, 1056)) / 2;
    this.moonY = Math.max(this.h * 0.11, this.h * 0.035 + 60);
    this.moonX = beside > this.h * 0.11 + 16 ? this.w - beside / 2 : this.w * (this.w > 895 ? 0.84 : 0.9);
    this.radius = this.bus.clientWidth * (34 / 540);
    this.layers = [...this.root.querySelectorAll<HTMLElement>("[data-speed]")].map((el) => {
      const tiles = el.dataset.tiled === undefined ? [] : ([...el.children] as HTMLElement[]);
      const tile = tiles[0]?.getBoundingClientRect().width ?? 0;
      // Narrow screens need fewer copies of the scenery. Copies that can never be seen cost nothing when hidden.
      const needed = tile ? Math.ceil(this.w / tile) + 1 : 0;
      tiles.forEach((copy, i) => (copy.style.display = i < needed ? "" : "none"));
      return { el, speed: Number(el.dataset.speed), tile, drawn: el.classList.contains("drawn") };
    });
    this.petals.resize(this.w, this.h);
    // Rebuilding the 3D world takes a moment, so it waits until the window stops changing size.
    clearTimeout(this.rebuild);
    if (this.world) this.rebuild = setTimeout(() => this.world?.resize(), 180);
  };
  private rebuild: ReturnType<typeof setTimeout> | undefined;

  private frame = (now: number) => {
    this.gap = this.last ? (now - this.last) / 1000 : 0.016;
    const dt = clamp(this.gap, 0.001, 0.05);
    this.last = now;
    const { w, h } = this;

    this.p += (this.target() - this.p) * (1 - Math.exp(-dt * 6.5));
    const p = this.p;
    const x = distance(p) * w * 1.2;
    const v = this.x === null ? 0 : (x - this.x) / dt;
    const push = (v - this.v) / dt;
    this.x = x;
    this.v = v;

    // Entrance: the bus pulls up once. After that, scrolling drives it.
    if (!this.waiting) this.arrive = Math.min(1, this.arrive + dt / 2.1);
    const left = 1 - this.arrive;
    const entering = left ** 4 * w * 0.75;
    this.bus.style.transform = `translate3d(${-entering}px,0,0)`;

    const lean = clamp(-push / 5200, -2.2, 2.2) + left * 2;
    this.lean += (lean - this.lean) * (1 - Math.exp(-dt * 7));
    const bump = Math.sin(x * 0.035) * Math.min(Math.abs(v) / 700, 1.4) + Math.sin(now / 90) * 0.35;
    const day = (p / this.lastStop) * NIGHT;

    let nudge = { x: 0, y: 0 };
    if (this.world) {
      // The viewer's head follows the pointer, and leans ahead when the bus speeds up.
      const follow = 1 - Math.exp(-dt * 3.2);
      this.look.x += (this.pointer.x * 2.4 + clamp(v / 2400, -1, 1) * 1.5 - this.look.x) * follow;
      this.look.y += (-this.pointer.y * 1.1 - this.look.y) * follow;
      nudge = this.world.draw({ now, dt, x, entering, day, p, lean: this.lean, bump, look: this.look });
      this.opened += dt;
      if (this.opened > 2.6 && this.rehearsal === "due") {
        this.rehearsal = "on";
        void this.rehearse();
      }
      if (this.rehearsal === "over" && !document.hidden && !this.world.keepUp(this.gap)) this.close();
    } else {
      this.body.style.transform = `translateY(${bump.toFixed(2)}px) rotate(${this.lean.toFixed(2)}deg)`;
      const turn = ((x - entering) / this.radius) * 57.3;
      for (const wheel of this.wheels) wheel.style.transform = `rotate(${turn.toFixed(1)}deg)`;
    }
    for (const { el, speed, tile, drawn } of this.layers) {
      if (drawn && this.world) continue;
      const shift = tile ? (x * speed) % tile : x * speed;
      el.style.transform = drawn ? `translate3d(${-shift}px,0,0)` : `translate3d(${nudge.x - shift}px,${nudge.y}px,0)`;
    }

    // Colours repaint in small steps, so most frames only move layers.
    const step = Math.round(day * 24) / 24;
    // The page behind the scene takes the road's colour, for the extra space when a phone hides its address bar.
    if (step !== this.painted) {
      const colours = this.paint((this.painted = step));
      document.body.style.backgroundColor = colours.road!;
      this.skyTop = colours["sky-top"]!;
    }
    // The name goes down behind the city as the ride begins. The sun rises, crosses and sets.
    this.name.style.transform = `translate3d(${-x * 0.2}px,${h * 0.68 * smooth(clamp(p / 0.85, 0, 1))}px,0)`;
    // On narrow screens the name sinks through the introduction, so the introduction fades first.
    if (w < 896) this.intro.style.opacity = clamp(1.2 - p * 6, 0, 1).toFixed(2);
    else this.intro.style.opacity = "";
    const s = clamp(day / 4.5, 0, 1);
    const sunY = 0.14 + 1.55 * (s - 0.45) ** 2 + 6 * Math.max(0, s - 0.8) ** 2;
    this.sun.style.transform = `translate3d(${w * (0.72 - 0.54 * s)}px,${h * sunY}px,0)`;
    const m = clamp(day - 4, 0, 1);
    this.moon.style.transform = `translate3d(${this.moonX}px,${h * 0.8 + (this.moonY - h * 0.8) * smooth(m)}px,0)`;
    this.marker.style.transform = `translateX(${((p / this.lastStop) * 100).toFixed(3)}%)`;

    const stop = Math.round(p);
    if (stop !== this.stop) {
      this.onStop((this.stop = stop));
      this.world?.board(stops[stop]!.sign);
    }

    // The browser's own bar follows the sky once the bus is nearly at a stop.
    if (Math.abs(p - stop) < 0.04 && this.bar.content !== this.skyTop) this.bar.content = this.skyTop;
    this.petals.step(dt, v);
    this.raf = requestAnimationFrame(this.frame);
  };
}
