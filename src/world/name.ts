import { ExtrudeGeometry, Group, Mesh, MeshLambertMaterial, MeshStandardMaterial, ShapePath } from "three";
import letters from "./letters.json";
import { clamp, ease, Kit } from "./kit";
import { polish, type Shine } from "./shine";
import type { View } from "./view";

/** The depth of the name: in front of the towers, behind the low buildings. */
const DEPTH = -48;
/** From the top of a line of text to the feet of its letters, for the site's font and line height. */
const BASELINE = 0.754;
const SPACING = -0.035;

type Letter = { mesh: Mesh; y: number; order: number };

const outlines = new Map<string, ReturnType<ShapePath["toShapes"]>>();
function shapes(character: string) {
  let found = outlines.get(character);
  if (!found) {
    const path = new ShapePath();
    for (const outline of letters.name[character as keyof typeof letters.name].outline) {
      for (const [, kind, numbers] of outline.matchAll(/([MLQ])([^MLQ]*)/g)) {
        const [a, b, c, d] = numbers!.trim().split(" ").map(Number) as [number, number, number, number];
        if (kind === "M") path.moveTo(a, b);
        else if (kind === "L") path.lineTo(a, b);
        else path.quadraticCurveTo(a, b, c, d);
      }
    }
    outlines.set(character, (found = path.toShapes()));
  }
  return found;
}

/** Frank Bosire, as giant solid letters standing exactly where the page's heading is. */
export class Name {
  readonly group = new Group();
  private letters: Letter[] = [];
  private drop = 0;
  private face: MeshStandardMaterial;
  private side = new MeshLambertMaterial({ color: "#ff4d2e", emissive: "#ff4d2e", emissiveIntensity: 0.1 });

  constructor(shine: Shine) {
    this.face = polish(new MeshStandardMaterial({ color: "#1c1066", roughness: 0.4 }), shine, 0, 0.16);
  }

  build(view: View, heading: HTMLElement) {
    this.group.clear();
    this.letters = [];
    const size = parseFloat(getComputedStyle(heading).fontSize);
    const scale = view.scale(DEPTH);
    const em = size / scale;
    // Deep enough to look solid, but not so deep that one letter covers the next
    const thick = em * (view.w > 895 ? 0.16 : 0.095);
    this.drop = (view.h * 0.68) / scale;
    const boxes = [...heading.querySelectorAll<HTMLElement>(".letter")];
    // The letters may still be moving in. Look at where they will end up.
    const moving = heading.getAnimations({ subtree: true });
    const times = moving.map((a) => a.currentTime);
    moving.forEach((a) => (a.currentTime = a.effect!.getComputedTiming().endTime!));
    const places = boxes.map((box) => ({ character: box.textContent!, left: heading.offsetLeft + box.offsetLeft, top: heading.offsetTop + box.offsetTop, width: box.offsetWidth }));
    moving.forEach((a, i) => (a.currentTime = times[i]!));

    places.forEach(({ character, left, top, width }, order) => {
      const unit = em / 1000;
      const wide = (width - SPACING * size) / ((letters.name[character as keyof typeof letters.name].width / 1000) * size);
      const geometry = new ExtrudeGeometry(shapes(character), { depth: 1, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 12, bevelOffset: -12, bevelSegments: 2, curveSegments: 8 });
      geometry.translate(0, 0, -1.06);
      geometry.scale(unit * wide, unit, thick);
      const mesh = new Mesh(geometry, [this.face, this.side]);
      const y = view.y(top + BASELINE * size, DEPTH);
      mesh.position.set(view.x(left, DEPTH), y, DEPTH);
      this.letters.push({ mesh, y, order });
      this.group.add(mesh);
    });

    // Where the name is low enough, it stands on a steel frame, like the signs on Nairobi's rooftops.
    const last = places.at(-1)!;
    const foot = view.y(last.top + BASELINE * size, DEPTH);
    if (foot < 14) {
      const kit = new Kit();
      const left = view.x(places[0]!.left, DEPTH);
      const right = view.x(last.left + last.width, DEPTH);
      const back = DEPTH - thick * 1.15;
      const top = view.y(places[0]!.top + size * 0.35, DEPTH);
      const count = 9;
      for (let i = 0; i <= count; i++) {
        const x = left + em * 0.15 + ((right - left - em * 0.3) * i) / count;
        const high = i / count > 0.8 ? foot + em * 0.5 : top;
        kit.rod([x, 0, back], [x, high, back], 0.16, "#e8e4f4");
        if (i < count) {
          const next = x + (right - left - em * 0.3) / count;
          kit.rod([x, 0.4, back], [next, foot, back], 0.09, "#d4cfe6");
          kit.rod([x, foot, back], [next, 0.4, back], 0.09, "#d4cfe6");
        }
      }
      kit.rod([left, foot - 0.25, back + 0.4], [right, foot - 0.25, back + 0.4], 0.2, "#e8e4f4");
      kit.box(right - left, 0.3, thick * 1.1, "#4a4560", { at: [(left + right) / 2, foot - 0.15, DEPTH - thick * 0.6] });
      this.frame = kit.build(new MeshLambertMaterial({ vertexColors: true }), { cast: false, receive: false });
      this.group.add(this.frame);
    } else this.frame = null;
  }

  private frame: Mesh | null = null;

  /** "solid" makes flat letters grow into blocks. "away" goes to 1 as the bus leaves, and the letters go down one after another. */
  step(solid: number, away: number) {
    this.group.visible = away < 1;
    for (const { mesh, y, order } of this.letters) {
      const t = ease(clamp(solid * 2.2 - order * 0.12, 0, 1));
      mesh.scale.z = 0.02 + 0.98 * t;
      const gone = ease(clamp(away * 1.5 - order * 0.05, 0, 1));
      mesh.position.y = y - this.drop * gone * 1.25;
      mesh.rotation.x = gone * 0.5;
    }
    if (this.frame) this.frame.position.y = -this.drop * ease(clamp(away * 1.5 - 0.2, 0, 1)) * 1.25 - (1 - solid) * 30;
  }
}
