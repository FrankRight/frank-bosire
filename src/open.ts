import type { World } from "./world/world";

const page = () => document.documentElement.classList;

/** Back to the drawn scene, for devices that can't show the 3D one. */
export function useDrawnScene(stage: HTMLElement) {
  page().remove("solid");
  delete stage.dataset.world;
}

/** Loads and builds the 3D world. Gives nothing back when the device can't show it, or when the page has moved on. */
export async function openWorld(stage: HTMLElement, last: number, gone: AbortSignal): Promise<World | null> {
  // index.html adds this class when the browser has what the 3D world needs.
  if (!page().contains("solid")) return null;
  try {
    // The first screen gets painted before this heavier work starts.
    await new Promise((done) => requestAnimationFrame(() => setTimeout(done, 30)));
    const { World } = await import("./world/world");
    if (gone.aborted) return null;
    return await World.create(stage.querySelector<HTMLCanvasElement>(".scene")!, stage, last, gone);
  } catch {
    if (!gone.aborted) useDrawnScene(stage);
    return null;
  }
}
