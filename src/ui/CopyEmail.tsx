import { useEffect, useState } from "react";
import { contact } from "../content";

type State = "idle" | "copied" | "failed";

/** Some built-in browsers, such as the ones inside chat and job apps, block the clipboard. The old way still works there. */
async function putOnClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const before = document.activeElement as HTMLElement | null;
    const box = document.createElement("textarea");
    box.value = text;
    box.readOnly = true;
    box.style.cssText = "position:fixed;top:0;opacity:0;font-size:16px";
    // Next to the button, because an open menu keeps the focus inside itself.
    (before?.parentElement ?? document.body).append(box);
    box.select();
    const worked = document.execCommand("copy");
    box.remove();
    before?.focus({ preventScroll: true });
    return worked;
  }
}

/**
 * The email address. A click copies it: a second, darker button is uncovered from the left, with a tick
 * that draws itself. The letters change colour exactly where the edge passes.
 */
export function CopyEmail({ label }: { label?: string }) {
  const [state, setState] = useState<State>("idle");
  const [times, setTimes] = useState(0);

  useEffect(() => {
    if (state === "idle") return;
    const back = setTimeout(() => setState("idle"), 2400);
    return () => clearTimeout(back);
  }, [state, times]);

  const copy = async () => {
    const worked = await putOnClipboard(contact.email);
    setTimes((n) => n + 1);
    setState(worked ? "copied" : "failed");
  };

  return (
    <>
      <button type="button" className="copy" data-state={state} aria-label={`Copy my email address, ${contact.email}`} onClick={copy}>
        <span className="copy-address">{state === "failed" ? contact.email : (label ?? contact.email)}</span>
        <svg className="copy-icon" viewBox="0 0 24 24" aria-hidden="true">
          <rect className="copy-back" x="4" y="3.5" width="11.5" height="13" rx="2.6" />
          <rect className="copy-front" x="8.5" y="7.5" width="11.5" height="13" rx="2.6" />
        </svg>
        {!label && (
          <span className="copy-hint" aria-hidden="true">
            <span>{state === "failed" ? "Couldn’t copy" : "Click to copy"}</span>
          </span>
        )}
        <span key={times} className="copy-done" aria-hidden="true">
          <span>{label ? "Email address copied" : contact.email}</span>
          <svg className="copy-icon" viewBox="0 0 24 24">
            <path className="copy-tick" d="M4.5 12.6l5 5L19.5 7" pathLength="1" />
          </svg>
          {!label && <b>Copied</b>}
        </span>
      </button>
      <span className="sr-only" role="status">
        {state === "copied" ? "Email address copied" : state === "failed" ? "The address could not be copied" : ""}
      </span>
    </>
  );
}
