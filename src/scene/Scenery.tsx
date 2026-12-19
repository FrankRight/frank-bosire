import type { ReactNode } from "react";
import { Roadside } from "./Roadside";
import { Cloud, Hills, Skyline } from "./Skyline";
import { Tiles } from "./Tiles";

// Three groups of stars that twinkle in turn. Each group is one element, drawn with shadows.
const STARS = [0, 1, 2].map((group) =>
  Array.from({ length: 24 }, (_, i) => i * 3 + group)
    .map((i) => `${((i * 61.8) % 100).toFixed(1)}vw ${((i * i * 7.7 + i * 23.1) % 56).toFixed(1)}svh 0 ${((i * 7) % 4) * 0.2}px #fff`)
    .join(),
);

/** Everything behind the billboards. The name sits between the hills and the city. */
export function Scenery({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="sky" data-sky="sky-top sky-mid sky-low" aria-hidden="true" />
      <div className="stars" data-sky="lights" aria-hidden="true">
        {STARS.map((boxShadow, i) => <i key={i} style={{ boxShadow, animationDelay: `${i * -1.2}s` }} />)}
      </div>
      <div className="sun" data-part="sun" aria-hidden="true" />
      <div className="moon" data-part="moon" aria-hidden="true" />
      <div className="clouds drawn" data-sky="lights" data-speed={0.03} aria-hidden="true">
        <Cloud className="left-[12%] top-[9svh] w-40" />
        <Cloud className="left-[58%] top-[21svh] w-28" />
        <Cloud className="left-[96%] top-[8svh] w-44" />
      </div>
      <Tiles speed={0.06} count={3} className="hills drawn" sky="hill-far hill-near"><Hills /></Tiles>
      {children}
      <Tiles speed={0.2} className="city drawn" sky="city-far city-near lights"><Skyline /></Tiles>
      <div className="earth drawn" data-sky="earth" aria-hidden="true" />
      <Tiles speed={0.62} className="roadside drawn" sky="bloom bloom-light trunk grass lights"><Roadside /></Tiles>
    </>
  );
}

export function Road() {
  return (
    <>
      <div className="road drawn" data-sky="road" aria-hidden="true" />
      <Tiles speed={1} count={5} className="kerb drawn" sky="lights"><div className="kerb-tile" /></Tiles>
      <Tiles speed={1} count={5} className="lane drawn"><div className="lane-tile" /></Tiles>
    </>
  );
}
