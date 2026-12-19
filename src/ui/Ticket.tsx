import { useState } from "react";
import { contact, github, needs, places, stops } from "../content";
import frank from "../assets/frank.webp";
import { NewTab } from "./NewTab";
import { Pick } from "./Pick";

export function Ticket({ goTo }: { goTo: (stop: number) => void }) {
  const [need, setNeed] = useState(0);
  const [place, setPlace] = useState(0);
  const choice = needs[need]!;
  const message = encodeURIComponent(`Hi Frank, I need ${choice.label} for ${places[place]}.`);
  const digits = contact.phone.replace(/\D/g, "");

  return (
    <div className="last-stop">
      <div className="about">
        <div className="hello">
          <div className="portrait">
            <img src={frank} alt="Frank Bosire" width="640" height="800" />
          </div>
          <h2>
            Last stop. <span>I’m Frank.</span>
          </h2>
        </div>
        <div className="about-text">
          <p>Most days I write React, TypeScript and Next.js. I also work in Python, build Android apps in Kotlin and write some Go.</p>{" "}
          <p>Nairobi is on UTC+3, so my day overlaps with Africa, Europe and the Middle East.</p>
        </div>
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
            <button type="button" className="text-link" onClick={() => goTo(stops.findIndex(({ id }) => id === choice.stop))}>
              ride back to {choice.example}
            </button>
          </p>
        </div>
        <div className="ticket-stub">
          <NewTab className="button" href={`https://wa.me/${digits}?text=${message}`}>
            WhatsApp<span className="long"> me</span>
          </NewTab>
          <a className="button" href={`mailto:${contact.email}?subject=Project%20enquiry&body=${message}`}>
            Email<span className="long"> me</span>
          </a>
          <a className="text-link" href={`tel:+${digits}`}>
            Call<span className="long"> {contact.phone}</span>
          </a>
          <NewTab className="text-link" href={github}>
            GitHub
          </NewTab>
          {/* For visitors whose computer has no email program set up */}
          <p className="address">
            Or copy my address: <span>{contact.email}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
