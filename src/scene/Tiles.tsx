import type { ReactNode } from "react";

/** A strip of scenery that repeats, so it can slide past forever. */
export function Tiles({ speed, count = 4, className = "", sky, children }: { speed: number; count?: number; className?: string; sky?: string; children: ReactNode }) {
  return (
    <div className={`layer ${className}`} data-sky={sky} data-speed={speed} data-tiled="" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div className="tile" key={i}>
          {children}
        </div>
      ))}
    </div>
  );
}
