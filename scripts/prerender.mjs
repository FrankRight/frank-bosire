// Puts the first screen and all the text into dist/index.html, so the page shows before its scripts load
// and can be read by search engines and link scanners that don't run scripts.
import { readFile, rm, writeFile } from "node:fs/promises";
import { render } from "../.ssr/prerender.js";

const page = new URL("../dist/index.html", import.meta.url);
const empty = '<div id="root"></div>';
const html = await readFile(page, "utf8");
if (!html.includes(empty)) throw new Error("dist/index.html has no empty root to fill");
await writeFile(page, html.replace(empty, () => `<div id="root">${render()}</div>`));
await rm(new URL("../.ssr", import.meta.url), { recursive: true });
