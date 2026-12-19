import {
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
  type IUniform,
} from "three";
import { clamp, dice, Kit, paint } from "./kit";
import { MIRROR, shineUniforms, type Shine } from "./shine";

type Spot = [x: number, z: number];
/** How the windows look: the size of one window cell in metres, and the kind of front. */
type Front = [cellWidth: number, cellHeight: number, kind: 0 | 1 | 2 | 3];
const PLAIN: Front = [1, 1, 0];
const HOLES = 1;
const BANDS = 2;
const GLASS = 3;

/** Buildings, as one mesh. Their windows are drawn by the graphics card, so a whole street costs a single draw. */
class Buildings {
  private at: number[] = [];
  private normal: number[] = [];
  private uv: number[] = [];
  private colour: number[] = [];
  private win: number[] = [];

  private corner(x: number, y: number, z: number, n: [number, number, number], u: number, v: number, c: Color, shade: number, win: number[]) {
    this.at.push(x, y, z);
    this.normal.push(...n);
    this.uv.push(u, v);
    this.colour.push(c.r * shade, c.g * shade, c.b * shade);
    this.win.push(...win);
  }

  /** Walls standing on any outline. "top" can shrink, move or slant. The corners go anticlockwise seen from above. */
  tower(foot: Spot[], y0: number, y1: number | number[], colour: string, front: Front, seed: number, { top = foot, smooth = false, roof = "#b9b2c4" }: { top?: Spot[]; smooth?: boolean; roof?: string } = {}) {
    const c = new Color(colour);
    const flat = new Color(roof);
    const high = (i: number) => (typeof y1 === "number" ? y1 : y1[i]!);
    const win = [...front, seed];
    const n = foot.length;
    const cx = foot.reduce((s, p) => s + p[0], 0) / n;
    const cz = foot.reduce((s, p) => s + p[1], 0) / n;
    // Whole windows only, on every wall
    const around = foot.reduce((sum, p, i) => sum + Math.hypot(foot[(i + 1) % n]![0] - p[0], foot[(i + 1) % n]![1] - p[1]), 0);
    const round = (Math.round(around / front[0]) * front[0]) / around;
    let u = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const a = foot[i]!;
      const b = foot[j]!;
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const wall: [number, number, number] = [(a[1] - b[1]) / length, 0, (b[0] - a[0]) / length];
      const out = (p: Spot): [number, number, number] => {
        if (!smooth) return wall;
        const d = Math.hypot(p[0] - cx, p[1] - cz);
        return [(p[0] - cx) / d, 0, (p[1] - cz) / d];
      };
      // Walls that face away from the road are never seen
      if (wall[2] > -0.2) {
        const A = top[i]!;
        const B = top[j]!;
        const dark = y0 === 0 ? 0.72 : 0.94;
        const low = (p: Spot, pu: number) => this.corner(p[0], y0, p[1], out(p), pu, y0, c, dark, win);
        const wide = smooth ? length * round : Math.max(1, Math.round(length / front[0])) * front[0];
        const up = (p: Spot, foot: Spot, pu: number, k: number) => this.corner(p[0], high(k), p[1], out(foot), pu, high(k), c, 1.04, win);
        low(a, u);
        low(b, u + wide);
        up(B, b, u + wide, j);
        low(a, u);
        up(B, b, u + wide, j);
        up(A, a, u, i);
      }
      u += smooth ? length * round : Math.ceil(length / front[0] + 3) * front[0];
    }
    const none = [1, 1, 0, seed];
    for (let i = 1; i < n - 1; i++) for (const k of [0, i, i + 1]) this.corner(top[k]![0], high(k), top[k]![1], [0, 1, 0], 0, 0, flat, 1, none);
  }

  box(x: number, z: number, w: number, d: number, y0: number, y1: number, colour: string, front: Front, seed: number, options?: { roof?: string }) {
    this.tower(box(x, z, w, d), y0, y1, colour, front, seed, options);
  }

  build(material: MeshLambertMaterial) {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(this.at, 3));
    g.setAttribute("normal", new Float32BufferAttribute(this.normal, 3));
    g.setAttribute("uv", new Float32BufferAttribute(this.uv, 2));
    g.setAttribute("color", new Float32BufferAttribute(this.colour, 3));
    g.setAttribute("win", new Float32BufferAttribute(this.win, 4));
    return new Mesh(g, material);
  }

  get empty() {
    return this.at.length === 0;
  }
}

// Anticlockwise from above, starting at the left corner nearest the road
const box = (x: number, z: number, w: number, d: number): Spot[] => [[x - w / 2, z + d / 2], [x + w / 2, z + d / 2], [x + w / 2, z - d / 2], [x - w / 2, z - d / 2]];
const circle = (x: number, z: number, r: number, sides = 28): Spot[] =>
  Array.from({ length: sides }, (_, i) => {
    const a = Math.PI - (i / sides) * Math.PI * 2;
    return [x + Math.cos(a) * r, z + Math.sin(a) * r];
  });

export type Glow = { lit: IUniform<number>; rise: IUniform<number>; glass: IUniform<Color>; time: IUniform<number> };

function windowMaterial(shine: Shine, glow: Glow) {
  const material = new MeshLambertMaterial({ vertexColors: true });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shineUniforms(shine), { uLit: glow.lit, uRise: glow.rise, uGlass: glow.glass });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec4 win;\nvarying vec4 vWin;\nvarying vec2 vWall;\nuniform float uRise;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vWin = win; vWall = uv;
        float grow = clamp(uRise * 1.9 - fract(win.w * 7.31) * .9, 0., 1.);
        float back = grow - 1.;
        transformed.y *= 1. + 2.2 * back * back * back + 1.2 * back * back;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        ${MIRROR}
        varying vec4 vWin; varying vec2 vWall; uniform float uLit; uniform vec3 uGlass;
        float pane = 0., paneLight = 0.; vec3 paneColour = vec3(0.);
        float toss(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        if (vWin.z > .5) {
          vec2 cell = vWall / vWin.xy, id = floor(cell), f = fract(cell), w = fwidth(cell);
          vec2 lo = vec2(.2, .22), hi = vec2(.8, .78);
          if (vWin.z > 2.5) { lo = vec2(.045, .05); hi = vec2(.955, .95); }
          else if (vWin.z > 1.5) { lo = vec2(-1., .3); hi = vec2(2., .8); }
          vec2 inside = smoothstep(lo - w * .7, lo + w * .7, f) * (1. - smoothstep(hi - w * .7, hi + w * .7, f));
          vec2 share = clamp(hi, 0., 1.) - clamp(lo, 0., 1.);
          inside = mix(inside, share, smoothstep(.45, 1.1, w));
          pane = inside.x * inside.y;
          float r = toss(id + vWin.w * 91.7), r2 = toss(id.yx + vWin.w * 37.1 + 3.);
          vec3 wall = diffuseColor.rgb;
          // A ledge under each window, and shade from the wall above it
          if (vWin.z < 1.5) wall *= 1. + .16 * step(lo.y - .09, f.y) * step(f.y, lo.y) * step(lo.x - .05, f.x) * step(f.x, hi.x + .05);
          float reveal = smoothstep(hi.y - .22, hi.y, f.y) * .5;
          vec3 glass = uGlass * (.62 + .55 * r) * (1. - reveal);
          diffuseColor.rgb = mix(wall, glass, pane);
          float on = step(1. - uLit * (vWin.z > 2.5 ? .42 : .56), r2);
          paneColour = mix(vec3(1., .62, .24), vec3(1., .86, .58), r) * (.55 + .65 * r);
          if (r > .93) paneColour = vec3(.5, .85, 1.);
          paneLight = pane * on * smoothstep(0., .25, uLit);
        }`,
      )
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += paneColour * paneLight * 1.15;")
      .replace("#include <opaque_fragment>", "outgoingLight = mix(outgoingLight, mirrored(normal, normalize(vViewPosition)), pane * (1. - paneLight) * .3);\n#include <opaque_fragment>");
  };
  return material;
}

/** Roof bits use the same growing effect as the buildings under them, so they come up together. */
function propMaterial(glow: Glow) {
  const material = new MeshLambertMaterial({ vertexColors: true });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRise = glow.rise;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uRise;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed.y *= smoothstep(.35, 1., uRise);");
  };
  return material;
}

const WALLS = ["#f4e4cd", "#eec79a", "#dd8f67", "#e6dcf0", "#f3cf73", "#9fc6cf", "#f7efe2", "#d7a184", "#b9cfe8", "#f0b7a0"];
const TOWERS = ["#8fb0d6", "#e9dcc9", "#a9c3de", "#d7c3b4", "#7f9fca", "#efe6dc", "#b4a7d1", "#c9d7e2"];

export class City {
  readonly group = new Group();
  private material: MeshLambertMaterial;
  private props: MeshLambertMaterial;
  private turbines: Mesh[] = [];
  private clouds: { mesh: Mesh<PlaneGeometry, MeshBasicMaterial>; speed: number; x: number }[] = [];
  private beacons = new MeshBasicMaterial({ color: "#ff4433", transparent: true, fog: false, toneMapped: false });
  private chunks = new Map<number, { walls: Buildings; bits: Kit }>();

  constructor(
    shine: Shine,
    private glow: Glow,
  ) {
    this.material = windowMaterial(shine, glow);
    this.props = propMaterial(glow);
  }

  private chunk(x: number) {
    const key = Math.floor(x / 90);
    let found = this.chunks.get(key);
    if (!found) this.chunks.set(key, (found = { walls: new Buildings(), bits: new Kit() }));
    return found;
  }

  private tank(bits: Kit, x: number, y: number, z: number, r = 0.8) {
    bits.add(new CylinderGeometry(r, r, r * 1.7, 14), "#2b2740", { at: [x, y + r * 0.85 + 0.5, z] });
    bits.add(new ConeGeometry(r, r * 0.45, 14), "#37324f", { at: [x, y + r * 1.9 + 0.5, z] });
    bits.box(r * 1.9, 0.5, r * 1.9, "#8a8399", { at: [x, y + 0.25, z] });
  }

  /** The landmarks. Each one is simplified, but keeps the shape people know it by. */
  kicc(x: number, z: number, s = 1) {
    const { walls, bits } = this.chunk(x);
    const earth = "#d9a273";
    walls.box(x, z, 24 * s, 14 * s, 0, 5 * s, "#e8cdb0", [2 * s, 2.4 * s, BANDS], 0.31);
    walls.tower(circle(x, z, 5.4 * s), 5 * s, 37 * s, earth, [0.95 * s, 1.5 * s, HOLES], 0.31, { smooth: true });
    walls.tower(circle(x, z, 5.4 * s), 37 * s, 39.6 * s, "#c98f60", PLAIN, 0.31, { top: circle(x, z, 8.6 * s), smooth: true });
    walls.tower(circle(x, z, 8.6 * s), 39.6 * s, 41.6 * s, earth, [1.2 * s, 2 * s, BANDS], 0.31, { smooth: true });
    walls.tower(circle(x, z, 4 * s), 41.6 * s, 45 * s, "#c98f60", [1.2 * s, 1.6 * s, HOLES], 0.31, { smooth: true });
    bits.rod([x, 45 * s, z], [x, 55 * s, z], 0.3 * s, "#e9e4ef", 0.08 * s);
    this.beacon(x, 55.2 * s, z);
    // The round hall beside the tower, with a roof like a closed flower
    walls.tower(circle(x - 15 * s, z + 2, 7 * s, 18), 0, 13 * s, "#cf9566", PLAIN, 0.31, { top: circle(x - 15 * s, z + 2, 0.9 * s, 18) });
  }

  roundTower(x: number, z: number, s = 1) {
    const { walls } = this.chunk(x);
    walls.box(x, z, 16 * s, 11 * s, 0, 6 * s, "#efe3d0", [1.8 * s, 2.6 * s, BANDS], 0.57);
    walls.tower(circle(x, z, 5 * s), 6 * s, 31 * s, "#f5ead8", [1.6 * s, 1.75 * s, HOLES], 0.57, { smooth: true });
    walls.tower(circle(x, z, 5.5 * s), 31 * s, 33 * s, "#c9674b", PLAIN, 0.57, { smooth: true });
  }

  timesTower(x: number, z: number, s = 1) {
    const { walls, bits } = this.chunk(x);
    const w = 5.2 * s;
    walls.box(x, z, 9.4 * s, 9 * s, 0, 47 * s, "#6f97c4", [1.1 * s, 1.5 * s, GLASS], 0.12);
    for (const side of [-1, 1]) walls.box(x + side * w, z + 0.6, 2.6 * s, 9.6 * s, 0, 51 * s, "#f0e5d8", [1.3 * s, 3 * s, HOLES], 0.12);
    const crown = box(x, z, 9.4 * s, 9 * s);
    walls.tower(crown, 47 * s, [50 * s, 55 * s, 55 * s, 50 * s], "#89abd2", [1.1 * s, 1.5 * s, GLASS], 0.12);
    bits.rod([x + 3 * s, 52 * s, z], [x + 3 * s, 64 * s, z], 0.22 * s, "#e9e4ef", 0.06);
    this.beacon(x + 3 * s, 64.2 * s, z);
  }

  slantTower(x: number, z: number, s = 1) {
    const { walls, bits } = this.chunk(x);
    const foot = box(x, z, 12 * s, 10 * s);
    walls.tower(foot, 0, [52 * s, 43 * s, 43 * s, 52 * s], "#7fb3cf", [1.5 * s, 1.5 * s, GLASS], 0.74);
    walls.box(x - 6.8 * s, z + 0.4, 1.8 * s, 10.6 * s, 0, 57 * s, "#f3ede4", PLAIN, 0.74);
    walls.box(x + 8.6 * s, z, 5.4 * s, 9 * s, 0, 30 * s, "#e3d6c6", [1.8 * s, 1.7 * s, BANDS], 0.74);
    bits.rod([x - 6.8 * s, 57 * s, z], [x - 6.8 * s, 63 * s, z], 0.16 * s, "#e9e4ef", 0.05);
    this.beacon(x - 6.8 * s, 63.2 * s, z);
  }

  bladeTower(x: number, z: number, s = 1) {
    const { walls, bits } = this.chunk(x);
    const foot: Spot[] = [[x - 6.5 * s, z + 3.5 * s], [x + 2 * s, z + 6 * s], [x + 6.5 * s, z - 3 * s], [x - 3 * s, z - 5 * s]];
    const top: Spot[] = [[x - 2.6 * s, z + 2 * s], [x + 3 * s, z + 3.6 * s], [x + 5 * s, z - 2 * s], [x - 1 * s, z - 3 * s]];
    walls.tower(foot, 0, [45 * s, 58 * s, 60 * s, 47 * s], "#9cc7dd", [1.3 * s, 1.45 * s, GLASS], 0.43, { top });
    const mast: [number, number, number] = [x + 3.4 * s, 59 * s, z + 1.2 * s];
    bits.rod(mast, [mast[0], 73 * s, mast[2]], 0.26 * s, "#f2eef8", 0.08);
    for (let i = 0; i < 3; i++) {
      const ring = new Mesh(new TorusGeometry(1.15 * s, 0.13 * s, 6, 18), this.props);
      ring.geometry.setAttribute("color", new Float32BufferAttribute(new Float32Array(ring.geometry.attributes.position!.count * 3).fill(0.95), 3));
      ring.position.set(mast[0], (62.5 + i * 3.2) * s, mast[2]);
      this.turbines.push(ring);
      this.group.add(ring);
    }
    this.beacon(mast[0], 73.2 * s, mast[2]);
  }

  private beacon(x: number, y: number, z: number) {
    const light = new Mesh(new SphereGeometry(0.42, 8, 6), this.beacons);
    light.position.set(x, y, z);
    this.group.add(light);
  }

  /** A row of buildings along the road. */
  row(from: number, to: number, z: number, [low, high]: [number, number], { seed, gap = 2.5, width = [9, 16], colours = WALLS, keep = [], crowd = 1 }: { seed: number; gap?: number; width?: [number, number]; colours?: string[]; keep?: [number, number][]; crowd?: number }) {
    const roll = dice(seed);
    for (let x = from; x < to; ) {
      const w = width[0] + roll() * (width[1] - width[0]);
      const h = low + (high - low) * roll() ** 1.5;
      const middle = x + w / 2;
      const depth = 7 + roll() * 5;
      const back = z - roll() * 5;
      x += w + gap * (0.3 + roll() * 1.6);
      const colour = colours[Math.floor(roll() * colours.length)]!;
      const seedling = roll();
      const pick = roll();
      const skip = roll() > crowd || keep.some(([a, b]) => middle + w / 2 > a && middle - w / 2 < b);
      if (skip) continue;
      const { walls, bits } = this.chunk(middle);
      const tall = h > 20;
      const front: Front = tall ? (pick < 0.45 ? [1.5, 1.6, GLASS] : pick < 0.75 ? [2.1, 1.75, BANDS] : [1.7, 1.8, HOLES]) : pick < 0.25 ? [2.2, 2.5, BANDS] : [2 + seedling * 0.6, 2.6, HOLES];
      front[1] = h / Math.round(h / front[1]);
      walls.box(middle, back, w, depth, 0, h, colour, front, seedling);
      // Edge of the roof, then what stands on it
      walls.box(middle, back, w + 0.5, depth + 0.5, h, h + 0.7, tall ? "#f3ecf6" : "#fff5e6", PLAIN, seedling);
      if (tall && pick > 0.35) {
        walls.box(middle + w * 0.1, back, w * 0.5, depth * 0.6, h + 0.7, h + 3.2 + seedling * 3, colour, PLAIN, seedling);
        if (pick > 0.7) bits.rod([middle, h + 3, back], [middle, h + 10, back], 0.14, "#e9e4ef", 0.05);
      } else if (!tall) {
        const tanks = 1 + Math.floor(seedling * 2.6);
        for (let i = 0; i < tanks; i++) this.tank(bits, middle - w * 0.3 + i * 2, h + 0.6, back, 0.75);
        if (pick > 0.6) bits.box(w * 0.28, 1.9, 2.6, "#e7ddd0", { at: [middle + w * 0.26, h + 1.5, back] });
      }
      if (!tall && h < 12) {
        // Shops at street level
        const awning = ["#f4442e", "#19c2b8", "#ffc400", "#8a66df"][Math.floor(seedling * 4)]!;
        bits.add(new CylinderGeometry(0.9, 0.9, w * 0.86, 3), awning, { at: [middle, 2.9, back + depth / 2 + 0.25], turn: [0.5, 0, Math.PI / 2], size: [0.45, 1, 1] });
      }
    }
  }

  /** The Ngong Hills, with their row of round tops. */
  hills(from: number, to: number, far: string, near: string) {
    const ridge = (z: number, height: number, colour: string, seed: number, knuckles: boolean) => {
      const length = to - from;
      const across = 260;
      const g = new PlaneGeometry(length, 1, across, 7);
      const at = g.attributes.position!;
      const roll = dice(seed);
      const waves = Array.from({ length: 5 }, (_, i) => ({ f: (0.006 + roll() * 0.006) * (i + 1), p: roll() * 9, a: 1 / (i + 1.4) }));
      const colours = new Float32Array(at.count * 3);
      const c = new Color(colour);
      for (let i = 0; i < at.count; i++) {
        const x = from + length * (at.getX(i) / length + 0.5);
        const t = at.getY(i) + 0.5; // 0 at the foot, 1 at the top
        let h = 0.58;
        for (const { f, p, a } of waves) h += Math.sin(x * f + p) * a * 0.22;
        if (knuckles) h += 0.34 * Math.max(0, Math.cos((x + 40) * 0.052)) ** 2 * Math.max(0, 1 - Math.abs((((x + 60) % 420) - 130) / 150));
        const fold = Math.sin(x * 0.11 + t * 5 + seed) * 0.5 + Math.sin(x * 0.047 - t * 3) * 0.5;
        at.setXYZ(i, x, height * h * t ** 0.8 + fold * t * (1 - t) * 4, z - t * 60 + fold * 8 * (1 - t));
        const shade = 0.86 + 0.2 * t + fold * 0.05;
        colours.set([c.r * shade, c.g * shade, c.b * shade], i * 3);
      }
      g.setAttribute("color", new Float32BufferAttribute(colours, 3));
      g.computeVertexNormals();
      const mesh = new Mesh(g, new MeshLambertMaterial({ vertexColors: true }));
      this.group.add(mesh);
    };
    ridge(-330, 66, far, 5, true);
    ridge(-250, 30, near, 12, false);
  }

  sky(from: number, to: number) {
    const puffs = (seed: number) =>
      paint(512, 256, (pen, w, h) => {
        const roll = dice(seed);
        const balls = Array.from({ length: 34 }, () => {
          const t = roll();
          const hump = Math.sin(t * Math.PI);
          return { x: w * (0.14 + 0.72 * t), y: h * (0.74 - roll() * 0.46 * hump), r: h * (0.09 + 0.17 * hump * (0.5 + roll() * 0.5)) };
        }).sort((a, b) => a.y - b.y);
        for (const { x, y, r } of balls) {
          const g = pen.createRadialGradient(x - r * 0.25, y - r * 0.45, r * 0.1, x, y, r);
          g.addColorStop(0, "#ffffff");
          g.addColorStop(0.55, "#fbf9ff");
          g.addColorStop(0.86, "rgb(224 226 246 / .9)");
          g.addColorStop(1, "rgb(206 212 240 / 0)");
          pen.fillStyle = g;
          pen.beginPath();
          pen.arc(x, y, r, 0, 7);
          pen.fill();
        }
        // Shade on the flat underside
        pen.globalCompositeOperation = "source-atop";
        const under = pen.createLinearGradient(0, h * 0.5, 0, h * 0.95);
        under.addColorStop(0, "rgb(150 160 215 / 0)");
        under.addColorStop(1, "rgb(140 148 208 / .75)");
        pen.fillStyle = under;
        pen.fillRect(0, 0, w, h);
      });
    const kinds = [3, 8, 21].map(puffs);
    const roll = dice(77);
    const count = Math.ceil((to - from) / 46);
    for (let i = 0; i < count; i++) {
      const size = 44 + roll() * 52;
      const material = new MeshBasicMaterial({ map: kinds[i % 3]!, transparent: true, depthWrite: false, fog: false });
      const mesh = new Mesh(new PlaneGeometry(size, size / 2), material);
      const x = from + (i + roll() * 0.7) * 46;
      mesh.position.set(x, 62 + roll() * 78, -345 + roll() * 20);
      mesh.renderOrder = -1;
      this.clouds.push({ mesh, speed: 0.5 + roll() * 0.9, x });
      this.group.add(mesh);
    }
  }

  *finish() {
    for (const { walls, bits } of this.chunks.values()) {
      if (!walls.empty) this.group.add(walls.build(this.material));
      if (!bits.empty) this.group.add(bits.build(this.props, { cast: false, receive: false }));
      yield;
    }
    this.chunks.clear();
  }

  step(time: number, cloud: Color, haze: number) {
    for (const ring of this.turbines) ring.rotation.y = time * 1.7;
    for (const { mesh, speed, x } of this.clouds) {
      mesh.position.x = x + time * speed;
      mesh.material.color.copy(cloud);
      mesh.material.opacity = haze;
    }
    this.beacons.opacity = clamp(Math.sin(time * 2.6) * 3 + 0.8, 0.12, 1) * clamp(this.glow.lit.value * 1.6, 0.25, 1);
  }
}

export { TOWERS };
