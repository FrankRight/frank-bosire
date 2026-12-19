import { useState } from "react";
import { callLink, contact, github, linkedin, mailLink, needs, places, stops, whatsappLink } from "../content";
import frank from "../assets/frank.webp";
import { NewTab } from "./NewTab";
import { Pick } from "./Pick";

export function Ticket({ goTo }: { goTo: (stop: number) => void }) {
  const [need, setNeed] = useState(0);
  const [place, setPlace] = useState(0);
  const choice = needs[need]!;
  const message = `Hi Frank, I need ${choice.label} for ${places[place]}.`;
  const pickNeed = (index: number) => {
    setNeed(index);
    const usual = needs[index]!.place;
    if (usual) setPlace(places.indexOf(usual));
  };

  return (
    <div className="last-stop">
      <div className="about">
        <div className="hello">
          <div className="portrait">
            <img src={frank} alt="Frank Bosire" fetchPriority="low" width="640" height="800" />
          </div>
          <h2>
            Last stop. <span>I’m Frank.</span>
          </h2>
        </div>
        <div className="about-text">
          <p>I’m a senior software engineer on AGNT5 and a <span className="whitespace-nowrap">co-founder</span> of Riviatechs. I write React, TypeScript, Next.js, Python and Kotlin.</p>{" "}
          <p>Nairobi is on UTC+3, so my day overlaps with Africa, Europe and the Middle East.</p>{" "}
          <p className="profiles">
            <NewTab className="text-link" href={linkedin}>
              LinkedIn
            </NewTab>{" "}
            <NewTab className="text-link" href={github}>
              GitHub
            </NewTab>
          </p>
        </div>
      </div>
      <div className="ticket">
        <div className="ticket-body">
          <p className="ticket-question text-base font-semibold">Where are you headed?</p>
          <p className="sentence">
            I need <Pick label="What you need" options={needs.map((n) => n.label)} value={need} onChange={pickNeed} /> for{" "}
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
          <NewTab className="button" href={whatsappLink(message)}>
            WhatsApp<span className="long"> me</span>
          </NewTab>
          <a className="button" href={mailLink(message)}>
            Email<span className="long"> me</span>
          </a>
          <a className="text-link" href={callLink}>
            Call<span className="long"> {contact.phone}</span>
          </a>
          {/* For visitors whose computer has no email program set up */}
          <p className="address">
            Or copy my address: <span>{contact.email}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
