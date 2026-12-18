import { useState } from "react";
import { contact, github, needs, places } from "../content";
import { Pick } from "./Pick";

export function Ticket({ goTo }: { goTo: (stop: number) => void }) {
  const [need, setNeed] = useState(0);
  const [place, setPlace] = useState(0);
  const choice = needs[need]!;
  const message = encodeURIComponent(`Hi Frank, I need ${choice.label} for ${places[place]}.`);
  const canSend = Boolean(contact.whatsapp || contact.email);

  return (
    <div className="last-stop">
      <div className="about">
        <h2>Last stop. I’m Frank.</h2>
        <p>Most days I write React, TypeScript and Next.js. I also work in Python, build Android apps in Kotlin and write some Go.</p>
        <p>Nairobi is on UTC+3, so my day overlaps with Africa, Europe and the Middle East.</p>
      </div>
      <div className="ticket">
        <div className="ticket-body">
          <p className="ticket-question text-base font-semibold">Where are you headed?</p>
          <p className="sentence">
            I need <Pick label="What you need" options={needs.map((n) => n.label)} value={need} onChange={setNeed} /> for{" "}
            <Pick label="Who it is for" options={places} value={place} onChange={setPlace} />
          </p>
          <p>
            I’ve built something close:{" "}
            <button type="button" className="text-link" onClick={() => goTo(choice.stop)}>
              ride back to {choice.example}
            </button>
          </p>
        </div>
        <div className="ticket-stub">
          {contact.whatsapp && (
            <a className="button" href={`https://wa.me/${contact.whatsapp}?text=${message}`}>
              WhatsApp me
            </a>
          )}
          {contact.email && (
            <a className="button" href={`mailto:${contact.email}?subject=Project%20enquiry&body=${message}`}>
              Email me
            </a>
          )}
          <a className={canSend ? "text-link" : "button"} href={github}>
            Find me on GitHub
          </a>
        </div>
      </div>
    </div>
  );
}
