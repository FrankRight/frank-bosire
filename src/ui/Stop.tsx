import type { CSSProperties, ReactNode } from "react";

export function Stop({ index, here, label, children }: { index: number; here: boolean; label: string; children: ReactNode }) {
  return (
    <section className="stop" data-stop={index} data-here={here} aria-label={label} style={{ "--i": index } as CSSProperties}>
      {children}
    </section>
  );
}

type Project = { title: string; text: string; made: string; link?: { label: string; href: string }; image?: { src: string; alt: string; zoom?: string } };

/** A roadside billboard: picture on one side, words on the other. */
export function Billboard({ project, tone, children }: { project: Project; tone: string; children?: ReactNode }) {
  return (
    <div className="board">
      <div className="board-face">
        <div className="board-media">{project.image ? <img src={project.image.src} alt={project.image.alt} style={{ "--zoom": project.image.zoom } as CSSProperties} /> : children}</div>
        <div className={`board-copy ${tone}`}>
          <h2>{project.title}</h2>
          <p>{project.text}</p>
          <p className="made">Made with {project.made}</p>
          {project.link && (
            <a className="button" href={project.link.href}>
              {project.link.label}
            </a>
          )}
        </div>
        <div className="floodlight" data-sky="lights" aria-hidden="true" />
      </div>
      <div className="legs" aria-hidden="true" />
    </div>
  );
}
