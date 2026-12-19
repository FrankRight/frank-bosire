import type { City } from "./city";
import { dice } from "./kit";
import type { Street } from "./street";
import type { View } from "./view";

/**
 * Lays out Nairobi along the road. Stops are numbered as in content.ts:
 * 0 start, 1 agent, 2 AGNT5, 3 JustApply, 4 Riviaquote, 5 Decent Mboya, 6 Carlex, 7 Timber, 8 Diani Gifts, 9 contact.
 * "at" gives a place by stop and by how far across the screen it should stand, so phones and wide screens both get a full view.
 */
export function* layOut(view: View, city: City, street: Street, last: number) {
  const at = (stop: number, part: number, z: number) => view.across(stop, part, z);
  const reach = (z: number, spare = 12): [number, number] => [at(0, 0, z) - spare, at(last, 1, z) + spare];
  const wide = view.w > 895;
  const between = (z: number, from: number, to: number): [number, number] => [at(from, 0.5, z), at(to, 0.5, z)];

  // The land: city grass, then red earth, then savannah, then the city again
  const [g0, g1] = reach(-430, 40);
  const s = (stop: number) => stop * view.leg;
  street.ground(g0, g1, [[g0, "#86ab58"], [s(3), "#7ea653"], [s(4.6), "#a98f55"], [s(6), "#b98a52"], [s(6.8), "#c9a758"], [s(8.2), "#c2a559"], [s(8.8), "#7d9a55"], [g1, "#7d9a55"]]);
  const [t0, t1] = reach(-8, 4);
  street.tufts(t0, s(4.4), "#4c7d38", "#a5cf62", 1);
  street.tufts(s(4.4), s(6.2), "#7c7a3a", "#c9bd66", 2, 0.8);
  street.tufts(s(6.2), s(8.4), "#a5853a", "#f0d27c", 3, 1.5);
  street.tufts(s(8.4), t1, "#4c7d38", "#9cc45e", 4);

  yield;
  // Far away
  const [h0, h1] = reach(-400, 60);
  city.hills(h0, h1, "#7fa6a0", "#6d9a78");
  const [c0, c1] = reach(-345, 80);
  city.sky(c0, c1);

  yield;
  // The skyline. Landmarks stand where the screen has room for them.
  const far = -118;
  const k = wide ? 0.86 : 0.8;
  const spots: [number, number][] = [];
  const landmark = (kind: "kicc" | "roundTower" | "timesTower" | "slantTower" | "bladeTower", stop: number, part: number, size = k, z = far) => {
    const x = at(stop, part, z);
    city[kind](x, z, size);
    spots.push([x - 14 * size, x + 12 * size]);
  };
  if (wide) {
    landmark("kicc", 0, 0.735, 0.7);
    landmark("timesTower", 0, 0.835, 0.5);
    landmark("bladeTower", 0, 0.93, 0.54);
    landmark("roundTower", 0, 0.6, 0.8);
  } else {
    landmark("kicc", 0, 0.8, 0.74);
    landmark("timesTower", 0, 0.46, 0.6);
    landmark("roundTower", 0, 0.14, 0.8);
  }
  landmark("slantTower", wide ? 2.34 : 2.12, 0.5, 0.9);
  landmark("bladeTower", 2.75, 0.55, 0.9);
  landmark("roundTower", 3.5, 0.45, 0.9);
  landmark("timesTower", 4.5, 0.6, 0.9);
  landmark("slantTower", last - 1.45, 0.4, 0.8);
  landmark("bladeTower", last, wide ? 0.06 : 0.12, 0.85);
  landmark("kicc", last, wide ? 0.47 : 0.62, 0.95);
  landmark("timesTower", last, wide ? 0.985 : 0.95, 0.9);

  yield;
  const towers = ["#9db9da", "#ead9c4", "#b6cbe2", "#dcc4b0", "#8fabd0", "#efe4d6", "#bdb0d6", "#cfdbe6"];
  const [f0, f1] = reach(-165);
  city.row(f0, f1, -165, [16, 50], { seed: 11, gap: 6, width: [11, 19], colours: towers, crowd: 0.86 });
  yield;
  const [m0, m1] = reach(-100);
  city.row(m0, m1, -100, [13, 34], { seed: 23, gap: 5, width: [10, 17], colours: towers, keep: [...spots, between(-100, 6.2, 8.1)], crowd: 0.8 });
  yield;
  const [n0, n1] = reach(-72);
  city.row(n0, n1, -74, [8, 19], { seed: 37, gap: 3, keep: [between(-74, 6.1, 8.2)], crowd: 0.86 });
  yield;
  const [l0, l1] = reach(-52);
  city.row(l0, l1, -55, [4.2, 9], { seed: 41, gap: 2, keep: [between(-55, 5.7, 8.35), [at(0, wide ? 0.02 : 2, -55), at(0, wide ? 0.66 : 2, -55)]], crowd: 0.9 });
  // Low roofs in front of the name
  if (wide) city.row(at(0, 0, -40), at(0, 0.68, -40), -41, [3.4, 5.6], { seed: 5, gap: 1.2, width: [7, 12] });

  yield;
  street.expressway(at(0, wide ? 1.25 : 1.5, -34), at(5, wide ? 0.4 : 0.6, -34));

  yield;
  // Lamps along the whole road, every other one with a stork
  const lamps = Math.max(17, view.leg * 0.42);
  const [p0, p1] = reach(-6.4, 4);
  const first = at(0, wide ? 0.683 : 0.8, -6.4);
  let n = 0;
  // On a short phone the stork would stand on the introduction
  const perched = wide || view.h > 900;
  const posts: number[] = [];
  for (let x = first - Math.floor((first - p0) / lamps) * lamps; x < p1; x += lamps) {
    street.lamp(x, Math.abs(x - first) < 1 ? perched : n++ % 4 === 2);
    posts.push(x);
  }
  /** The same place across the screen, moved aside when a lamp post would stand right in front of it. */
  const clear = (stop: number, part: number) => {
    const spot = part * view.w;
    const room = 3.3 * view.scale(-9.6);
    const seen = posts.map((x) => view.vanishX + (x - s(stop)) * view.scale(-6.4));
    const post = seen.sort((a, b) => Math.abs(a - spot) - Math.abs(b - spot))[0]!;
    return view.x(Math.abs(post - spot) < room ? post + (spot < post - room / 3 ? -room : room) : spot, -9.6, stop);
  };

  yield;
  // The first view
  if (wide) {
    street.jacaranda(at(0, 0.075, -11), -11, 0.62);
    street.jacaranda(at(0, 0.47, -13), -13, 0.82);
    street.kiosk(at(0, 0.735, -9.6), 0);
    street.jacaranda(at(0, 0.93, -12.5), -12.5, 1.32);
    street.bench(at(0, 0.56, -6.3));
    for (const part of [0.42, 0.61, 0.83, 0.97]) street.planter(at(0, part, -6.6));
  } else {
    street.jacaranda(at(0, 0.18, -13), -13, 0.85);
    street.kiosk(at(0, 0.62, -9.6), 0);
    street.jacaranda(at(0, 1.02, -12), -12, 1.05);
    street.planter(at(0, 0.36, -6.6));
  }

  yield;
  // Between the stops, in order of the route
  const roll = dice(7);
  const planted: number[] = [];
  const free = (x: number, room: number) => planted.every((p) => Math.abs(p - x) > room) && planted.push(x);
  const line = (from: number, to: number, step: number, plant: (x: number, z: number, size: number) => void) => {
    for (let x = s(from); x < s(to); x += step * (0.7 + roll() * 0.6)) if (free(x, 5)) plant(x, -11 - roll() * 4.5, 0.78 + roll() * 0.42);
  };
  // Trees start where the first view ends
  const begin = Math.max(0.75, (at(0, 1, -12) + 8) / view.leg);
  const kiosks: [number, 0 | 1 | 2][] = [[1.42, 2], [2.5, 1], [3.46, 0], [4.52, 2]];
  for (const [stop, kind] of kiosks) {
    const x = at(stop, 0.5, -9.6);
    if (free(x, 6)) street.kiosk(x, kind);
  }
  const yards = Math.min(1, view.leg / 38);
  for (const [stop, spread] of [[5, 22], [6, 14], [7, 14]] as const) planted.push(...[-1, -0.5, 0, 0.5, 1].map((d) => at(stop + 0.5, 0.5, -11) + d * spread * yards));
  yield;
  line(begin, 4.5, 9, (x, z, size) => street.jacaranda(x, z, size));
  yield;
  line(begin + 0.2, 4.7, 13, (x, z, size) => street.tree(x, z - 2, size * 1.25));
  // Smaller gardens further back, so there is always something behind something
  const back = dice(19);
  for (const [from, to] of [[-0.6, 5.2], [8.3, last + 0.7]] as const)
    for (let x = s(from); x < s(to); x += 4.5 + back() * 8) {
      const z = -21 - back() * 22;
      if (back() < 0.7) street.tree(x, z, 0.8 + back() * 0.45, "#37704a", "#93c468", 120);
      else street.bougainvillea(x, z, 1.5);
    }
  yield;
  line(4.6, 6, 15, (x, z, size) => street.tree(x, z - 1, size * 1.2, "#49703a", "#b1c662"));

  yield;
  street.buildingSite(at(5.5, 0.35, -13));
  street.carYard(at(6.5, 0.5, -10.5) - 10);
  yield;
  street.timberYard(at(7.5, 0.5, -10.5) - 9);

  // The national park, which really does begin where the city ends
  const park = (stop: number, part: number, z: number) => at(stop, part, z);
  for (const [stop, part, z, size] of [[6.15, 0.1, -24, 1.25], [6.6, 0.9, -40, 1.6], [7, 0.16, -30, 1.4], [7.1, 0.95, -22, 1.15], [7.6, 0.55, -46, 1.7], [8, 0.1, -27, 1.3], [8.1, 0.94, -38, 1.5]] as const) {
    street.acacia(park(stop, part, z), z, size);
    yield;
  }
  for (const [stop, part, z, size, phase] of [[6.5, 0.78, -27, 1.25, 0], [6.55, 0.98, -33, 1.1, 2], [7.5, 0.2, -25, 1.3, 1], [7.52, 0.32, -31, 0.85, 4], [7.97, 0.62, -30, 1.15, 3]] as const) street.giraffe(park(stop, part, z), z, size, 1.2, phase);

  yield;
  // Palms for the shop from the coast, and flowers by the last stop
  for (const [stop, part] of [[7.86, 0.5], [8.02, 0.02], [8.06, 0.97], [8.3, 0.4], [8.42, 0.9]] as const) street.palm(at(stop, part, -10.5), -10.5 - (part * 10) % 3, 0.95 + (part % 0.3));
  const end = last;
  if (wide) {
    street.jacaranda(at(end, 0.02, -13), -13, 0.95);
    street.kiosk(clear(end, 0.5), 2);
    street.jacaranda(at(end, 0.67, -13.5), -13.5, 0.8);
    street.jacaranda(at(end, 0.985, -12), -12, 1.15);
  } else {
    street.jacaranda(at(end, 0.05, -13), -13, 0.8);
    street.kiosk(clear(end, 0.75), 2);
    street.jacaranda(at(end, 1.2, -12), -12, 1);
  }
  for (let x = at(1, -0.2, -6.6); x < at(6, 0, -6.6); x += 13 + roll() * 9) street.planter(x);
  for (let x = at(1, -0.2, -14); x < at(5, 0, -14); x += 7 + roll() * 12) street.bougainvillea(x, -15 - roll() * 2, 1.1 + roll() * 0.5);
  for (const stop of [1.5, 3.5, 5.5]) street.bench(at(stop, 0.3, -6.3));

  yield;
  yield* street.finish();
  yield* city.finish();
}
