import { CylinderGeometry, Group, Mesh, MeshLambertMaterial, SphereGeometry } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Kit } from "./kit";
import { BOARDS, type Box, type View } from "./view";

const STEEL = "#2a2148";
const EDGE = "#3a2f61";

/** What holds up the page's billboards and signs, and the building around the lit windows. */
export class Boards {
  readonly group = new Group();
  private steel = new MeshLambertMaterial({ vertexColors: true });
  private bulbs = new MeshLambertMaterial({ color: "#fff4d6", emissive: "#ffe2a0", emissiveIntensity: 0 });
  private panes = new MeshLambertMaterial({ color: "#5a8db0", emissive: "#ffc56a", emissiveIntensity: 0 });

  build(view: View, root: HTMLElement) {
    this.group.clear();
    root.querySelectorAll<HTMLElement>(".stop").forEach((stop, i) => {
      const from = stop.getBoundingClientRect();
      const find = (name: string): Box | null => {
        const part = stop.querySelector(name);
        if (!part) return null;
        const r = part.getBoundingClientRect();
        return { left: r.left - from.left, top: r.top - from.top, width: r.width, height: r.height };
      };
      const board = find(".board-face");
      if (board) this.billboard(view, i, board);
      const wall = find(".block-wall");
      const sign = find(".sign-face");
      if (wall) this.block(view, i, wall);
      if (sign && wall) this.signpost(view, i, sign, sign.left + sign.width > wall.left && sign.left < wall.left + wall.width ? view.y(wall.top, BOARDS) : 0);
    });
  }

  private place(view: View, stop: number, box: Box) {
    const x0 = view.x(box.left, BOARDS, stop);
    const x1 = view.x(box.left + box.width, BOARDS, stop);
    const y1 = view.y(box.top, BOARDS);
    const y0 = view.y(box.top + box.height, BOARDS);
    return { x0, x1, y0, y1, x: (x0 + x1) / 2, w: x1 - x0, h: y1 - y0 };
  }

  private add(kit: Kit) {
    if (!kit.empty) this.group.add(kit.build(this.steel));
  }

  private billboard(view: View, stop: number, box: Box) {
    const { x0, x1, y0, y1, x, w, h } = this.place(view, stop, box);
    const kit = new Kit();
    const back = BOARDS - 0.5;
    kit.add(new RoundedBoxGeometry(w + 0.1, h + 0.1, 0.8, 2, 0.06), EDGE, { at: [x, (y0 + y1) / 2, BOARDS - 0.42] });
    // Ribs on the back show through the gap above the road
    const posts = w > 18 ? [0.14, 0.38, 0.62, 0.86] : [0.16, 0.5, 0.84];
    posts.forEach((t, k) => {
      const px = x0 + w * t;
      kit.rod([px, 0.1, back], [px, y0, back], 0.2, STEEL, 0.17, 12);
      kit.add(new CylinderGeometry(0.42, 0.5, 0.5, 14), "#b9b1c6", { at: [px, 0.35, back] });
      kit.add(new CylinderGeometry(0.27, 0.27, 0.12, 12), "#8a66df", { at: [px, y0 - 0.12, back] });
      const next = posts[k + 1];
      if (next === undefined) return;
      const nx = x0 + w * next;
      const top = y0 - 0.5;
      const low = Math.max(1.6, y0 * 0.42);
      kit.rod([px, top, back], [nx, top, back], 0.075, STEEL);
      kit.rod([px, low, back], [nx, low, back], 0.075, STEEL);
      kit.rod([px, low, back], [(px + nx) / 2, top, back], 0.06, "#3d3266");
      kit.rod([nx, low, back], [(px + nx) / 2, top, back], 0.06, "#3d3266");
    });
    // A walkway under the board, with a rail
    kit.box(w * 0.96, 0.07, 0.85, "#5a4f80", { at: [x, y0 - 0.24, BOARDS + 0.3] });
    for (let px = x0 + w * 0.02; px <= x1 - w * 0.015; px += w * 0.12) kit.rod([px, y0 - 0.95, BOARDS - 0.1], [px, y0 - 0.24, BOARDS + 0.66], 0.035, STEEL);
    // Lamps that reach over the top
    const bulbs = new Kit();
    const count = w > 18 ? 5 : 3;
    for (let i = 0; i < count; i++) {
      const px = x0 + (w * (i + 0.5)) / count;
      kit.rod([px, y1 - 0.1, BOARDS - 0.2], [px, y1 + 0.16, BOARDS + 0.1], 0.035, STEEL);
      kit.add(new RoundedBoxGeometry(0.72, 0.12, 0.26, 2, 0.05), "#4b3f78", { at: [px, y1 + 0.19, BOARDS + 0.18], turn: [0.5, 0, 0] });
      bulbs.box(0.6, 0.05, 0.18, "#fff", { at: [px, y1 + 0.12, BOARDS + 0.17], turn: [0.5, 0, 0] });
    }
    this.group.add(bulbs.build(this.bulbs, { cast: false, receive: false }));
    this.add(kit);
  }

  private signpost(view: View, stop: number, box: Box, ground: number) {
    const { x0, y0, y1, x, w, h } = this.place(view, stop, box);
    const kit = new Kit();
    const back = BOARDS - 0.4;
    kit.add(new RoundedBoxGeometry(w + 0.08, h + 0.08, 0.6, 2, 0.06), "#2b2348", { at: [x, (y0 + y1) / 2, BOARDS - 0.32] });
    for (const t of [0.18, 0.82]) {
      const px = x0 + w * t;
      kit.rod([px, ground, back], [px, y0, back], 0.15, STEEL, 0.13, 12);
      if (!ground) kit.add(new CylinderGeometry(0.34, 0.42, 0.45, 14), "#b9b1c6", { at: [px, 0.3, back] });
    }
    if (!ground) {
      kit.rod([x0 + w * 0.18, y0 * 0.5, back], [x0 + w * 0.82, y0 * 0.5, back], 0.07, STEEL);
      kit.rod([x0 + w * 0.18, y0 * 0.5, back], [x, y0 - 0.2, back], 0.06, "#3d3266");
      kit.rod([x0 + w * 0.82, y0 * 0.5, back], [x, y0 - 0.2, back], 0.06, "#3d3266");
    }
    this.add(kit);
  }

  /** The building whose windows are pull requests. The page draws the windows, and this is the rest of it. */
  private block(view: View, stop: number, box: Box) {
    const { x0, x1, y0, y1, x, w, h } = this.place(view, stop, box);
    const kit = new Kit();
    const deep = 9;
    const middle = BOARDS - deep / 2 - 0.03;
    const violet = "#5a35b0";
    kit.box(w, h, deep, violet, { at: [x, (y0 + y1) / 2, middle] });
    kit.box(w + 0.7, 0.5, deep + 0.6, "#8a5ce6", { at: [x, y1 + 0.1, middle - 0.1] });
    // Street level: columns, shop windows, a door and an awning
    kit.box(w - 0.6, y0, deep - 1, "#2b1866", { at: [x, y0 / 2, middle - 0.5] });
    kit.box(w + 0.5, 0.34, deep + 0.3, "#8a5ce6", { at: [x, y0 - 0.1, middle - 0.16] });
    const columns = Math.max(4, Math.round(w / 2.6));
    for (let i = 0; i <= columns; i++) kit.box(0.42, y0, 0.5, "#6c44c4", { at: [x0 + 0.21 + ((w - 0.42) * i) / columns, y0 / 2, BOARDS - 0.3] }, 0.7);
    const glass = new Kit();
    for (let i = 0; i < columns; i++) {
      const px = x0 + 0.21 + ((w - 0.42) * (i + 0.5)) / columns;
      const bay = w / columns - 0.6;
      if (i === columns - 1) {
        kit.box(bay, y0 - 0.5, 0.12, "#f4442e", { at: [px, (y0 - 0.5) / 2 + 0.1, BOARDS - 0.95] });
        kit.add(new SphereGeometry(0.06, 8, 8), "#ffd45e", { at: [px + bay * 0.36, 1.15, BOARDS - 0.85] });
      } else glass.box(bay, y0 - 0.9, 0.1, "#ffffff", { at: [px, (y0 - 0.9) / 2 + 0.45, BOARDS - 0.95] });
    }
    this.panes.vertexColors = true;
    this.group.add(glass.build(this.panes, { cast: false }));
    // On the roof: water tanks, a lift room and a dish
    const tank = (tx: number, r: number) => {
      kit.box(r * 2, 0.5, r * 2, "#8a7fb0", { at: [tx, y1 + 0.5, BOARDS - 2] });
      kit.add(new CylinderGeometry(r, r, r * 1.8, 20), "#231d3c", { at: [tx, y1 + 0.75 + r * 0.9, BOARDS - 2] });
      for (let k = 0; k < 3; k++) kit.add(new CylinderGeometry(r * 1.03, r * 1.03, 0.07, 20), "#3b3360", { at: [tx, y1 + 1.05 + k * r * 0.6, BOARDS - 2] });
      kit.add(new CylinderGeometry(r * 0.4, r, r * 0.35, 20), "#2d2650", { at: [tx, y1 + 0.75 + r * 1.95, BOARDS - 2] });
    };
    const r = Math.min(0.85, w * 0.06);
    tank(x1 - w * 0.14, r);
    tank(x1 - w * 0.14 - r * 2.5, r);
    if (view.w > 895) {
      kit.box(w * 0.2, 1.9, 2.6, "#6c44c4", { at: [x0 + w * 0.2, y1 + 1.2, BOARDS - 3] });
      kit.rod([x0 + w * 0.42, y1, BOARDS - 2], [x0 + w * 0.42, y1 + 2.6, BOARDS - 2], 0.06, "#d9d6e8");
      kit.add(new SphereGeometry(0.62, 18, 10, 0, 7, 0, 0.95), "#f1eefb", { at: [x0 + w * 0.42, y1 + 2.2, BOARDS - 2.1], turn: [1.1, 0, -0.5] });
    }
    this.add(kit);
  }

  step(night: number) {
    this.bulbs.emissiveIntensity = 0.2 + night * 2.6;
    this.panes.emissiveIntensity = 0.1 + night * 0.9;
  }

  dispose() {
    this.group.traverse((o) => o instanceof Mesh && o.geometry.dispose());
  }
}
