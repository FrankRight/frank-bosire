import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshLambertMaterial, Vector3, type IUniform, type Texture } from "three";
import { dice, paint } from "./kit";

type Ball = [x: number, y: number, z: number, radius: number];

// Tree crowns, as balls measured from the foot of the tree
export const JACARANDA: Ball[] = [[0, 6.2, 0, 2], [-2.1, 5.3, 0.4, 1.6], [2.2, 5.5, 0.2, 1.7], [-1, 7.1, -0.3, 1.5], [1.2, 7.3, 0, 1.5], [0.4, 5, 1.1, 1.5], [-3.2, 4.7, -0.2, 1.1], [3.4, 4.8, -0.2, 1.1]];
export const ACACIA: Ball[] = [[0, 5.8, 0, 2.4], [-2.6, 5.5, 0.3, 1.7], [2.7, 5.6, 0, 1.8], [-4.2, 5.2, 0, 1], [4.3, 5.3, 0.2, 1], [0.6, 6.2, 0.5, 1.7]];
export const BUSH: Ball[] = [[0, 0.8, 0, 0.95], [-1, 0.6, 0.2, 0.75], [1, 0.65, 0.1, 0.8], [0.3, 1.2, -0.1, 0.65]];
export const ROUND: Ball[] = [[0, 4.2, 0, 1.9], [-1.2, 3.7, 0.3, 1.3], [1.3, 3.8, 0.1, 1.35], [0.1, 5.4, 0, 1.3]];

/** Leaves and flowers: hundreds of small cards that share one soft, round shading. */
export class Leaves {
  private at: number[] = [];
  private normal: number[] = [];
  private uv: number[] = [];
  private colour: number[] = [];

  constructor(private roll: () => number) {}

  crown(x: number, z: number, size: number, balls: Ball[], cards: number, card: number, dark: string, light: string, flat = 1) {
    const { roll } = this;
    const low = new Color(dark);
    const high = new Color(light);
    const tone = new Color();
    const total = balls.reduce((s, b) => s + b[3] ** 2, 0);
    const bottom = Math.min(...balls.map((b) => b[1] - b[3] * flat));
    const top = Math.max(...balls.map((b) => b[1] + b[3] * flat));
    const middle = balls.reduce((s, b) => s + b[0] * b[3], 0) / balls.reduce((s, b) => s + b[3], 0);
    for (const [bx, by, bz, r] of balls) {
      const count = Math.round((cards * r ** 2) / total);
      for (let i = 0; i < count; i++) {
        const up = roll() * 2 - 1;
        const a = roll() * Math.PI * 2;
        const side = Math.sqrt(1 - up * up);
        const n = new Vector3(side * Math.cos(a), up, side * Math.sin(a));
        if (n.z < -0.55) n.z *= -1;
        const d = r * (0.72 + roll() * 0.3);
        const px = bx + n.x * d;
        const py = by + n.y * d * flat;
        const pz = bz + n.z * d;
        // Light on top, dark underneath
        const t = (py - bottom) / (top - bottom);
        tone.lerpColors(low, high, Math.min(1, Math.max(0, t * 0.75 + n.y * 0.28 + roll() * 0.22 - 0.04)));
        n.lerp(new Vector3((px - middle) / 3, t * 1.7 - 0.45, 0.45).normalize(), 0.45).normalize();
        this.card(x + px * size, py * size, z + pz * size, card * size * (0.7 + roll() * 0.6), roll() * 6.28, n, tone);
      }
    }
  }

  /** One card. An upright one stands on its lower edge. */
  card(x: number, y: number, z: number, s: number, spin: number, n: Vector3, tone: Color, upright = false) {
    const c = Math.cos(spin) * s * 0.5;
    const w = Math.sin(spin) * s * 0.5;
    const corners: [number, number, number, number][] = upright
      ? [[-s / 2, 0, 0, 0], [s / 2, 0, 1, 0], [s / 2, s, 1, 1], [-s / 2, s, 0, 1]]
      : [[-c + w, -w - c, 0, 0], [c + w, w - c, 1, 0], [c - w, w + c, 1, 1], [-c - w, -w + c, 0, 1]];
    for (const k of [0, 1, 2, 0, 2, 3]) {
      const [dx, dy, u, v] = corners[k]!;
      this.at.push(x + dx, y + dy, z);
      this.normal.push(n.x, n.y, n.z);
      this.uv.push(u, v);
      this.colour.push(tone.r, tone.g, tone.b);
    }
  }

  build(material: MeshLambertMaterial, cast = true) {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(this.at, 3));
    g.setAttribute("normal", new Float32BufferAttribute(this.normal, 3));
    g.setAttribute("uv", new Float32BufferAttribute(this.uv, 2));
    g.setAttribute("color", new Float32BufferAttribute(this.colour, 3));
    const mesh = new Mesh(g, material);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    return mesh;
  }

  get empty() {
    return this.at.length === 0;
  }
}

/** Moves a little in the wind, more at the top. */
export function leafMaterial(picture: Texture, time: IUniform<number>) {
  const material = new MeshLambertMaterial({ map: picture, vertexColors: true, alphaTest: 0.45 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uTime;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\ntransformed.xy += vec2(sin(uTime * 1.1 + position.x * .35 + position.y * .5), cos(uTime * 1.7 + position.x * .8) * .5) * .018 * max(position.y - 1.2, 0.);",
      );
  };
  return material;
}

export const leafPictures = () => ({
  petals: paint(256, 256, (pen) => {
    const roll = dice(4);
    for (let i = 0; i < 46; i++) {
      const a = roll() * 6.28;
      const d = Math.sqrt(roll()) * 92;
      const v = 205 + roll() * 50;
      pen.fillStyle = `rgb(${v} ${v} ${v})`;
      pen.beginPath();
      pen.ellipse(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 11 + roll() * 9, 7 + roll() * 5, roll() * 6.28, 0, 7);
      pen.fill();
    }
  }),
  grass: paint(256, 128, (pen) => {
    const roll = dice(9);
    for (let i = 0; i < 60; i++) {
      const x = 16 + roll() * 224;
      const h = 40 + roll() * 78;
      const lean = (roll() - 0.5) * 50;
      const v = 170 + roll() * 85;
      pen.fillStyle = `rgb(${v} ${v} ${v})`;
      pen.beginPath();
      pen.moveTo(x - 4, 128);
      pen.quadraticCurveTo(x, 128 - h * 0.6, x + lean, 128 - h);
      pen.quadraticCurveTo(x + 6, 128 - h * 0.5, x + 4, 128);
      pen.fill();
    }
  }),
});
