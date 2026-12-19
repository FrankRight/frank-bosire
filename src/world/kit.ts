import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  Euler,
  Float32BufferAttribute,
  Matrix4,
  Mesh,
  Quaternion,
  SRGBColorSpace,
  Vector3,
  type Material,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type Point = [x: number, y: number, z: number];
export type Place = { at?: Point; turn?: Point; size?: number | Point };

/** Collects small coloured shapes and joins them into one mesh, so a whole kiosk costs a single draw. */
export class Kit {
  private pieces: BufferGeometry[] = [];

  /** "foot" darkens the colour towards the bottom of the shape, like the shade where things meet the ground. */
  add(shape: BufferGeometry, colour: string | ((x: number, y: number, z: number) => string), { at = [0, 0, 0], turn = [0, 0, 0], size = 1 }: Place = {}, foot = 1) {
    const piece = shape.index ? shape.toNonIndexed() : shape.clone();
    for (const name of Object.keys(piece.attributes)) if (name !== "position" && name !== "normal") piece.deleteAttribute(name);
    piece.computeBoundingBox();
    const { min, max } = piece.boundingBox!;
    const top = new Color(typeof colour === "string" ? colour : "#fff");
    const position = piece.attributes.position!;
    const colours = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i++) {
      const t = max.y > min.y ? (position.getY(i) - min.y) / (max.y - min.y) : 1;
      const shade = foot + (1 - foot) * t;
      if (typeof colour !== "string") top.set(colour(position.getX(i), position.getY(i), position.getZ(i)));
      colours.set([top.r * shade, top.g * shade, top.b * shade], i * 3);
    }
    piece.setAttribute("color", new Float32BufferAttribute(colours, 3));
    const scale = typeof size === "number" ? new Vector3(size, size, size) : new Vector3(...size);
    piece.applyMatrix4(new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn)), scale));
    this.pieces.push(piece);
    return this;
  }

  box(w: number, h: number, d: number, colour: string, place?: Place, foot?: number) {
    return this.add(new BoxGeometry(w, h, d), colour, place, foot);
  }

  /** A round bar between two points. */
  rod(from: Point, to: Point, radius: number, colour: string, end = radius, sides = 8) {
    const a = new Vector3(...from);
    const b = new Vector3(...to);
    const way = b.clone().sub(a);
    const shape = new CylinderGeometry(end, radius, way.length(), sides).applyQuaternion(
      new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way.clone().normalize()),
    );
    const middle = a.add(b).multiplyScalar(0.5);
    return this.add(shape, colour, { at: [middle.x, middle.y, middle.z] });
  }

  build(material: Material, { cast = true, receive = true } = {}) {
    const mesh = new Mesh(mergeGeometries(this.pieces), material);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    this.pieces = [];
    return mesh;
  }

  get empty() {
    return this.pieces.length === 0;
  }
}

export type Pen = CanvasRenderingContext2D;

/** A picture drawn in code. */
export function paint(width: number, height: number, draw: (pen: Pen, width: number, height: number) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!, width, height);
  const picture = new CanvasTexture(canvas);
  picture.colorSpace = SRGBColorSpace;
  picture.anisotropy = 8;
  return picture;
}

/** The same "random" numbers on every visit. */
export function dice(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (t: number) => t * t * (3 - 2 * t);
