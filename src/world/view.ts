import type { PerspectiveCamera } from "three";
import { LENGTH } from "./bus";

// The page and the 3D world line up like this: anything flat that faces the viewer keeps its shape in a perspective picture.
// So the billboards stay ordinary, sharp HTML, and the world is drawn around them at exactly the right depth.

/** How far the viewer stands from the near side of the bus, and how high their eyes are, in metres. */
const NEAR_SIDE = 1.2;
const DISTANCE = 24;
const EYE = 5.6;
/** The viewer stands ahead of the bus, so its front shows too. */
const AHEAD = 9.5;
export const CAMERA_Z = NEAR_SIDE + DISTANCE;
/** The depth of the billboards. */
export const BOARDS = -4.6;

export type Box = { left: number; top: number; width: number; height: number };

/** Turns places on the screen into places in the world, and back. */
export class View {
  readonly w: number;
  readonly h: number;
  /** Pixels per metre, one metre in front of the viewer. */
  readonly focus: number;
  /** The point that everything far away shrinks towards. */
  readonly vanishX: number;
  readonly horizon: number;
  /** Metres between two stops. */
  readonly leg: number;
  readonly busX = -AHEAD;

  constructor(stage: HTMLElement, bus: HTMLElement) {
    this.w = stage.clientWidth;
    this.h = stage.clientHeight;
    // The bus is drawn in a box of 540 by 260. Its body is 500 wide and its wheels touch the road at 250.
    const scale = (bus.offsetWidth * (500 / 540)) / LENGTH;
    this.focus = scale * DISTANCE;
    this.vanishX = bus.offsetLeft + bus.offsetWidth * (272 / 540) + scale * AHEAD;
    this.horizon = bus.offsetTop + bus.offsetHeight * (250 / 260) - scale * EYE;
    this.leg = (this.w * 1.2) / this.scale(BOARDS);
  }

  /** Pixels per metre at a depth. */
  scale(z: number) {
    return this.focus / (CAMERA_Z - z);
  }

  /** Where a screen position is in the world, at a depth, when the bus is at a stop. */
  x(px: number, z: number, stop = 0) {
    return stop * this.leg + (px - this.vanishX) / this.scale(z);
  }

  y(px: number, z: number) {
    return EYE + (this.horizon - px) / this.scale(z);
  }

  /** The same, with the screen's width as 0 to 1. */
  across(stop: number, part: number, z: number) {
    return this.x(part * this.w, z, stop);
  }

  /**
   * Points the camera. "look" moves the viewer's head a little, while the bus stays where it is on the screen.
   * Returns how far the billboards have to move with it, in pixels.
   */
  aim(camera: PerspectiveCamera, travel: number, look: { x: number; y: number }) {
    const { w, h, focus } = this;
    camera.position.set(travel + look.x, EYE + look.y, CAMERA_Z);
    const vx = this.vanishX + (focus * look.x) / DISTANCE;
    const vy = this.horizon - (focus * look.y) / DISTANCE;
    const { near, far } = camera;
    const k = near / focus;
    camera.projectionMatrix.makePerspective(-vx * k, (w - vx) * k, vy * k, -(h - vy) * k, near, far, camera.coordinateSystem);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    const give = focus * (1 / DISTANCE - 1 / (CAMERA_Z - BOARDS));
    return { x: look.x * give, y: -look.y * give };
  }
}
