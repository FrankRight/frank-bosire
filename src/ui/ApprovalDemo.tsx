import { useEffect, useRef, useState } from "react";

const RESULT = {
  yes: { state: "Approved", text: "The run carries on and creates the secret." },
  no: { state: "Not approved", text: "The run stops. Nothing was created." },
};

/** A simplified copy of the prototype's approval step. */
export function ApprovalDemo() {
  const [answer, setAnswer] = useState<"yes" | "no">();
  const used = useRef(false);
  const first = useRef<HTMLButtonElement>(null);
  const reply = (value?: "yes" | "no") => {
    used.current = true;
    setAnswer(value);
  };

  // The button that was pressed is gone, so hand the focus to the one that replaced it.
  useEffect(() => {
    if (used.current) first.current?.focus({ preventScroll: true });
  }, [answer]);

  const result = answer && RESULT[answer];

  return (
    <div className="approval-scene">
      <div className="approval" data-answer={answer} aria-live="polite">
        <p className="approval-state">
          <span className="pulse" aria-hidden="true" />
          {result ? result.state : "Awaiting your approval"}
        </p>
        <p className="approval-text">{result ? result.text : "Create the secret?"}</p>
        <div className="approval-buttons">
          {result ? (
            <button type="button" key="again" ref={first} className="small-button" onClick={() => reply()}>
              Ask me again
            </button>
          ) : (
            <>
              <button type="button" ref={first} className="small-button" onClick={() => reply("no")}>
                Don’t create
              </button>
              <button type="button" className="small-button solid" onClick={() => reply("yes")}>
                Create secret
              </button>
            </>
          )}
        </div>
      </div>
      <p className="text-center text-sm">A simplified copy of the real approval step</p>
    </div>
  );
}
