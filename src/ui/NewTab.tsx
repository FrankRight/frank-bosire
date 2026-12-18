import type { ReactNode } from "react";

/** A link to another website. It opens in a new tab, so the ride stays where it was. */
export function NewTab({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  return (
    <a href={href} className={className} target="_blank" rel="noopener">
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
