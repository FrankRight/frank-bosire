import {
  AdditiveBlending,
  BoxGeometry,
  CapsuleGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SphereGeometry,
  TubeGeometry,
  Vector3,
  type IUniform,
  type Texture,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { dice, Kit, mix, paint, type Point } from "./kit";
import { polish, type Shine } from "./shine";
import { ACACIA, BUSH, JACARANDA, leafMaterial, leafPictures, Leaves, ROUND } from "./leaves";

/** Where things are, front to back, in metres. The bus drives along z = 0. */
export const KERB = -2.4;
const PATH = -7.4;

type Chunk = { solid: Kit; shiny: Kit; leaves: Leaves; grass: Leaves; lit: Kit; bulbs: Kit };

const curve = (points: Point[], steps: number, radius: number, sides = 7) => new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), steps, radius, sides);

export class Street {
  readonly group = new Group();
  private pictures = leafPictures();
  private petals: MeshLambertMaterial;
  private grass: MeshLambertMaterial;
  private solid = new MeshLambertMaterial({ vertexColors: true });
  private shiny: MeshStandardMaterial;
  private bulbs = new MeshLambertMaterial({ color: "#fff1cc", emissive: "#ffdf9a", emissiveIntensity: 0 });
  private lit = new MeshLambertMaterial({ vertexColors: true, emissive: "#ffb45a", emissiveIntensity: 0 });
  private pools: MeshBasicMaterial;
  private cones: MeshBasicMaterial;
  private blankets: MeshBasicMaterial;
  private chunks = new Map<number, Chunk>();
  private cars: { mesh: InstancedMesh; lights: InstancedMesh<PlaneGeometry, MeshBasicMaterial>; list: { offset: number; speed: number; lane: number }[]; from: number; to: number } | null = null;
  private walkers: { mesh: Group; neck: Group; x: number; pace: number; phase: number }[] = [];

  constructor(shine: Shine, time: IUniform<number>) {
    this.petals = leafMaterial(this.pictures.petals, time);
    this.grass = leafMaterial(this.pictures.grass, time);
    this.shiny = polish(new MeshStandardMaterial({ vertexColors: true, roughness: 0.35 }), shine, 0.08, 0.6);
    const pool = paint(128, 128, (pen, w, h) => {
      const g = pen.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, "#fff");
      g.addColorStop(0.45, "#777");
      g.addColorStop(1, "#000");
      pen.fillStyle = g;
      pen.fillRect(0, 0, w, h);
    });
    const additive = { transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, fog: false };
    this.pools = new MeshBasicMaterial({ map: pool, color: "#ffcf7d", ...additive });
    this.cones = new MeshBasicMaterial({
      color: "#ffdc98",
      side: DoubleSide,
      ...additive,
      map: paint(4, 128, (pen, w, h) => {
        const g = pen.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, "#fff");
        g.addColorStop(0.35, "#555");
        g.addColorStop(1, "#000");
        pen.fillStyle = g;
        pen.fillRect(0, 0, w, h);
      }),
    });
    this.blankets = new MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      map: paint(256, 128, (pen, w, h) => {
        const roll = dice(31);
        const tones = ["#8a66df", "#a684f0", "#7247c9", "#c3aef8"];
        for (let i = 0; i < 420; i++) {
          const a = roll() * 6.28;
          const d = roll() ** 0.7;
          pen.fillStyle = tones[i % 4]!;
          pen.beginPath();
          pen.ellipse(w / 2 + Math.cos(a) * d * w * 0.48, h / 2 + Math.sin(a) * d * h * 0.46, 2.6, 1.7, roll() * 3, 0, 7);
          pen.fill();
        }
      }),
    });
  }

  private chunk(x: number) {
    const key = Math.floor(x / 60);
    let found = this.chunks.get(key);
    if (!found) {
      const roll = dice(key * 97 + 13);
      this.chunks.set(key, (found = { solid: new Kit(), shiny: new Kit(), leaves: new Leaves(roll), grass: new Leaves(roll), lit: new Kit(), bulbs: new Kit() }));
    }
    return found;
  }

  /** Road, kerb, pavement and the land behind them. "land" gives the colour of the ground along the way. */
  ground(from: number, to: number, land: [at: number, colour: string][]) {
    const length = to - from;
    const strip = (z0: number, z1: number, y: number, picture: Texture, tile: number) => {
      picture.wrapS = picture.wrapT = RepeatWrapping;
      const g = new PlaneGeometry(length, z1 - z0);
      const uv = g.attributes.uv!;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * length) / tile, 1 - ((1 - uv.getY(i)) * (z1 - z0)) / tile);
      const mesh = new Mesh(g, new MeshLambertMaterial({ map: picture }));
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set((from + to) / 2, y, (z0 + z1) / 2);
      mesh.receiveShadow = true;
      this.group.add(mesh);
    };
    strip(KERB, KERB + 12, 0, paint(1024, 1024, tarmac), 12);
    strip(PATH, KERB - 0.3, 0.18, paint(512, 512, paving), 2.4);

    const stripes = paint(128, 16, (pen, w, h) => {
      pen.fillStyle = "#f6f3ff";
      pen.fillRect(0, 0, w, h);
      pen.fillStyle = "#1f1a33";
      pen.fillRect(0, 0, w / 2, h);
      pen.fillStyle = "rgb(20 18 30 / .35)";
      for (const x of [0, w / 2]) pen.fillRect(x, 0, 1.5, h);
    });
    stripes.wrapS = RepeatWrapping;
    stripes.repeat.set(length / 3, 1);
    const kerb = new Mesh(new BoxGeometry(length, 0.22, 0.32), new MeshLambertMaterial({ map: stripes }));
    kerb.position.set((from + to) / 2, 0.1, KERB - 0.15);
    kerb.receiveShadow = kerb.castShadow = true;
    this.group.add(kerb);

    const mottled = paint(512, 512, (pen, w, h) => {
      pen.fillStyle = "#ffffff";
      pen.fillRect(0, 0, w, h);
      const roll = dice(8);
      for (let i = 0; i < 2600; i++) {
        const v = 150 + roll() * 105;
        pen.fillStyle = `rgb(${v} ${v} ${v * 0.94} / .34)`;
        pen.beginPath();
        pen.ellipse(roll() * w, roll() * h, 3 + roll() * 22, 2 + roll() * 9, 0, 0, 7);
        pen.fill();
      }
    });
    mottled.wrapS = mottled.wrapT = RepeatWrapping;
    const deep = PATH + 420;
    const g = new PlaneGeometry(length, deep, Math.ceil(length / 12), 10);
    const at = g.attributes.position!;
    const uv = g.attributes.uv!;
    const colours: number[] = [];
    const a = new Color();
    const b = new Color();
    for (let i = 0; i < at.count; i++) {
      const x = (from + to) / 2 + at.getX(i);
      const back = (at.getY(i) / deep + 0.5) ** 2; // rows are closer together near the road
      at.setXYZ(i, x, 0, PATH - back * deep);
      uv.setXY(i, x / 9, (back * deep) / 9);
      let k = 0;
      while (k < land.length - 2 && x > land[k + 1]![0]) k++;
      const [x0, c0] = land[k]!;
      const [x1, c1] = land[k + 1]!;
      a.set(c0).lerp(b.set(c1), Math.min(1, Math.max(0, (x - x0) / (x1 - x0))));
      colours.push(a.r, a.g, a.b);
    }
    g.setAttribute("color", new Float32BufferAttribute(colours, 3));
    g.computeVertexNormals();
    const earth = new Mesh(g, new MeshLambertMaterial({ map: mottled, vertexColors: true }));
    earth.position.y = 0.1;
    earth.receiveShadow = true;
    this.group.add(earth);
  }

  tufts(from: number, to: number, dark: string, light: string, seed: number, thick = 1) {
    const roll = dice(seed);
    const low = new Color(dark);
    const high = new Color(light);
    const up = new Vector3(0, 0.85, 0.5).normalize();
    for (let x = from; x < to; x += (0.22 + roll() * 0.6) / thick) {
      const z = PATH - 0.15 - roll() ** 2 * 7;
      this.chunk(x).grass.card(x, 0.06, z, 0.5 + roll() * 0.55, 0, up, new Color().lerpColors(low, high, roll()), true);
    }
  }

  jacaranda(x: number, z: number, size = 1) {
    const { leaves, solid } = this.chunk(x);
    leaves.crown(x, z, size, JACARANDA, 620, 1.35, "#5a37b4", "#c3a6ff");
    const limb = (points: Point[], r: number) => solid.add(curve(points, 10, r), "#6b4c4a", { at: [x, 0, z], size }, 0.75);
    limb([[0, 0, 0], [0.1, 1.6, 0], [-0.5, 3.1, 0.1], [-2.2, 4.9, 0.2]], 0.24);
    limb([[0.08, 0, 0], [0.2, 1.9, 0], [1, 3.4, 0], [2.4, 5.2, 0]], 0.22);
    limb([[0.1, 1.4, 0], [0.2, 3, 0.1], [0.1, 5, 0], [0.2, 6.4, 0]], 0.17);
    // Fallen flowers
    const blanket = new Mesh(new PlaneGeometry(9 * size, 4.6 * size), this.blankets);
    blanket.rotation.x = -Math.PI / 2;
    blanket.position.set(x, 0.24, z + 0.6);
    blanket.renderOrder = 1;
    this.group.add(blanket);
  }

  tree(x: number, z: number, size = 1, dark = "#2f6b45", light = "#8fc463", cards = 330) {
    const { leaves, solid } = this.chunk(x);
    leaves.crown(x, z, size, ROUND, cards, 1.15 * Math.sqrt(330 / cards), dark, light);
    solid.rod([x, 0, z], [x + 0.1 * size, 3.6 * size, z], 0.2 * size, "#654a42", 0.12 * size);
  }

  acacia(x: number, z: number, size = 1) {
    const { leaves, solid } = this.chunk(x);
    leaves.crown(x, z, size, ACACIA, 420, 1.15, "#4b5a25", "#b9b24e", 0.34);
    const limb = (points: Point[], r: number) => solid.add(curve(points, 8, r, 6), "#5a4036", { at: [x, 0, z], size }, 0.75);
    limb([[0, 0, 0], [0.2, 1.8, 0], [-0.8, 3.6, 0], [-3.2, 5.3, 0]], 0.17);
    limb([[0, 0, 0], [0.25, 2.2, 0], [1.2, 4, 0], [3.2, 5.4, 0]], 0.17);
    limb([[0.2, 2, 0], [0.2, 3.8, 0], [0, 5.7, 0]], 0.12);
  }

  palm(x: number, z: number, size = 1) {
    const { solid } = this.chunk(x);
    solid.add(curve([[0, 0, 0], [0.5, 2.6, 0], [0.7, 5, 0], [0.5, 7.4, 0]], 14, 0.16), "#8d6b4f", { at: [x, 0, z], size }, 0.7);
    for (let i = 0; i < 11; i++) {
      const frond = new PlaneGeometry(3.4, 0.75, 9, 2);
      const at = frond.attributes.position!;
      for (let k = 0; k < at.count; k++) {
        const t = at.getX(k) / 3.4 + 0.5;
        const w = at.getY(k);
        const wide = Math.max(0, Math.sin(Math.min(1, t * 1.02) * Math.PI)) ** 0.6;
        at.setXYZ(k, t * 3.1, 0.75 * t - 2.3 * t * t - Math.abs(w) * 0.7, w * wide * 1.2);
      }
      frond.computeVertexNormals();
      const under = frond.clone();
      const faces = under.index!;
      for (let k = 0; k < faces.count; k += 3) {
        const swap = faces.getX(k);
        faces.setX(k, faces.getX(k + 1));
        faces.setX(k + 1, swap);
      }
      const place = { at: [x + 0.5 * size, 7.4 * size, z] as Point, turn: [0, (i / 11) * Math.PI * 2 + 0.3, 0] as Point, size };
      solid.add(frond, i % 2 ? "#3f8f4f" : "#57a653", place).add(under, "#2f7040", place);
    }
  }

  bougainvillea(x: number, z: number, size = 1) {
    const { leaves } = this.chunk(x);
    leaves.crown(x + 0.3, z - 0.3, size * 1.05, BUSH, 40, 0.8, "#27563a", "#6fae55");
    leaves.crown(x, z, size, BUSH, 90, 0.95, "#8d1458", "#ff7cc0");
  }

  lamp(x: number, stork = false) {
    const z = -6.4;
    const { solid, bulbs } = this.chunk(x);
    solid.rod([x, 0.1, z], [x, 8, z], 0.12, "#4a4560", 0.075, 10);
    solid.add(new CylinderGeometry(0.2, 0.26, 0.7, 12), "#3a3550", { at: [x, 0.5, z] });
    solid.add(curve([[0, 7.9, 0], [0.05, 8.5, 0.25], [0.2, 8.75, 1.1], [0.3, 8.75, 2.1]], 12, 0.065), "#4a4560", { at: [x, 0, z] });
    solid.add(new RoundedBoxGeometry(0.42, 0.14, 0.95, 2, 0.06), "#4a4560", { at: [x + 0.32, 8.76, z + 2.3] });
    bulbs.box(0.3, 0.04, 0.72, "#fff", { at: [x + 0.32, 8.67, z + 2.32] });
    const cone = new Mesh(new ConeGeometry(2.5, 8.3, 20, 1, true), this.cones);
    cone.position.set(x + 0.32, 4.5, z + 2.3);
    cone.renderOrder = 3;
    const pool = new Mesh(new PlaneGeometry(8.5, 8.5), this.pools);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(x + 0.32, 0.22, z + 2.6);
    pool.renderOrder = 2;
    this.group.add(cone, pool);
    if (stork) this.stork(solid, [x + 0.25, 8.84, z + 1.3]);
  }

  /** A marabou stork, keeping an eye on the traffic. */
  private stork(kit: Kit, [x, y, z]: Point) {
    for (const s of [-0.09, 0.09]) kit.rod([x, y, z + s], [x, y + 0.75, z + s], 0.024, "#d9cfc6");
    kit.add(new SphereGeometry(0.42, 16, 12), "#3a3750", { at: [x - 0.1, y + 1.02, z], size: [1.15, 0.88, 0.75], turn: [0, 0, 0.5] });
    kit.add(new SphereGeometry(0.3, 14, 10), "#f6f0e8", { at: [x + 0.17, y + 1.02, z + 0.02], size: [0.75, 1.05, 0.8], turn: [0, 0, 0.25] });
    kit.add(new ConeGeometry(0.2, 0.6, 10), "#2d2a42", { at: [x - 0.55, y + 0.74, z], turn: [0, 0, 2.2], size: [1, 1, 0.6] });
    kit.rod([x + 0.24, y + 1.2, z], [x + 0.44, y + 1.62, z], 0.062, "#ee9f8c", 0.05);
    kit.add(new SphereGeometry(0.115, 12, 10), "#ee9f8c", { at: [x + 0.47, y + 1.68, z] });
    kit.add(new ConeGeometry(0.062, 0.62, 8), "#dccba3", { at: [x + 0.8, y + 1.55, z], turn: [0, 0, -1.95] });
    kit.add(new SphereGeometry(0.018, 6, 6), "#120e2b", { at: [x + 0.52, y + 1.72, z + 0.095] });
  }

  kiosk(x: number, kind: 0 | 1 | 2) {
    const z = -9.6;
    const { solid, lit } = this.chunk(x);
    const [wall, dark, stripe, name] = ([["#1c8f66", "#0f5e42", "#f4442e", "SHOP"], ["#2d6fd1", "#1c4690", "#ffc400", "FRUIT"], ["#c14a6e", "#7d2745", "#19c2b8", "COFFEE"]] as const)[kind];
    const w = 4.4;
    solid.box(w, 2.9, 2.6, wall, { at: [x, 1.5, z] }, 0.7);
    for (let i = 0; i < 9; i++) solid.box(0.05, 2.9, 0.03, dark, { at: [x - w / 2 + 0.25 + i * 0.49, 1.5, z + 1.31] });
    // The open counter
    solid.box(2.9, 1.35, 0.1, "#1a1730", { at: [x - 0.45, 1.95, z + 1.3] });
    lit.box(2.7, 1.2, 0.06, "#ffdc98", { at: [x - 0.45, 1.95, z + 1.34] });
    const goods = ["#f4442e", "#ffc400", "#19c2b8", "#8a66df", "#ffffff", "#ff9142"];
    const fruit = ["#f4442e", "#ff9142", "#ffc400"];
    for (let row = 0; row < 2; row++) {
      solid.box(2.7, 0.05, 0.3, "#6a4a35", { at: [x - 0.45, 1.5 + row * 0.55, z + 1.42] });
      for (let i = 0; i < 9; i++) {
        const h = 0.2 + ((i * 7 + row * 3) % 4) * 0.055;
        const gx = x - 1.65 + i * 0.3;
        if (kind === 1) solid.add(new SphereGeometry(0.115, 10, 8), fruit[(i + row) % 3]!, { at: [gx, 1.64 + row * 0.55, z + 1.45] });
        else solid.box(0.17, h, 0.14, goods[(i * 5 + row) % 6]!, { at: [gx, 1.53 + row * 0.55 + h / 2, z + 1.45] });
      }
    }
    solid.box(3.1, 0.09, 0.62, "#c98345", { at: [x - 0.45, 1.25, z + 1.55] });
    solid.box(0.95, 2.1, 0.06, dark, { at: [x + 1.6, 1.15, z + 1.33] });
    // Striped awning, sloping towards the road
    for (let i = 0; i < 10; i++) {
      const at = x - w / 2 - 0.15 + (i + 0.5) * 0.47;
      const tone = i % 2 ? "#ffffff" : stripe;
      solid.box(0.47, 0.05, 1.5, tone, { at: [at, 2.82, z + 1.95], turn: [0.42, 0, 0] });
      solid.add(new CylinderGeometry(0.235, 0.235, 0.04, 16), tone, { at: [at, 2.52, z + 2.62], turn: [Math.PI / 2, 0, 0] });
    }
    solid.box(w + 0.5, 0.12, 3, "#e9e2da", { at: [x, 3, z] });
    // The name, standing on the roof
    const sign = paint(512, 128, (pen, sw, sh) => {
      pen.fillStyle = "#ffc400";
      pen.fillRect(0, 0, sw, sh);
      pen.strokeStyle = "#1e1353";
      pen.lineWidth = 10;
      pen.strokeRect(9, 9, sw - 18, sh - 18);
      pen.fillStyle = "#1e1353";
      pen.font = `900 82px "Archivo Variable", Arial, sans-serif`;
      pen.textAlign = "center";
      pen.textBaseline = "middle";
      pen.fillText(name, sw / 2, sh / 2 + 5);
    });
    const face = new Mesh(new PlaneGeometry(3.4, 0.85), new MeshLambertMaterial({ map: sign }));
    face.position.set(x, 3.62, z + 1.1);
    this.group.add(face);
    solid.box(3.5, 0.95, 0.12, "#1e1353", { at: [x, 3.62, z + 1.02] });
    // Crates outside
    for (let i = 0; i < 3; i++) {
      const cx = x - 1.5 + i * 0.85;
      solid.box(0.74, 0.34, 0.5, "#b97b45", { at: [cx, 0.37, z + 2.5] });
      for (let k = 0; k < 6; k++) solid.add(new SphereGeometry(0.12, 8, 6), ["#f4442e", "#ffb02e", "#7fb646"][(i + kind) % 3]!, { at: [cx - 0.24 + (k % 3) * 0.24, 0.58, z + 2.4 + Math.floor(k / 3) * 0.2] });
    }
  }

  bench(x: number) {
    const { solid } = this.chunk(x);
    const z = -6.3;
    for (let i = 0; i < 3; i++) solid.box(2, 0.06, 0.14, "#c98345", { at: [x, 0.66, z + i * 0.17] });
    for (let i = 0; i < 2; i++) solid.box(2, 0.14, 0.05, "#c98345", { at: [x, 0.92 + i * 0.2, z - 0.12] });
    for (const s of [-0.8, 0.8]) solid.box(0.08, 0.95, 0.5, "#2c2840", { at: [x + s, 0.6, z + 0.1] });
  }

  planter(x: number) {
    this.chunk(x).solid.add(new CylinderGeometry(0.5, 0.36, 0.62, 18), "#d98a5e", { at: [x, 0.48, -6.6] }, 0.7);
    this.bougainvillea(x, -6.6, 0.62);
  }

  private car(kit: Kit, [x, y, z]: Point, colour: string) {
    kit.add(new RoundedBoxGeometry(4.1, 0.72, 1.75, 4, 0.2), colour, { at: [x, y + 0.66, z] });
    kit.add(new RoundedBoxGeometry(2.3, 0.62, 1.5, 4, 0.2), colour, { at: [x - 0.2, y + 1.2, z] });
    kit.add(new RoundedBoxGeometry(2.1, 0.42, 1.53, 3, 0.12), "#1d2a44", { at: [x - 0.2, y + 1.2, z] });
    kit.add(new RoundedBoxGeometry(2.34, 0.4, 1.3, 3, 0.12), "#1d2a44", { at: [x - 0.2, y + 1.18, z] });
    for (const wx of [-1.25, 1.25])
      for (const wz of [-0.8, 0.8]) {
        kit.add(new CylinderGeometry(0.34, 0.34, 0.22, 18), "#1a1628", { at: [x + wx, y + 0.34, z + wz], turn: [Math.PI / 2, 0, 0] });
        kit.add(new CylinderGeometry(0.19, 0.19, 0.24, 14), "#dcd8ea", { at: [x + wx, y + 0.34, z + wz], turn: [Math.PI / 2, 0, 0] });
      }
  }

  /** Cars in a row behind the pavement, for the stop about importing them. */
  carYard(x: number) {
    ["#f4442e", "#f7f5ff", "#1557c0", "#ffc400", "#19c2b8"].forEach((tone, i) => this.car(this.chunk(x + i * 5).shiny, [x + i * 5, 0.1, -10.5], tone));
    const { solid } = this.chunk(x);
    const flags = ["#f4442e", "#ffc400", "#19c2b8", "#8a66df"];
    for (const px of [x - 3, x + 10, x + 23]) solid.rod([px, 0, -12.6], [px, 5.6, -12.6], 0.07, "#d9d6e8");
    for (let i = 0; i < 34; i++) {
      const t = (i % 17) / 17;
      const px = x - 3 + (i < 17 ? 0 : 13) + t * 13;
      solid.add(new ConeGeometry(0.22, 0.5, 3), flags[i % 4]!, { at: [px, 5.35 - Math.sin(t * Math.PI) * 1.1, -12.6], turn: [Math.PI, 0.5, 0], size: [1, 1, 0.15] });
    }
  }

  timberYard(x: number) {
    const tones = ["#e0a763", "#d39550", "#edbb7b", "#c78645"];
    for (let s = 0; s < 3; s++) {
      const { solid } = this.chunk(x + s * 7);
      for (let row = 0; row < 7; row++) {
        for (let i = 0; i < 6; i++) solid.box(5.6, 0.24, 0.36, tones[(i * 3 + row * 5 + s) % 4]!, { at: [x + s * 7 + ((row * 7 + i) % 3) * 0.12, 0.45 + row * 0.33, -10.4 - i * 0.42] });
        for (const px of [-1.9, 1.9]) solid.box(0.12, 0.09, 2.6, "#8a5a30", { at: [x + s * 7 + px, 0.28 + row * 0.33, -11.4] });
      }
    }
    const { solid } = this.chunk(x + 22);
    for (let i = 0; i < 6; i++) {
      const row = i < 3 ? 0 : i < 5 ? 1 : 2;
      const k = i < 3 ? i : i < 5 ? i - 3 : 0;
      const at: Point = [x + 23, 0.55 + row * 0.78, -10 - k * 0.9 - row * 0.45];
      const end: Point = [0, Math.PI / 2, 0];
      solid.add(new CylinderGeometry(0.45, 0.45, 5.5, 18), "#8a5c3c", { at, turn: [0, 0, Math.PI / 2] });
      solid.add(new CircleGeometry(0.43, 18), "#edc68f", { at: [at[0] + 2.76, at[1], at[2]], turn: end });
      solid.add(new CircleGeometry(0.22, 14), "#d39d5f", { at: [at[0] + 2.77, at[1], at[2]], turn: end });
    }
  }

  /** A house being roofed and a tower crane, for the construction company. */
  buildingSite(x: number) {
    const { solid } = this.chunk(x);
    const z = -13;
    solid.box(9, 3.4, 5, "#f3e2c8", { at: [x, 1.7, z] }, 0.75);
    for (const wx of [-2.8, 0.2, 3]) {
      solid.box(1.5, 1.4, 0.08, "#ffffff", { at: [x + wx, 1.95, z + 2.5] });
      solid.box(1.3, 1.2, 0.1, "#28425f", { at: [x + wx, 1.95, z + 2.52] });
      solid.box(0.06, 1.2, 0.12, "#ffffff", { at: [x + wx, 1.95, z + 2.54] });
    }
    // Roof sheets go on from the left. The right end still shows its rafters.
    for (let i = 0; i < 18; i++) {
      const px = x - 4.9 + i * 0.58;
      if (i < 12) solid.box(0.54, 0.09, 4, i % 2 ? "#d8402c" : "#c93624", { at: [px, 4.35, z + 1.55], turn: [0.5, 0, 0] });
      else if (i % 2) solid.box(0.12, 0.16, 4, "#d39550", { at: [px, 4.3, z + 1.55], turn: [0.5, 0, 0] });
    }
    for (let i = 0; i < 3; i++) solid.box(10.4, 0.1, 0.12, "#b97b45", { at: [x, 3.55 + i * 0.72, z + 3.05 - i * 1.3] });
    solid.box(10.4, 0.14, 0.24, "#a52c1d", { at: [x, 5.32, z - 0.2] });
    for (const s of [-0.2, 0.2]) solid.rod([x + 5 + s, 0.1, z + 4.2], [x + 4.6 + s, 4.2, z + 2.9], 0.04, "#ffc400");
    for (let i = 0; i < 9; i++) solid.rod([x + 4.78 - i * 0.04, 0.55 + i * 0.42, z + 4.06 - i * 0.13], [x + 5.18 - i * 0.04, 0.55 + i * 0.42, z + 4.06 - i * 0.13], 0.025, "#ffc400");
    this.crane(x + 15, -30);
  }

  private crane(c: number, z: number) {
    const { solid } = this.chunk(c);
    const yellow = "#ffb400";
    for (const a of [-0.6, 0.6]) for (const b of [-0.6, 0.6]) solid.rod([c + a, 0, z + b], [c + a, 24, z + b], 0.1, yellow);
    for (let h = 0; h < 24; h += 1.5) {
      solid.rod([c - 0.6, h, z + 0.6], [c + 0.6, h + 1.5, z + 0.6], 0.05, yellow);
      solid.rod([c - 0.6, h + 1.5, z + 0.6], [c + 0.6, h + 1.5, z + 0.6], 0.05, yellow);
    }
    solid.box(1.7, 1.6, 1.7, "#f7f5ff", { at: [c + 0.6, 24.6, z + 0.6] });
    solid.rod([c - 7, 25.8, z], [c + 20, 25.8, z], 0.1, yellow);
    solid.rod([c - 7, 26.7, z], [c + 20, 26.34, z], 0.1, yellow);
    for (let i = 0; i < 27; i++) solid.rod([c - 7 + i, 25.8, z], [c - 6.5 + i, 26.5, z], 0.045, yellow);
    solid.rod([c, 25.4, z], [c, 29.5, z], 0.14, yellow);
    solid.rod([c, 29.4, z], [c + 16, 26.6, z], 0.04, "#4a4560");
    solid.rod([c, 29.4, z], [c - 6.5, 26.6, z], 0.04, "#4a4560");
    solid.box(2, 1.8, 1, "#8a8399", { at: [c - 6, 25, z] });
    solid.rod([c + 12, 25.8, z], [c + 12, 14, z], 0.035, "#4a4560");
    solid.box(3.2, 0.5, 1.2, "#d39550", { at: [c + 12, 13.7, z] });
  }

  private herd: { body: Mesh; neck: Mesh } | null = null;

  /** Working out a giraffe's coat is slow, so the whole herd shares one. */
  private coats() {
    if (this.herd) return this.herd;
    const roll = dice(51);
    const cells = Array.from({ length: 90 }, (): Point => [roll() * 3.4 - 1.7, roll() * 5.6, roll() * 1.2 - 0.6]);
    const coat = (dx: number, dy: number) => (px: number, py: number, pz: number) => {
      let a = 9;
      let b = 9;
      for (const [cx, cy, cz] of cells) {
        const d = Math.hypot(px + dx - cx, py + dy - cy, pz - cz);
        if (d < a) [a, b] = [d, a];
        else if (d < b) b = d;
      }
      return b - a < 0.07 ? "#f6dfae" : "#b96f33";
    };
    const body = new Kit();
    body.add(new CapsuleGeometry(0.5, 1.15, 10, 24), coat(0, 2.6), { at: [0, 2.65, 0], turn: [0, 0, Math.PI / 2 + 0.2] });
    for (const [lx, lz] of [[-0.75, 0.22], [-0.6, -0.22], [0.72, 0.22], [0.86, -0.22]] as const) {
      body.rod([lx, 0, lz], [lx * 0.95, 2.45, lz], 0.07, "#f0cf95", 0.15);
      body.rod([lx, 0, lz], [lx, 0.16, lz], 0.09, "#3b2a26");
    }
    body.rod([-1.05, 2.6, 0], [-1.28, 1.5, 0], 0.035, "#b96f33");
    body.add(new SphereGeometry(0.09, 8, 6), "#2c1f22", { at: [-1.3, 1.42, 0] });
    const neck = new Kit();
    neck.add(new CylinderGeometry(0.16, 0.34, 2.5, 14, 18), coat(0.4, 3.9), { at: [0.45, 1.1, 0], turn: [0, 0, -0.36] });
    neck.add(new CapsuleGeometry(0.17, 0.42, 8, 14), "#e0b271", { at: [1.1, 2.34, 0], turn: [0, 0, 1.15] });
    neck.add(new SphereGeometry(0.14, 10, 8), "#f3dcb4", { at: [1.4, 2.2, 0] });
    for (const s of [-0.09, 0.09]) {
      neck.rod([0.94, 2.46, s], [0.9, 2.78, s], 0.03, "#b96f33");
      neck.add(new SphereGeometry(0.045, 6, 6), "#2c1f22", { at: [0.9, 2.8, s] });
      neck.add(new ConeGeometry(0.07, 0.3, 6), "#d79f5c", { at: [0.8, 2.46, s * 2.6], turn: [s * 12, 0, 0.9] });
    }
    neck.rod([0.1, 0.2, 0], [0.78, 2.3, 0], 0.05, "#7a4320");
    return (this.herd = { body: body.build(this.solid), neck: neck.build(this.solid) });
  }

  giraffe(x: number, z: number, size: number, pace: number, phase: number) {
    const { body, neck } = this.coats();
    const turning = new Group();
    turning.position.set(0.62, 2.85, 0);
    turning.add(neck.clone());
    const whole = new Group();
    whole.add(body.clone(), turning);
    whole.position.set(x, 0.1, z);
    whole.scale.setScalar(size);
    this.group.add(whole);
    this.walkers.push({ mesh: whole, neck: turning, x, pace, phase });
  }

  /** A raised road in the distance, with cars on it. */
  expressway(from: number, to: number) {
    const z = -34;
    const y = 6.1;
    for (let x = from; x < to; x += 20) {
      const { solid } = this.chunk(x);
      solid.box(20.05, 0.7, 8, "#cfc8d6", { at: [x + 10, y - 0.35, z] });
      solid.box(20.05, 0.62, 0.22, "#efeaf4", { at: [x + 10, y + 0.3, z + 4] });
      solid.box(20.05, 0.1, 0.26, "#f4442e", { at: [x + 10, y + 0.36, z + 4.02] });
      solid.box(1.5, y, 1.6, "#bdb5c6", { at: [x + 10, y / 2, z] }, 0.75);
      solid.box(2, 0.9, 6.4, "#bdb5c6", { at: [x + 10, y - 1.05, z] });
      solid.rod([x + 10, y, z], [x + 10, y + 4.6, z], 0.07, "#8c86a0");
      solid.rod([x + 10, y + 4.5, z], [x + 11.4, y + 4.9, z], 0.05, "#8c86a0");
    }
    const body = new Kit();
    this.car(body, [0, 0, 0], "#ffffff");
    const count = 16;
    const mesh = new InstancedMesh(body.build(this.shiny).geometry, this.shiny, count);
    const glow = new MeshBasicMaterial({ map: this.pools.map, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, fog: false });
    const lights = new InstancedMesh(new PlaneGeometry(2.2, 1.3), glow, count * 2);
    mesh.frustumCulled = lights.frustumCulled = false;
    const roll = dice(64);
    const tones = ["#f4442e", "#f7f5ff", "#1557c0", "#ffc400", "#8d89a3", "#19c2b8", "#f7f5ff", "#2c2840"];
    const list = Array.from({ length: count }, (_, i) => {
      const way = i % 2 ? 1 : -1;
      mesh.setColorAt(i, new Color(tones[i % tones.length]));
      lights.setColorAt(i * 2, new Color("#fff0c4"));
      lights.setColorAt(i * 2 + 1, new Color("#ff3222"));
      return { offset: roll() * 400, speed: way * (11 + roll() * 7), lane: way > 0 ? -1.9 : 1.9 };
    });
    this.group.add(mesh, lights);
    this.cars = { mesh, lights, list, from: from + 4, to: to - 4 };
  }

  /** Joins everything placed so far into a few meshes. */
  *finish() {
    for (const { solid, shiny, leaves, grass, lit, bulbs } of this.chunks.values()) {
      if (!solid.empty) this.group.add(solid.build(this.solid));
      if (!shiny.empty) this.group.add(shiny.build(this.shiny));
      if (!lit.empty) this.group.add(lit.build(this.lit, { cast: false }));
      if (!bulbs.empty) this.group.add(bulbs.build(this.bulbs, { cast: false, receive: false }));
      if (!leaves.empty) this.group.add(leaves.build(this.petals));
      if (!grass.empty) this.group.add(grass.build(this.grass, false));
      yield;
    }
    this.chunks.clear();
  }

  step(time: number, centre: number, night: number) {
    this.bulbs.emissiveIntensity = night * 2.6;
    this.lit.emissiveIntensity = night * 0.9;
    this.pools.opacity = night * 0.62;
    this.cones.opacity = night * 0.16;
    this.pools.visible = this.cones.visible = night > 0.02;
    this.blankets.color.setScalar(mix(1, 0.3, night));
    for (const { mesh, neck, x, pace, phase } of this.walkers) {
      neck.rotation.z = Math.sin(time * 0.35 + phase) * 0.09 - 0.04;
      mesh.position.x = x + Math.sin(time * 0.08 + phase) * pace;
    }
    if (this.cars) this.traffic(this.cars, time, centre, night);
  }

  private at = new Matrix4();

  private traffic({ mesh, lights, list, from, to }: NonNullable<Street["cars"]>, time: number, centre: number, night: number) {
    const { at } = this;
    const span = 150;
    list.forEach(({ offset, speed, lane }, i) => {
      const x = centre + ((((offset + speed * time - centre) % span) + span) % span) - span / 2;
      const way = Math.sign(speed);
      const hidden = x < from || x > to;
      if (hidden) at.makeScale(0, 0, 0);
      else at.makeRotationY(way > 0 ? 0 : Math.PI).setPosition(x, 6.1, -34 + lane);
      mesh.setMatrixAt(i, at);
      for (const end of [0, 1]) {
        if (!hidden) at.makeTranslation(x + (end ? -2.2 : 2.2) * way, 6.78, -33 + lane);
        lights.setMatrixAt(i * 2 + end, at);
      }
    });
    mesh.instanceMatrix.needsUpdate = true;
    lights.instanceMatrix.needsUpdate = true;
    lights.material.opacity = night * 0.9;
    lights.visible = night > 0.02;
  }
}

/** One 12 metre square of road, seen from above. The kerb is at the top. */
function tarmac(pen: CanvasRenderingContext2D, w: number, h: number) {
  const m = w / 12;
  pen.fillStyle = "#56525f";
  pen.fillRect(0, 0, w, h);
  const roll = dice(2);
  for (let i = 0; i < 15000; i++) {
    const v = roll();
    pen.fillStyle = v < 0.5 ? `rgb(28 26 38 / ${0.1 + v * 0.35})` : `rgb(225 220 235 / ${(v - 0.5) * 0.28})`;
    const s = 1 + roll() * 2.2;
    pen.fillRect(roll() * w, roll() * h, s, s);
  }
  // Where the wheels run
  for (const z of [1.25, 3.5, 7, 9.2]) {
    const g = pen.createLinearGradient(0, (z - 0.55) * m, 0, (z + 0.55) * m);
    g.addColorStop(0, "rgb(20 18 30 / 0)");
    g.addColorStop(0.5, "rgb(20 18 30 / .26)");
    g.addColorStop(1, "rgb(20 18 30 / 0)");
    pen.fillStyle = g;
    pen.fillRect(0, (z - 0.55) * m, w, 1.1 * m);
  }
  // Lines: yellow by the kerb, white dashes between the lanes
  pen.fillStyle = "#f2b632";
  pen.fillRect(0, 0.42 * m, w, 0.13 * m);
  pen.fillStyle = "#f4f1fb";
  pen.fillRect(1.5 * m, 5.15 * m, 5 * m, 0.16 * m);
}

/** The small interlocking bricks of a Nairobi pavement. */
function paving(pen: CanvasRenderingContext2D, w: number, h: number) {
  const roll = dice(6);
  pen.fillStyle = "#8d7b78";
  pen.fillRect(0, 0, w, h);
  const tones = ["#c9b4a6", "#bfa99c", "#d3c0b1", "#c58f76", "#b98570"];
  const bw = w / 8;
  const bh = h / 16;
  for (let j = 0; j < 16; j++)
    for (let i = -1; i < 8; i++) {
      pen.fillStyle = tones[j % 8 < 2 ? 3 + Math.floor(roll() * 2) : Math.floor(roll() * 3)]!;
      pen.beginPath();
      pen.roundRect(i * bw + (j % 2) * (bw / 2) + 2, j * bh + 2, bw - 4, bh - 4, 4);
      pen.fill();
    }
}
