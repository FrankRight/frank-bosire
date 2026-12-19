import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type FocusEvent, type PointerEvent } from "react";
import { projects, stops } from "./content";
import { Journey, LEG } from "./journey";
import { openWorld } from "./open";
import { Bus } from "./scene/Bus";
import { Road, Scenery } from "./scene/Scenery";
import { MORNING, skyPainter } from "./sky";
import { AgentDemo } from "./ui/AgentDemo";
import { MessageMe } from "./ui/MessageMe";
import { RouteMap } from "./ui/RouteMap";
import { Billboard, Stop } from "./ui/Stop";
import { Ticket } from "./ui/Ticket";
import { Windows } from "./ui/Windows";

const LAST = stops.length - 1;

// People who ask for less motion, and screens too short for the scene, get the same stops as a normal page.
// There is no window while the page is being built, so the ride is what gets built.
const inBrowser = typeof window !== "undefined";
const media = (query: string) => (inBrowser ? matchMedia(query) : undefined);
const calm = media("(prefers-reduced-motion: reduce)");
const short = media("(max-height: 519px), (max-width: 55.99rem) and (max-height: 624px)");
const touch = media("(pointer: coarse)");
let isShort = Boolean(short?.matches);
let width = inBrowser ? innerWidth : 0;

const useStill = () =>
  useSyncExternalStore(
    (notify) => {
      const check = () => {
        // A phone's address bar changes the height while scrolling. Only turning the phone should switch pages.
        if (!touch?.matches || innerWidth !== width) isShort = Boolean(short?.matches);
        width = innerWidth;
        notify();
      };
      calm?.addEventListener("change", check);
      addEventListener("resize", check);
      return () => {
        calm?.removeEventListener("change", check);
        removeEventListener("resize", check);
      };
    },
    () => Boolean(calm?.matches) || isShort,
    () => false,
  );

const WORDS = [
  { word: "Frank", from: 0 },
  { word: "Bosire", from: 5 },
];

function Name() {
  return (
    <h1 className="name" data-part="name">
      <span className="sr-only">Frank Bosire</span>
      {WORDS.map(({ word, from }) => (
        <span className="word" aria-hidden="true" key={word}>
          {[...word].map((letter, i) => (
            <span className="letter" key={i} style={{ "--n": from + i } as CSSProperties}>
              {letter}
            </span>
          ))}
        </span>
      ))}
    </h1>
  );
}

function Intro({ goTo }: { goTo: (stop: number) => void }) {
  return (
    <div className="intro">
      <p>I’m a senior software engineer in Nairobi. I build AI agent tools, web apps and websites. Hop on and I’ll show you around.</p>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <button type="button" className="button" onClick={() => goTo(1)}>
          Start the ride
        </button>
        <button type="button" className="text-link" onClick={() => goTo(LAST)}>
          Skip to contact
        </button>
      </div>
    </div>
  );
}

function Stops({ stop, goTo }: { stop: number; goTo: (stop: number) => void }) {
  return stops.map(({ id, name }, i) => {
    const project = projects[id];
    return (
      <Stop key={id} index={i} here={stop === i} label={project?.title ?? name}>
        {project && <Billboard project={project}>{id === "agent" && <AgentDemo />}</Billboard>}
        {id === "start" && <Intro goTo={goTo} />}
        {id === "windows" && <Windows />}
        {id === "contact" && <Ticket goTo={goTo} />}
      </Stop>
    );
  });
}

function Ride() {
  const root = useRef<HTMLElement>(null);
  const journey = useRef<Journey | null>(null);
  const [stop, setStop] = useState(0);

  useEffect(() => {
    const ride = new Journey(root.current!, LAST, setStop);
    journey.current = ride;
    return () => ride.destroy();
  }, []);

  const goTo = useCallback((to: number) => journey.current?.goTo(to), []);

  // Tabbing into a stop that's further along drives the bus there.
  const follow = (event: FocusEvent) => {
    const at = event.target.closest<HTMLElement>("[data-stop]")?.dataset.stop;
    if (at !== undefined && Number(at) !== stop) goTo(Number(at));
  };

  // The world moves sideways, so a sideways swipe drives one stop too.
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const press = (event: PointerEvent) => {
    swipe.current = event.pointerType === "touch" && event.isPrimary ? { x: event.clientX, y: event.clientY } : null;
  };
  const lift = (event: PointerEvent) => {
    const from = swipe.current;
    swipe.current = null;
    if (!from) return;
    const dx = event.clientX - from.x;
    if (Math.abs(dx) < 45 || Math.abs(dx) < 1.5 * Math.abs(event.clientY - from.y)) return;
    goTo(Math.min(Math.max(stop + (dx < 0 ? 1 : -1), 0), LAST));
  };

  return (
    <main
      ref={root}
      className="journey"
      onFocus={follow}
      onPointerDown={press}
      onPointerUp={lift}
      onPointerCancel={() => (swipe.current = null)}
      style={{ ...MORNING, height: `calc(${LAST * LEG * 100}svh + 100lvh)` }}
    >
      {stops.map(({ name }, i) => (
        <i key={name} className="snap" aria-hidden="true" style={{ top: `${i * LEG * 100}svh` }} />
      ))}
      <div className="stage">
        <Scenery>
          <Name />
        </Scenery>
        <Road />
        <canvas className="scene" aria-hidden="true" />
        <canvas className="petals" data-part="petals" aria-hidden="true" />
        <div className="world" data-speed={1}>
          <Stops stop={stop} goTo={goTo} />
        </div>
        <Bus board={stops[stop]!.sign} />
        <RouteMap stop={stop} goTo={goTo} />
        {stop < LAST && <MessageMe />}
      </div>
    </main>
  );
}

function StillPage() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    skyPainter(root.current!)(0);
    const stage = root.current!.querySelector<HTMLElement>(".stage")!;
    const off = new AbortController();
    let close = () => {};
    void openWorld(stage, LAST, off.signal).then((world) => {
      if (!world) return;
      close = () => world.destroy();
      const draw = () => world.draw({ now: 0, dt: 0, x: 0, entering: 0, day: 0, p: 0, lean: 0, bump: 0, look: { x: 0, y: 0 } });
      world.settle();
      world.board(stops[0]!.sign, true);
      draw();
      stage.dataset.world = "on";
      addEventListener("resize", () => (world.resize(), draw()), { signal: off.signal });
    });
    return () => {
      off.abort();
      close();
    };
  }, []);
  const goTo = (to: number) => root.current?.querySelector(`[data-stop="${to}"]`)?.scrollIntoView();
  return (
    <main ref={root} className="still" style={MORNING}>
      <div className="stage">
        <Scenery>
          <Name />
        </Scenery>
        <Road />
        <canvas className="scene" aria-hidden="true" />
        <Bus board={stops[0]!.sign} />
      </div>
      <Stops stop={-1} goTo={goTo} />
      <MessageMe />
    </main>
  );
}

export function App() {
  return useStill() ? <StillPage /> : <Ride />;
}
