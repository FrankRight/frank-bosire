import { useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { allPullRequests } from "../content";
import { pullRequests } from "../prs";
import { NewTab } from "./NewTab";

const COLUMNS = 10;
const STEPS: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: COLUMNS, ArrowUp: -COLUMNS };

/** An apartment block where every window is a merged pull request. */
export function Windows() {
  const [chosen, setChosen] = useState(pullRequests.length - 1);
  const grid = useRef<HTMLDivElement>(null);
  const pr = pullRequests[chosen]!;

  const move = (event: KeyboardEvent) => {
    const step = STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    const next = chosen + step;
    if (next < 0 || next >= pullRequests.length) return;
    setChosen(next);
    (grid.current?.children[next] as HTMLElement).focus({ preventScroll: true });
  };

  return (
    <div className="block-scene">
      <div className="block">
        <div className="tanks" aria-hidden="true">
          <i />
          <i />
        </div>
        <div
          className="block-wall"
          ref={grid}
          role="group"
          aria-label="59 windows, one for each merged pull request. Use the arrow keys to look through them."
          onKeyDown={move}
        >
          {pullRequests.map((item, i) => (
            <button
              key={`${item.repo}${item.number}`}
              type="button"
              className="pane"
              tabIndex={i === chosen ? 0 : -1}
              aria-pressed={i === chosen}
              aria-label={`${item.title}, ${item.repo}`}
              style={{ "--d": `${((i * 37) % 59) * 32}ms` } as CSSProperties}
              onClick={() => setChosen(i)}
              onPointerEnter={(event) => event.pointerType === "mouse" && setChosen(i)}
            />
          ))}
          <span className="door" aria-hidden="true" />
        </div>
      </div>
      <div className="block-sign">
        <div className="sign-face">
          <h2>59 windows, 59 merged pull requests</h2>
          <p>Each one is work I’ve had merged into AGNT5’s open-source SDKs, templates and agent skills.</p>
          <div className="picked" aria-live="polite">
            <NewTab href={`https://github.com/agnt5dev/${pr.repo}/pull/${pr.number}`}>{pr.title}</NewTab>
            <span>{pr.repo}</span>
          </div>
          <NewTab className="button" href={allPullRequests}>
            See them all
          </NewTab>
        </div>
        <div className="legs" aria-hidden="true" />
      </div>
    </div>
  );
}
