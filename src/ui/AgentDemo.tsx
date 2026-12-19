import { useEffect, useRef, useState } from "react";

const RESULT = {
  yes: { state: "Approved", text: "The run carries on and creates the secret." },
  no: { state: "Not approved", text: "The run stops. Nothing was created." },
};

/** A simplified copy of a real run: the agent fills in a form, then stops and asks. The stylesheet plays it when the bus arrives. */
export function AgentDemo() {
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
    <div className="agent">
      <div className="agent-window" aria-hidden="true">
        <div className="agent-bar">
          <i />
          <i />
          <i />
          <span>Secrets</span>
          <span>{answer === "yes" ? "PAYMENTS_KEY added" : "None yet"}</span>
        </div>
        <div className="agent-page">
          <p>
            Name
            <span className="agent-field">
              <span className="typed">PAYMENTS_KEY</span>
            </span>
          </p>
          <p>
            Value
            <span className="agent-field">
              <span className="typed">••••••••••••</span>
            </span>
          </p>
        </div>
        <div className="agent-cursor">
          <svg viewBox="0 0 20 22" width="20">
            <path d="M2 2l5 18 3.5-7L18 10z" fill="#f4442e" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
          </svg>
          <span>AI agent</span>
        </div>
      </div>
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
      <p className="agent-note">A simplified copy of a real run</p>
    </div>
  );
}
