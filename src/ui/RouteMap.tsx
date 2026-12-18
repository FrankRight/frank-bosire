import type { CSSProperties } from "react";
import { stops } from "../content";

/** The route: where the bus is, and a way to jump to any stop. */
export function RouteMap({ stop, goTo }: { stop: number; goTo: (stop: number) => void }) {
  return (
    <nav className="route" aria-label="Stops" style={{ "--stops": stops.length } as CSSProperties}>
      <ol>
        {stops.map(({ name }, i) => (
          <li key={name}>
            <button type="button" aria-current={i === stop ? "step" : undefined} data-passed={i <= stop} onClick={() => goTo(i)}>
              <i aria-hidden="true" />
              <span>{name}</span>
            </button>
          </li>
        ))}
      </ol>
      <div className="route-line" aria-hidden="true">
        <span data-part="marker">
          <i />
        </span>
      </div>
    </nav>
  );
}
