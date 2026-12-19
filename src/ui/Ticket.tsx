import { useState } from "react";
import { callLink, contact, github, linkedin, mailLink, needs, places, stops, whatsappLink } from "../content";
import frank from "../assets/frank.webp";
import { CopyEmail } from "./CopyEmail";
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
          <div>
            <h2>
              Last stop. <span>I’m Frank.</span>
            </h2>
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
        <div className="about-text">
          <p>I’m a senior software engineer on AGNT5. I write React, TypeScript, Next.js, Python and Kotlin.</p>{" "}
          <p>My day in Nairobi (UTC+3) overlaps with Africa, Europe and the Middle East.</p>
          <figure className="quote">
            <blockquote>“Frank has a great personality, and that is everything.”</blockquote>
            <figcaption>
              Maluki Muthusi, my <span className="whitespace-nowrap">co-founder</span> at Riviatechs
            </figcaption>
          </figure>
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
            <span className="full">I’ve built something close:</span>
            <span className="brief">Like this:</span>{" "}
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
          <span className="address-short">
            <CopyEmail />
          </span>
          <a className="text-link" href={callLink}>
            Call<span className="long"> {contact.phone}</span>
          </a>
          {/* For visitors whose computer has no email program set up */}
          <p className="address">
            <span className="address-lead">Or copy my address:</span> <CopyEmail />
          </p>
        </div>
      </div>
    </div>
  );
}
