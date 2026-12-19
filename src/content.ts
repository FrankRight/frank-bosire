import carlex from "./assets/carlex.webp";
import diani from "./assets/diani.webp";
import mboya from "./assets/mboya.webp";
import riviaquote from "./assets/riviaquote.webp";
import timber from "./assets/timber.webp";

/** The phone number is used for WhatsApp and for calls. Start it with the country code. */
export const contact = {
  phone: "+254 719 795 945",
  email: "frankbosire2017@gmail.com",
};

export const github = "https://github.com/FrankRight";
export const allPullRequests = "https://github.com/search?q=author%3AFrankRight+org%3Aagnt5dev+is%3Amerged&type=pullrequests";

export type Project = {
  title: string;
  text: string;
  made: string;
  /** Background and text colours of the board. */
  tone: string;
  link: { label: string; href: string };
  image?: { src: string; alt: string };
};

/** Each of these gets a billboard. Its key is the "id" of its stop. */
export const projects: Record<string, Project> = {
  mboya: {
    title: "Decent Mboya Construction",
    text: "A website for a roofing, ceilings and gutters company. Quote requests arrive on WhatsApp already written, and the company updates its own projects from a private admin page.",
    made: "Made with Next.js, TypeScript and Postgres",
    tone: "bg-band text-ink",
    link: { label: "Visit the website", href: "https://decentmboyaconstruction.co.ke" },
    image: { src: mboya, alt: "Home page of Decent Mboya Construction, showing a house with a new red roof" },
  },
  timber: {
    title: "Huduma Bora Timber",
    text: "A timber yard’s website with today’s prices, a gallery and quote requests by WhatsApp. Staff change the prices themselves from an admin page.",
    made: "Made at Riviatechs with Next.js, TypeScript and Postgres",
    tone: "bg-pitch text-white",
    link: { label: "Visit the website", href: "https://timber.co.ke" },
    image: { src: timber, alt: "Home page of Huduma Bora Timber, showing a tall stack of sawn timber" },
  },
  riviaquote: {
    title: "Riviaquote",
    text: "Contractors price a roofing job in eight short steps and come away with a finished PDF quotation for their customer.",
    made: "Made at Riviatechs with Next.js, TypeScript and Prisma",
    tone: "bg-tangerine text-ink",
    link: { label: "Open the app", href: "https://quote.riviatechs.com" },
    image: { src: riviaquote, alt: "The first of eight steps in Riviaquote, asking for the customer’s details" },
  },
  carlex: {
    title: "Carlex",
    text: "Works out the tax for importing a vehicle into Kenya from its make, model and age. Results can be compared, shared and saved as a PDF.",
    made: "Made at Riviatechs with Next.js, TypeScript and Prisma",
    tone: "bg-lake text-white",
    link: { label: "Open the app", href: "https://carlex.riviatechs.com" },
    image: { src: carlex, alt: "Carlex, with a form for choosing a vehicle’s make, model and variant" },
  },
  diani: {
    title: "Diani Gifts",
    text: "My team’s online shop for authentic Kenyan crafts. Shoppers search, filter by price and stock, and fill a cart.",
    made: "Made at Riviatechs with React and TypeScript",
    tone: "bg-shell text-ink",
    link: { label: "Visit the shop", href: "https://dianigifts.com" },
    image: { src: diani, alt: "Diani Gifts, showing carved animals for sale with their prices" },
  },
  agent: {
    title: "Browser automation prototype",
    text: "An AI model reads the screen and uses a website the way a person would. Before it creates anything, it stops and asks. Go on, give it an answer.",
    made: "Made with Python, React and TypeScript",
    tone: "bg-violet text-white",
    link: { label: "Read the code", href: "https://github.com/FrankRight/browser-automation-prototype" },
  },
};

/** The route, in order. "sign" is what the bus's lit board says at that stop. */
export const stops = [
  { id: "start", name: "Start", sign: "WELCOME" },
  { id: "mboya", name: "Decent Mboya", sign: "DECENT MBOYA" },
  { id: "timber", name: "Timber", sign: "TIMBER" },
  { id: "riviaquote", name: "Riviaquote", sign: "RIVIAQUOTE" },
  { id: "carlex", name: "Carlex", sign: "CARLEX" },
  { id: "diani", name: "Diani Gifts", sign: "DIANI GIFTS" },
  { id: "agent", name: "AI agent", sign: "AI AGENT" },
  { id: "windows", name: "Open source", sign: "59 MERGED" },
  { id: "contact", name: "Contact", sign: "LAST STOP" },
];

/** What a visitor can ask for, and the stop that shows something like it. */
export const needs = [
  { label: "a website", stop: "mboya", example: "Decent Mboya" },
  { label: "an online shop", stop: "diani", example: "Diani Gifts" },
  { label: "a web app", stop: "riviaquote", example: "Riviaquote" },
  { label: "an AI agent", stop: "agent", example: "an AI agent prototype" },
];
export const places = ["my business", "my startup", "my team", "my school"];
