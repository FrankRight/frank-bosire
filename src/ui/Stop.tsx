import type { CSSProperties, ReactNode } from "react";
import type { Project } from "../content";
import { NewTab } from "./NewTab";

export function Stop({ index, here, label, children }: { index: number; here: boolean; label: string; children: ReactNode }) {
  return (
    <section className="stop" data-stop={index} data-here={here} aria-label={label} style={{ "--i": index } as CSSProperties}>
      {children}
    </section>
  );
}

/** A roadside billboard: picture on one side, words on the other. */
export function Billboard({ project, children }: { project: Project; children?: ReactNode }) {
  return (
    <div className="board">
      <div className="board-face">
        <div className="board-media">{project.image ? <img src={project.image.src} alt={project.image.alt} fetchPriority="low" style={{ objectPosition: project.image.keep && "50% 100%" }} /> : children}</div>
        <div className={`board-copy ${project.tone}`}>
          <h2>{project.title}</h2>
          <p>{project.text}</p>
          <p className="made">{project.made}</p>
          <NewTab className="button" href={project.link.href}>
            {project.link.label}
          </NewTab>
        </div>
        <div className="floodlight" data-sky="lights" aria-hidden="true" />
      </div>
      <div className="legs" aria-hidden="true" />
    </div>
  );
}
