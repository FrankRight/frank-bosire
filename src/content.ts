import livefootball from "./assets/livefootball.webp";
import mboya from "./assets/mboya.webp";

/** Fill these in to switch on the buttons that send a message. */
export const contact = {
  whatsapp: "", // country code first, digits only, for example 2547XXXXXXXX
  email: "",
};

export const github = "https://github.com/FrankRight";
export const allPullRequests = "https://github.com/search?q=author%3AFrankRight+org%3Aagnt5dev+is%3Amerged&type=pullrequests";

/** "sign" is what the matatu's lit board says at that stop. */
export const stops = [
  { name: "Start", sign: "KARIBU" },
  { name: "Decent Mboya", sign: "DECENT MBOYA" },
  { name: "LiveFootball", sign: "LIVEFOOTBALL" },
  { name: "AI agent", sign: "AI AGENT" },
  { name: "Open source", sign: "59 MERGED" },
  { name: "Contact", sign: "MWISHO" },
];

export const projects = {
  mboya: {
    title: "Decent Mboya Construction",
    text: "A website for a roofing, ceilings and gutters company. Quote requests arrive on WhatsApp already written, and the company updates its own projects from a private admin page.",
    made: "Next.js, TypeScript and Postgres",
    link: { label: "Visit the website", href: "https://decentmboyaconstruction.co.ke" },
    image: { src: mboya, alt: "Home page of Decent Mboya Construction, showing a house with a new red roof" },
  },
  // Add a link to https://livefootball-gamma.vercel.app once its server is back up.
  livefootball: {
    title: "LiveFootball",
    text: "Live scores, line-ups and tables in an app you can install. Fans choose which teams and events send them a notification. There’s a native Android version too.",
    made: "React, TypeScript, Express and Kotlin",
    link: undefined,
    image: { src: livefootball, alt: "LiveFootball asking a new visitor which competitions to follow" },
  },
  agent: {
    title: "Browser automation prototype",
    text: "An AI model reads the screen and uses a website the way a person would. Before it creates anything, it stops and asks. Go on, give it an answer.",
    made: "Python, React and TypeScript",
    link: { label: "Read the code", href: "https://github.com/FrankRight/browser-automation-prototype" },
    image: undefined,
  },
};

/** What a visitor can ask for, and the stop that shows something like it. */
export const needs = [
  { label: "a website", stop: 1, example: "Decent Mboya Construction" },
  { label: "a web app", stop: 2, example: "LiveFootball" },
  { label: "an AI agent", stop: 3, example: "a browser automation prototype" },
  { label: "an Android app", stop: 2, example: "LiveFootball for Android" },
];
export const places = ["my business", "my startup", "my team", "my school"];
