import {
  AdditiveBlending,
  BoxGeometry,
  CircleGeometry,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
  SphereGeometry,
  SpotLight,
  TorusGeometry,
  Vector2,
  type BufferGeometry,
  type CanvasTexture,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import letters from "./letters.json";
import { Kit, paint, type Pen, type Point } from "./kit";
import { polish, type Shine } from "./shine";

// Metres. The bus drives towards +x, and we see its right-hand side.
const REAR = -4.3;
const FRONT = 4.3;
const ROOF = 3;
const FLOOR = 0.5;
const SIDE = 1.2;
const WHEELS = [-2.6, 2.55];
const RADIUS = 0.52;
const ARCH = 0.66;
export const LENGTH = FRONT - REAR;

const CORAL = "#f4442e";
const VIOLET = "#3b1fa3";
const TEAL = "#19c2b8";
const YELLOW = "#ffc400";
const INK = "#17132b";

/** The outline of the bus from the side, with the two wheel arches cut out. */
function outline() {
  const s = new Shape();
  s.moveTo(REAR, FLOOR);
  for (const x of WHEELS) {
    s.lineTo(x - ARCH, FLOOR);
    s.absarc(x, FLOOR, ARCH, Math.PI, 0, true);
  }
  s.lineTo(FRONT, FLOOR);
  s.lineTo(FRONT, 1.3);
  s.quadraticCurveTo(FRONT, 1.62, 4.1, 1.76);
  s.lineTo(3.42, 2.82);
  s.quadraticCurveTo(3.3, ROOF, 3.02, ROOF);
  s.lineTo(-3.98, ROOF);
  s.quadraticCurveTo(REAR, ROOF, REAR, 2.68);
  s.closePath();
  return s;
}

const roundRect = (x: number, y: number, w: number, h: number, r: number) => {
  const s = new Shape();
  s.moveTo(x + r, y).lineTo(x + w - r, y).quadraticCurveTo(x + w, y, x + w, y + r).lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h).lineTo(x + r, y + h).quadraticCurveTo(x, y + h, x, y + h - r).lineTo(x, y + r).quadraticCurveTo(x, y, x + r, y);
  return s;
};

// ---- Paintwork. The picture covers the whole side: x from REAR to FRONT, y from LOW to HIGH. ----
const LOW = 0.4;
const HIGH = 3.05;
const PX = 256;

function project(shape: BufferGeometry, x0: number, x1: number, y0: number, y1: number) {
  const at = shape.attributes.position!;
  const uv = shape.attributes.uv!;
  for (let i = 0; i < at.count; i++) uv.setXY(i, (at.getX(i) - x0) / (x1 - x0), (at.getY(i) - y0) / (y1 - y0));
  return shape;
}

/** FRANK, sized to sit between the wheel arches with room on both sides. */
function graffiti(pen: Pen) {
  const word = [..."FRANK"].map((c) => letters.side[c as keyof typeof letters.side]);
  const gap = -14;
  const units = word.reduce((sum, l) => sum + l.width + gap, -gap);
  const left = WHEELS[0]! + ARCH + 0.3;
  const right = WHEELS[1]! - ARCH - 0.3;
  const size = (right - left) / (units + 110);
  const path = new Path2D();
  let x = 0;
  for (const letter of word) {
    for (const outline of letter.outline) path.addPath(new Path2D(`${outline}Z`), new DOMMatrix([1, 0, 0, 1, x, 0]));
    x += letter.width + gap;
  }
  pen.save();
  pen.translate(left + 0.02, 0.74);
  pen.transform(1, 0, 0.16, 1, 0, 0);
  pen.scale(size, size * 1.08);
  pen.lineJoin = "round";
  // A solid block behind the word, then the outline, then the face
  for (let i = 26; i >= 0; i--) {
    pen.save();
    pen.translate(i * 2.6, i * -3.2);
    pen.strokeStyle = pen.fillStyle = i > 22 ? "#0d0a22" : "#1e1353";
    pen.lineWidth = 74;
    pen.stroke(path);
    pen.restore();
  }
  pen.strokeStyle = TEAL;
  pen.lineWidth = 38;
  pen.stroke(path);
  pen.strokeStyle = "#1e1353";
  pen.lineWidth = 16;
  pen.stroke(path);
  const face = pen.createLinearGradient(0, 0, 0, 690);
  face.addColorStop(0, "#ffd34d");
  face.addColorStop(0.46, "#fff6d8");
  face.addColorStop(0.5, "#ffffff");
  face.addColorStop(1, "#ffffff");
  pen.fillStyle = face;
  pen.fill(path);
  pen.restore();
}

function livery() {
  return paint(Math.round(LENGTH * PX), Math.round((HIGH - LOW) * PX), (pen) => {
    // Draw in metres, with y pointing up
    pen.scale(PX, -PX);
    pen.translate(-REAR, -HIGH);
    const fill = (colour: string, ...points: [number, number][]) => {
      pen.fillStyle = colour;
      pen.beginPath();
      points.forEach(([x, y]) => pen.lineTo(x, y));
      pen.fill();
    };
    const band = (colour: string, y: number, h: number) => {
      pen.fillStyle = colour;
      pen.fillRect(REAR - 1, y, LENGTH + 2, h);
    };
    band(CORAL, 0, 4);
    band("#ff6a4d", 2.88, 0.05);
    const belt = 1.66;
    const slash = (from: number, to: number, colour: string, lean = 0.95) => fill(colour, [from, belt], [to, belt], [to - lean, 0], [from - lean, 0]);
    fill(VIOLET, [REAR - 1, belt], [-1.72, belt], [-2.67, 0], [REAR - 1, 0]);
    slash(-1.72, -1.36, TEAL);
    slash(-1.24, -1.12, YELLOW);
    slash(-1.02, -0.96, "#fff");
    fill(VIOLET, [2.5, belt], [5, belt], [5, 0], [1.55, 0]);
    slash(2.14, 2.5, TEAL);
    slash(1.9, 2.02, YELLOW);
    slash(1.74, 1.8, "#fff");
    // Dots that fade out, at both ends
    const dots = (from: number, way: number, colour: string) => {
      pen.fillStyle = colour;
      for (let i = 0; i < 15; i++)
        for (let j = 0; j < 8; j++) {
          const r = 0.055 * (1 - i / 15);
          pen.beginPath();
          pen.arc(from + way * (i * 0.12 + (j % 2) * 0.06), 0.82 + j * 0.105, r, 0, 7);
          pen.fill();
        }
    };
    dots(REAR + 0.06, 1, "#6d4be0");
    dots(FRONT - 0.04, -1, "#6d4be0");
    // Belt line
    band("#1e1353", belt - 0.035, 0.22);
    band(YELLOW, belt, 0.15);
    band("#ffe27a", belt + 0.115, 0.035);
    // A woven pattern along the bottom
    band("#1e1353", 0, 0.715);
    for (let x = REAR; x < FRONT; x += 0.2) {
      fill(YELLOW, [x, 0.54], [x + 0.1, 0.69], [x + 0.2, 0.54]);
      fill(CORAL, [x + 0.055, 0.54], [x + 0.1, 0.61], [x + 0.145, 0.54]);
      fill(TEAL, [x + 0.1, 0.69], [x + 0.2, 0.54], [x + 0.3, 0.69]);
    }
    graffiti(pen);
    // Seams between the panels, the driver's door and the fuel cap
    pen.strokeStyle = "rgb(13 10 34 / .34)";
    pen.lineWidth = 0.012;
    for (const x of [-3.5, 2.06]) {
      pen.beginPath();
      pen.moveTo(x, 0.72);
      pen.lineTo(x, 2.56);
      pen.stroke();
    }
    pen.beginPath();
    pen.moveTo(3.72, 1.15);
    pen.lineTo(3.72, 1.86);
    pen.stroke();
    pen.beginPath();
    pen.arc(-3.82, 1.36, 0.11, 0, 7);
    pen.stroke();
    // Soft shade under the windows and towards the ground
    const shade = (y0: number, y1: number, strength: number) => {
      const g = pen.createLinearGradient(0, y0, 0, y1);
      g.addColorStop(0, `rgb(13 10 34 / ${strength})`);
      g.addColorStop(1, "rgb(13 10 34 / 0)");
      pen.fillStyle = g;
      pen.fillRect(REAR - 1, Math.min(y0, y1), LENGTH + 2, Math.abs(y1 - y0));
    };
    shade(0.4, 1.15, 0.4);
    shade(1.62, 1.42, 0.22);
    shade(2.62, 2.46, 0.2);
  });
}

/** The lit sign over the windows. */
const SIGN = { x: -1.95, y: 2.725, w: 3.72, h: 0.3 };

// ---- Windows. One picture runs behind all of them: seats, people, and daylight from the far side. ----
const GLASS = { x0: -3.95, x1: 3.75, y0: 1.86, y1: 2.54 };
const PEOPLE = ["#f4b942", "#e9e4ff", "#25b59b", "#ff7f5c", "#8fb7ff", "#f38fb1"];
const SKIN = ["#5b3a29", "#7a4e33", "#4a2e20", "#8d5c3d"];

function interior(night: boolean) {
  const px = 250;
  return paint((GLASS.x1 - GLASS.x0) * px, (GLASS.y1 - GLASS.y0) * px, (pen, w, h) => {
    const back = pen.createLinearGradient(0, 0, 0, h);
    back.addColorStop(0, night ? "#ffe2a0" : "#33365e");
    back.addColorStop(0.5, night ? "#ffc766" : "#242546");
    back.addColorStop(1, night ? "#c97a35" : "#14142b");
    pen.fillStyle = back;
    pen.fillRect(0, 0, w, h);
    // Windows on the far side
    for (let x = 0.2; x < 7.5; x += 1.2) {
      pen.fillStyle = night ? "#3b3f7a" : "#8fb4cf";
      pen.globalAlpha = night ? 0.75 : 0.5;
      pen.beginPath();
      pen.roundRect(x * px, 0.1 * h, 0.96 * px, 0.48 * h, 10);
      pen.fill();
    }
    pen.globalAlpha = 1;
    const seats = [0.28, 0.86, 1.5, 2.08, 2.7, 3.28, 3.9, 4.48, 5.1, 5.64];
    seats.forEach((x, i) => {
      pen.fillStyle = night ? "#7c2f2a" : "#4b2430";
      pen.beginPath();
      pen.roundRect((x - 0.3) * px, 0.5 * h, 0.15 * px, h, 10);
      pen.fill();
      pen.fillStyle = night ? "#e9c27a" : "#8c8aa8";
      pen.beginPath();
      pen.roundRect((x - 0.3) * px, 0.44 * h, 0.15 * px, 0.13 * h, 8);
      pen.fill();
      if ([2, 7].includes(i)) return;
      person(pen, x * px, h, px, i);
    });
    person(pen, 6.72 * px, h, px, 11);
    // The steering wheel
    pen.strokeStyle = "#0d0a22";
    pen.lineWidth = 9;
    pen.beginPath();
    pen.ellipse(7.16 * px, 0.86 * h, 7, 34, 0.5, 0, 7);
    pen.stroke();
  });
}

function person(pen: Pen, x: number, floor: number, px: number, i: number) {
  const skin = SKIN[i % SKIN.length]!;
  const r = 0.105 * px;
  const y = floor - 0.4 * px - (i % 3) * 5;
  pen.fillStyle = PEOPLE[i % PEOPLE.length]!;
  pen.beginPath();
  pen.roundRect(x - 0.19 * px, y + r * 1.3, 0.38 * px, floor, [0.14 * px, 0.14 * px, 0, 0]);
  pen.fill();
  pen.fillStyle = skin;
  pen.fillRect(x - r * 0.4, y + r * 0.6, r * 0.8, r);
  pen.beginPath();
  pen.ellipse(x, y, r * 0.86, r, 0, 0, 7);
  pen.fill();
  pen.fillStyle = "#130d1c";
  pen.beginPath();
  if (i % 4 === 1) {
    pen.arc(x - r * 0.35, y - r * 0.35, r * 1.18, 0, 7); // an afro
    pen.fill();
    pen.fillStyle = skin;
    pen.beginPath();
    pen.ellipse(x + r * 0.3, y + r * 0.15, r * 0.62, r * 0.8, 0, 0, 7);
  } else if (i % 4 === 3) {
    pen.fillStyle = "#ffc400"; // a cap
    pen.ellipse(x, y - r * 0.45, r * 0.95, r * 0.72, 0, Math.PI, 0);
    pen.rect(x, y - r * 0.6, r * 1.5, r * 0.2);
  } else pen.ellipse(x - r * 0.1, y - r * 0.3, r * 0.95, r * 0.85, -0.2, Math.PI * 0.95, Math.PI * 2.02);
  pen.fill();
}

/** A lit sign made of dots, like the ones on real buses. */
class DotSign {
  readonly picture: CanvasTexture;
  private small = document.createElement("canvas");
  private text = "";
  private shift = 0;
  private pen: Pen;
  private static W = 161;
  private static H = 13;
  private static DOT = 8;

  constructor() {
    this.small.width = DotSign.W;
    this.small.height = DotSign.H;
    this.picture = paint(DotSign.W * DotSign.DOT, DotSign.H * DotSign.DOT, () => {});
    this.pen = (this.picture.image as HTMLCanvasElement).getContext("2d")!;
  }

  show(text: string, still = false) {
    if (text === this.text) return;
    this.text = text;
    this.shift = still ? 0 : 90;
    this.draw();
  }

  /** The words run in from the right. */
  step(dt: number) {
    if (this.shift <= 0) return;
    this.shift = Math.max(0, this.shift - dt * 120);
    this.draw();
  }

  private draw() {
    const { W, H, DOT } = DotSign;
    const pen = this.small.getContext("2d", { willReadFrequently: true })!;
    pen.clearRect(0, 0, W, H);
    pen.fillStyle = "#fff";
    pen.font = `800 13.5px "Archivo Variable", Arial, sans-serif`;
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.fillText(this.text, W / 2 + Math.round(this.shift), H / 2 + 1, W - 6);
    const { data } = pen.getImageData(0, 0, W, H);
    const out = this.pen;
    out.fillStyle = "#0e0b1f";
    out.fillRect(0, 0, W * DOT, H * DOT);
    for (const lit of [false, true]) {
      out.fillStyle = lit ? "#ffb52e" : "#2a2140";
      out.beginPath();
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++)
          if (data[(y * W + x) * 4 + 3]! > 120 === lit) {
            out.moveTo((x + 0.5) * DOT + 3, (y + 0.5) * DOT);
            out.arc((x + 0.5) * DOT, (y + 0.5) * DOT, lit ? 3.7 : 2, 0, 7);
          }
      out.fill();
    }
    this.picture.needsUpdate = true;
  }
}

export class Bus {
  readonly group = new Group();
  private chassis = new Group();
  private wheels: Group[] = [];
  private sign = new DotSign();
  private glowing: { material: MeshBasicMaterial | MeshStandardMaterial; day: number; night: number }[] = [];
  private spot = new SpotLight("#ffe9b8", 0, 34, 0.5, 0.7, 1.2);

  constructor(shine: Shine, headlights: boolean) {
    const trim = polish(new MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }), shine, 0.05, 0.4);
    const metal = polish(new MeshStandardMaterial({ vertexColors: true, roughness: 0.25 }), shine, 0.42, 0.9);

    // Body
    const bevel = 0.13;
    const body = new ExtrudeGeometry(outline(), { depth: SIDE * 2 - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 5, curveSegments: 18 });
    body.translate(0, 0, -SIDE + bevel);
    const shell = new Mesh(toCreasedNormals(project(body, REAR, FRONT, LOW, HIGH), 0.7), this.paintwork(shine));
    this.addSolid(shell);

    this.windows(shine);
    const bits = new Kit();
    const chrome = new Kit();
    this.front(bits, chrome);
    this.roof(bits, chrome);
    this.details(bits, chrome);
    this.addSolid(bits.build(trim));
    this.addSolid(chrome.build(metal));

    const led = new Mesh(new PlaneGeometry(SIGN.w, SIGN.h), this.glow(new MeshBasicMaterial({ map: this.sign.picture, toneMapped: false }), 0.95, 1));
    led.position.set(SIGN.x, SIGN.y, SIDE + 0.036);
    this.chassis.add(led);

    this.lamps();
    for (const x of WHEELS) this.wheel(x, trim, metal);
    this.shadowAndBeams(headlights);
    this.group.add(this.chassis);
  }

  /** At night the paint also glows a little, as if the street lit it. */
  private paintwork(shine: Shine) {
    const picture = livery();
    const paint = new MeshStandardMaterial({ map: picture, emissiveMap: picture, emissive: "#ffffff", emissiveIntensity: 0, roughness: 0.32 });
    return polish(this.glow(paint, 0, 0.4), shine, 0.07, 0.62);
  }

  private addSolid(mesh: Mesh) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.chassis.add(mesh);
  }

  private glow<M extends MeshBasicMaterial | MeshStandardMaterial>(material: M, day: number, night: number) {
    this.glowing.push({ material, day, night });
    return material;
  }

  private windows(shine: Shine) {
    const panes: Shape[] = [];
    for (let i = 0; i < 5; i++) panes.push(roundRect(-3.9 + i * 1.2, 1.9, 1.08, 0.6, 0.09));
    const cab = new Shape();
    cab.moveTo(2.2, 1.9).lineTo(3.68, 1.9).quadraticCurveTo(3.76, 1.9, 3.7, 1.99).lineTo(3.4, 2.44).quadraticCurveTo(3.35, 2.5, 3.26, 2.5).lineTo(2.2, 2.5).quadraticCurveTo(2.12, 2.5, 2.12, 2.42).lineTo(2.12, 1.98).quadraticCurveTo(2.12, 1.9, 2.2, 1.9);
    panes.push(cab);
    const rubber = new MeshStandardMaterial({ color: "#0f0c20", roughness: 0.6 });
    const frames = new ExtrudeGeometry(panes, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.035, bevelSegments: 2, curveSegments: 6 });
    frames.translate(0, 0, SIDE);
    this.chassis.add(new Mesh(frames, rubber));

    const day = interior(false);
    const night = interior(true);
    const glass = polish(new MeshStandardMaterial({ map: day, emissiveMap: night, emissive: "#ffffff", emissiveIntensity: 0, roughness: 0.12 }), shine, 0.12, 0.75);
    this.glow(glass, 0.06, 1.05);
    const sheet = new ExtrudeGeometry(panes, { depth: 0.01, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 1, curveSegments: 6 });
    sheet.translate(0, 0, SIDE + 0.022);
    this.chassis.add(new Mesh(project(sheet, GLASS.x0, GLASS.x1, GLASS.y0, GLASS.y1), glass));

    // Windscreen, following the slope of the front
    const slope = Math.atan2(4.1 - 3.42, 2.82 - 1.76);
    const screen = new Group();
    screen.position.set(3.76, 2.29, 0);
    screen.rotation.set(0, Math.PI / 2, 0);
    const tilt = new Group();
    tilt.rotation.x = -slope;
    const rim = new Mesh(new ExtrudeGeometry(roundRect(-1.06, -0.5, 2.12, 1.02, 0.14), { depth: 0.02, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 }), rubber);
    const pane = new Mesh(new ExtrudeGeometry(roundRect(-1.0, -0.44, 2.0, 0.9, 0.1), { depth: 0.01, bevelEnabled: false }), glossGlass(shine));
    pane.position.z = 0.045;
    tilt.add(rim, pane);
    screen.add(tilt);
    this.chassis.add(screen);
  }

  private front(bits: Kit, chrome: Kit) {
    const x = FRONT;
    bits.add(new RoundedBoxGeometry(0.08, 0.34, 1.16, 3, 0.04), INK, { at: [x + 0.02, 1.16, 0] });
    for (let i = 0; i < 4; i++) chrome.box(0.05, 0.028, 1.06, "#e8e6f4", { at: [x + 0.065, 1.045 + i * 0.078, 0] });
    // Bumper, with a number plate and a bar in front
    bits.add(new RoundedBoxGeometry(0.34, 0.3, 2.46, 4, 0.09), "#242038", { at: [x + 0.06, 0.62, 0] });
    bits.box(0.02, 0.15, 0.62, "#ffffff", { at: [x + 0.25, 0.64, 0] });
    bits.box(0.025, 0.07, 0.48, "#241a45", { at: [x + 0.253, 0.64, 0] });
    for (const z of [-0.62, 0.62]) chrome.rod([x + 0.28, 0.5, z], [x + 0.28, 1.06, z], 0.035, "#e8e6f4");
    chrome.rod([x + 0.28, 1.04, -0.72], [x + 0.28, 1.04, 0.72], 0.035, "#e8e6f4");
    for (const z of [-0.86, 0.86]) {
      chrome.add(new CylinderGeometry(0.2, 0.21, 0.1, 24), "#f4f2ff", { at: [x + 0.01, 1.12, z], turn: [0, 0, Math.PI / 2] });
      bits.box(0.06, 0.1, 0.2, "#ff9a2e", { at: [x + 0.0, 1.4, z] });
    }
    // A sun visor over the windscreen
    bits.add(new RoundedBoxGeometry(0.42, 0.07, 2.2, 2, 0.03), YELLOW, { at: [3.56, 2.95, 0], turn: [0, 0, -0.32] });
    // Wipers
    for (const z of [-0.55, 0.35]) bits.rod([4.1, 1.84, z], [3.86, 2.22, z + 0.42], 0.016, INK);
    // Mirror on our side
    chrome.rod([3.62, 2.42, SIDE], [4.0, 2.5, SIDE + 0.26], 0.025, "#c9c6da");
    bits.add(new RoundedBoxGeometry(0.16, 0.46, 0.26, 3, 0.06), INK, { at: [4.02, 2.26, SIDE + 0.26] });
    chrome.box(0.01, 0.36, 0.19, "#dfeaf7", { at: [3.935, 2.26, SIDE + 0.26] });
  }

  private roof(bits: Kit, chrome: Kit) {
    const y = ROOF + 0.17;
    for (const z of [-0.92, 0.92]) chrome.rod([-3.75, y, z], [1.15, y, z], 0.032, "#d9d6e8");
    for (const z of [-0.92, 0.92]) chrome.rod([-3.75, y + 0.17, z], [1.15, y + 0.17, z], 0.026, "#d9d6e8");
    for (let x = -3.75; x < 1.3; x += 0.98) {
      chrome.rod([x, y, -0.92], [x, y, 0.92], 0.026, "#d9d6e8");
      for (const z of [-0.92, 0.92]) chrome.rod([x, ROOF - 0.03, z], [x, y + 0.17, z], 0.026, "#d9d6e8");
    }
    const bag = (w: number, h: number, d: number, colour: string, x: number, z: number, strap?: string, up = 0) => {
      bits.add(new RoundedBoxGeometry(w, h, d, 3, 0.07), colour, { at: [x, y + 0.03 + up + h / 2, z] }, 0.8);
      if (strap) for (const s of [-0.28, 0.28]) bits.box(0.07, h + 0.014, d + 0.014, strap, { at: [x + w * s, y + 0.03 + up + h / 2, z] });
    };
    bag(1.1, 0.42, 0.8, TEAL, -3.05, 0.4, "#0c6f69");
    bag(0.9, 0.34, 0.7, "#c98345", -2.95, -0.42, "#6f4020");
    bag(0.86, 0.3, 0.7, "#8a66df", -3.02, 0.36, "#ffc400", 0.42);
    bag(0.72, 0.5, 0.62, YELLOW, -1.95, 0.45, "#c47f00");
    bag(1.0, 0.36, 0.74, "#f3eee2", -1.85, -0.4, CORAL);
    // A rolled mattress, a woven basket and the spare wheel
    bits.add(new CylinderGeometry(0.27, 0.27, 1.5, 20), "#f38fb1", { at: [-0.72, y + 0.3, 0.02], turn: [Math.PI / 2, 0, 0] });
    for (const z of [-0.45, 0.45]) bits.add(new CylinderGeometry(0.283, 0.283, 0.09, 20), "#fff3f7", { at: [-0.72, y + 0.3, z], turn: [Math.PI / 2, 0, 0] });
    const weave = [YELLOW, CORAL, "#1e1353", TEAL, YELLOW];
    weave.forEach((colour, i) => bits.add(new CylinderGeometry(0.235 + i * 0.016, 0.22 + i * 0.016, 0.085, 20), colour, { at: [0.02, y + 0.07 + i * 0.085, 0.46] }));
    bits.add(new TorusGeometry(0.27, 0.11, 10, 24), "#211c33", { at: [0.58, y + 0.13, 0.1], turn: [Math.PI / 2, 0, 0] });
    bits.add(new CylinderGeometry(0.17, 0.17, 0.12, 16), "#cfcbe0", { at: [0.58, y + 0.13, 0.1] });
    // Air vents
    bits.add(new RoundedBoxGeometry(0.9, 0.13, 0.9, 3, 0.05), "#ff7a5e", { at: [2.1, ROOF + 0.05, 0] });
    // Ladder at the back
    for (const z of [0.5, 0.92]) chrome.rod([REAR - 0.1, 0.95, z], [REAR - 0.1, 3.1, z], 0.028, "#d9d6e8");
    for (let h = 1.1; h < 3; h += 0.3) chrome.rod([REAR - 0.1, h, 0.5], [REAR - 0.1, h, 0.92], 0.022, "#d9d6e8");
  }

  private details(bits: Kit, chrome: Kit) {
    // The underside, so daylight only shows around the wheels
    bits.box(8.2, 0.42, 1.8, "#0f0c20", { at: [0, 0.62, 0] });
    for (const x of WHEELS) {
      bits.add(new TorusGeometry(ARCH + 0.005, 0.042, 8, 28, Math.PI), INK, { at: [x, FLOOR, SIDE - 0.015] });
      bits.box(ARCH * 2, 0.7, 0.04, "#0a0818", { at: [x, 0.85, 0.5] });
    }
    // The frame around the lit sign
    bits.add(new RoundedBoxGeometry(SIGN.w + 0.14, SIGN.h + 0.09, 0.06, 2, 0.028), "#0e0b1f", { at: [SIGN.x, SIGN.y, SIDE] });
    // Gutter over the windows, door handle and fuel cap
    chrome.rod([REAR + 0.4, 2.585, SIDE + 0.005], [2.0, 2.585, SIDE + 0.005], 0.014, "#ffd9d0");
    chrome.add(new RoundedBoxGeometry(0.24, 0.05, 0.05, 2, 0.02), "#f4f2ff", { at: [2.36, 1.5, SIDE + 0.03] });
    chrome.add(new CylinderGeometry(0.095, 0.095, 0.03, 20), "#f4f2ff", { at: [-3.82, 1.36, SIDE + 0.01], turn: [Math.PI / 2, 0, 0] });
    bits.add(new RoundedBoxGeometry(0.1, 0.34, 2.36, 2, 0.04), "#242038", { at: [REAR - 0.03, 0.66, 0] });
    for (const x of WHEELS) bits.box(0.04, 0.34, 0.36, "#100d20", { at: [x - ARCH - 0.06, 0.36, SIDE - 0.2] });
    chrome.rod([REAR - 0.16, 0.4, 0.62], [REAR + 0.5, 0.4, 0.62], 0.05, "#b9b5cc");
  }

  private lamps() {
    const lamp = (shape: BufferGeometry, colour: string, at: Point, day: number, night: number, turn: Point = [0, 0, 0]) => {
      const mesh = new Mesh(shape, this.glow(new MeshStandardMaterial({ color: colour, emissive: colour, emissiveIntensity: day, roughness: 0.2 }), day, night));
      mesh.position.set(...at);
      mesh.rotation.set(...turn);
      this.chassis.add(mesh);
    };
    const face: Point = [0, Math.PI / 2, 0];
    for (const z of [-0.86, 0.86]) lamp(new SphereGeometry(0.165, 20, 10, 0, 7, 0, 0.9), "#fff3cf", [FRONT - 0.02, 1.12, z], 0.5, 3, [0, 0, -Math.PI / 2]);
    for (const z of [-0.7, 0.7]) lamp(new CircleGeometry(0.07, 16), "#ffe08a", [FRONT + 0.24, 0.6, z], 0.4, 2, face);
    const amber = new BoxGeometry(0.16, 0.07, 0.04);
    for (let i = 0; i < 4; i++) lamp(amber, "#ff9a2e", [-3.95 + i * 2.4, 2.93, SIDE - 0.05], 0.35, 2.2);
    const side = new BoxGeometry(0.2, 0.06, 0.03);
    for (const x of [-3.72, 3.6]) lamp(side, "#ff9a2e", [x, 0.86, SIDE + 0.01], 0.35, 2);
    lamp(new BoxGeometry(0.05, 0.42, 0.2), "#ff3b30", [REAR - 0.02, 1.2, SIDE - 0.16], 0.5, 2.6);
  }

  private wheel(x: number, trim: MeshStandardMaterial, metal: MeshStandardMaterial) {
    const turning = new Group();
    turning.position.set(x, RADIUS, SIDE - 0.2);
    const ring = (points: [number, number][]) => new LatheGeometry(points.map(([r, z]) => new Vector2(r, z)), 40);
    const flat: Point = [Math.PI / 2, 0, 0];
    const rubber = new Kit();
    rubber.add(ring([[0.29, -0.17], [0.44, -0.17], [0.505, -0.12], [RADIUS, -0.05], [RADIUS, 0.05], [0.505, 0.12], [0.44, 0.17], [0.37, 0.185], [0.3, 0.165]]), "#1d1930", { turn: flat });
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      rubber.box(0.05, 0.02, 0.2, "#0f0c1d", { at: [Math.cos(a) * (RADIUS - 0.002), Math.sin(a) * (RADIUS - 0.002), 0], turn: [0, 0, a + Math.PI / 2] });
    }
    // White ring on the tyre, and dark holes around the rim
    rubber.add(new TorusGeometry(0.4, 0.012, 6, 40), "#ffffff", { at: [0, 0, 0.186] });
    rubber.add(new CircleGeometry(0.28, 32), "#17132b", { at: [0, 0, 0.06] });
    const rim = new Kit();
    rim.add(ring([[0.31, 0.15], [0.295, 0.185], [0.268, 0.165], [0.262, 0.1]]), "#f0eefa", { turn: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      rim.add(new RoundedBoxGeometry(0.2, 0.07, 0.04, 2, 0.018), "#e6e3f5", { at: [Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0.1], turn: [0, 0, a] });
    }
    rim.add(new CylinderGeometry(0.1, 0.12, 0.1, 20), "#e6e3f5", { at: [0, 0, 0.11], turn: flat });
    const cap = new Kit();
    cap.add(new SphereGeometry(0.085, 18, 8, 0, 7, 0, 1.5), YELLOW, { at: [0, 0, 0.15], turn: flat });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      cap.add(new CylinderGeometry(0.014, 0.014, 0.03, 6), "#ffffff", { at: [Math.cos(a) * 0.108, Math.sin(a) * 0.108, 0.15], turn: flat });
    }
    turning.add(rubber.build(new MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })), rim.build(metal), cap.build(trim));
    this.wheels.push(turning);
    this.group.add(turning);
    // The far wheels only show as dark shapes under the floor
    const far = new Mesh(new CylinderGeometry(RADIUS, RADIUS, 0.34, 24), new MeshStandardMaterial({ color: "#14101f", roughness: 1 }));
    far.rotation.x = Math.PI / 2;
    far.position.set(x, RADIUS, -SIDE + 0.2);
    far.castShadow = true;
    this.group.add(far);
  }

  private shadowAndBeams(headlights: boolean) {
    const blob = paint(256, 128, (pen, w, h) => {
      pen.scale(w, h);
      const g = pen.createRadialGradient(0.5, 0.5, 0, 0.5, 0.5, 0.5);
      g.addColorStop(0, "rgb(0 0 0 / 1)");
      g.addColorStop(0.62, "rgb(0 0 0 / .72)");
      g.addColorStop(1, "rgb(0 0 0 / 0)");
      pen.fillStyle = g;
      pen.fillRect(0, 0, 1, 1);
    });
    const under = new Mesh(new PlaneGeometry(10, 3.9), new MeshBasicMaterial({ map: blob, transparent: true, opacity: 0.72, depthWrite: false, fog: false }));
    under.rotation.x = -Math.PI / 2;
    under.position.y = 0.02;
    under.renderOrder = 1;
    this.group.add(under);

    const light = (texture: CanvasTexture, w: number, h: number, at: Point, flat: boolean, night: number, colour = "#ffffff") => {
      const material = new MeshBasicMaterial({ map: texture, color: colour, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false });
      const mesh = new Mesh(new PlaneGeometry(w, h), material);
      if (flat) mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(...at);
      mesh.renderOrder = 3;
      this.beams.push({ material, night });
      this.group.add(mesh);
    };
    const soft = paint(256, 128, (pen, w, h) => {
      pen.scale(w, h);
      const g = pen.createRadialGradient(0.5, 0.5, 0, 0.5, 0.5, 0.5);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.5, "#6a6a6a");
      g.addColorStop(1, "#000000");
      pen.fillStyle = g;
      pen.fillRect(0, 0, 1, 1);
    });
    light(soft, 12.5, 5.6, [0, 0.03, 0.2], true, 0.8, "#12c9ba");
    const beam = paint(512, 256, (pen, w, h) => {
      for (let y = 0; y < h; y++) {
        const g = pen.createLinearGradient(0, 0, w, 0);
        g.addColorStop(0, "#fff");
        g.addColorStop(0.25, "#8a8a8a");
        g.addColorStop(1, "#000");
        pen.fillStyle = g;
        pen.fillRect(0, y, w, 1);
      }
      // Narrow at the lamp and soft at the edges
      const image = pen.getImageData(0, 0, w, h);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const spread = 0.07 + 0.43 * (x / w);
          const edge = Math.max(0, 1 - Math.abs(y / h - 0.5) / spread);
          const i = (y * w + x) * 4;
          const v = image.data[i]! * edge * edge * (3 - 2 * edge);
          image.data[i] = image.data[i + 1] = image.data[i + 2] = v;
        }
      pen.putImageData(image, 0, 0);
    });
    light(beam, 15, 5.2, [FRONT + 7.6, 0.95, 0.86], false, 0.42, "#ffe2a0");
    light(beam, 17, 8, [FRONT + 8.7, 0.035, 0], true, 0.85, "#ffd98c");
    for (const z of [-0.86, 0.86]) light(soft, 1.9, 1.9, [FRONT + 0.16, 1.12, z], false, 0.8, "#ffe6ae");

    this.spot.position.set(FRONT + 0.2, 1.3, 0);
    this.spot.target.position.set(FRONT + 12, 0.2, -1.5);
    // Real light from the headlights is too much work for phones. They only get the beams.
    if (headlights) this.group.add(this.spot, this.spot.target);
  }

  private beams: { material: MeshBasicMaterial; night: number }[] = [];

  board(text: string, still?: boolean) {
    this.sign.show(text, still);
  }

  /** 0 is daylight, 1 is night. */
  light(amount: number) {
    for (const { material, day, night } of this.glowing) {
      const v = day + (night - day) * amount;
      if (material instanceof MeshStandardMaterial) material.emissiveIntensity = v;
      else material.color.setScalar(v);
    }
    for (const { material, night } of this.beams) {
      material.opacity = night * amount;
      material.visible = amount > 0.02;
    }
    this.spot.intensity = 130 * amount;
  }

  pose(dt: number, turn: number, lean: number, bump: number, hop: number) {
    this.sign.step(dt);
    for (const wheel of this.wheels) wheel.rotation.z = -turn;
    this.chassis.position.y = bump + hop;
    this.chassis.rotation.z = lean;
    this.chassis.rotation.x = bump * 0.25;
  }

  static radius = RADIUS;
}

const glossGlass = (shine: Shine) => polish(new MeshStandardMaterial({ color: "#16233c", roughness: 0.1 }), shine, 0.4, 0.85);
