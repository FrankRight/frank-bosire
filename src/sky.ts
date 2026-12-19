import type { CSSProperties } from "react";

// Six moments from morning to night. The journey blends between them, however many stops there are.
const KEYS = ["sky-top", "sky-mid", "sky-low", "hill-far", "hill-near", "city-far", "city-near", "bloom", "bloom-light", "trunk", "earth", "grass", "road"];

const DAY = [
  ["#6cc4f1", "#b4e1f2", "#fff0c4", "#a9cbd6", "#86b3c2", "#93b9d3", "#5f86b5", "#8a66df", "#b59cf4", "#4a3350", "#c8623f", "#7fa650", "#4b4862"],
  ["#45aeeb", "#9cd8f5", "#e8f6e4", "#93c4bc", "#6fa998", "#84b0d1", "#4b78ac", "#8461dc", "#b094f2", "#4a3350", "#c4603d", "#74a04a", "#494660"],
  ["#2f9be3", "#86ccf3", "#d6f0f7", "#86bfae", "#5f9f86", "#7babce", "#416fa6", "#7f5bd8", "#ab8df0", "#47304d", "#c05c3a", "#6c9a45", "#474460"],
  ["#4a86d6", "#f3c48f", "#ffb84d", "#cfa08a", "#a07682", "#bd929c", "#7a5c8c", "#8551cb", "#b57fe6", "#3f2746", "#b94f33", "#8a8b3f", "#463d58"],
  ["#3b2a86", "#d9508a", "#ffa24c", "#8f4488", "#632e78", "#84407f", "#472468", "#5b33a3", "#8449bf", "#29173c", "#7c3038", "#5a3f45", "#332b4a"],
  ["#0a0e33", "#1b2263", "#3c3c8e", "#242a66", "#181d50", "#20265c", "#12163f", "#30257a", "#46359f", "#0d0b28", "#3a1d35", "#23284a", "#1b1a35"],
];
const LIGHTS = [0, 0, 0, 0.12, 0.75, 1];

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const PALETTES = DAY.map((phase) => phase.map(rgb));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** The morning colours, so the page has them before any script runs. */
export const MORNING = { "--lights": "0", ...Object.fromEntries(KEYS.map((key, i) => [`--${key}`, DAY[0]![i]!])) } as CSSProperties;

/** The last moment of the day. */
export const NIGHT = DAY.length - 1;

/**
 * Colours the scene for a moment between 0 (morning) and NIGHT. Each layer lists the colours it uses in data-sky and only gets those,
 * so a change of light never makes the browser restyle the whole page. Returns the colours.
 */
export function skyPainter(root: HTMLElement) {
  const parts = [...root.querySelectorAll<HTMLElement>("[data-sky]")].map((el) => ({ el, keys: el.dataset.sky!.split(" ") }));
  let shown: Record<string, string> = {};

  return (p: number) => {
    const i = Math.min(Math.floor(p), DAY.length - 2);
    const t = Math.min(Math.max(p - i, 0), 1);
    const next: Record<string, string> = { lights: mix(LIGHTS[i]!, LIGHTS[i + 1]!, t).toFixed(3) };
    KEYS.forEach((key, k) => {
      const a = PALETTES[i]![k]!;
      const b = PALETTES[i + 1]![k]!;
      next[key] = `rgb(${a.map((v, c) => Math.round(mix(v, b[c]!, t))).join(" ")})`;
    });
    for (const { el, keys } of parts) {
      for (const key of keys) if (next[key] !== shown[key]) el.style.setProperty(`--${key}`, next[key]!);
    }
    shown = next;
    return next;
  };
}
