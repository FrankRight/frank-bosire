import { Color, type IUniform, type Material } from "three";

/** The sky, the horizon and the ground as shiny things see them. Their colours follow the time of day. */
export type Shine = { zenith: IUniform<Color>; horizon: IUniform<Color>; ground: IUniform<Color>; spark: IUniform<number> };

export const newShine = (): Shine => ({ zenith: { value: new Color() }, horizon: { value: new Color() }, ground: { value: new Color() }, spark: { value: 1 } });

export const MIRROR = `
uniform vec3 uZenith, uHorizon, uGround; uniform float uSpark;
vec3 mirrored(vec3 n, vec3 v) {
  vec3 r = reflect(-v, n);
  vec3 sky = mix(uHorizon, uZenith, smoothstep(0., .8, r.y));
  vec3 seen = mix(uGround, sky, smoothstep(-.08, .05, r.y));
  // A bright patch of sky, so curves catch a highlight
  return seen + uSpark * smoothstep(.8, .97, dot(r, vec3(.31, .74, .6)));
}`;

export const shineUniforms = (shine: Shine) => ({ uZenith: shine.zenith, uHorizon: shine.horizon, uGround: shine.ground, uSpark: shine.spark });

/**
 * Adds reflections of the sky. "face" is how strong they are looking straight at the surface, "edge" at a shallow angle.
 * The camera never turns, so the direction something is seen from is also its direction in the world.
 */
export function polish<M extends Material>(material: M, shine: Shine, face: number, edge: number) {
  const face_ = { value: face };
  const edge_ = { value: edge };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shineUniforms(shine), { uFace: face_, uEdge: edge_ });
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>\n${MIRROR}\nuniform float uFace, uEdge;`).replace(
      "#include <opaque_fragment>",
      `vec3 toEye = normalize(vViewPosition);
      float slant = pow(1. - clamp(dot(normal, toEye), 0., 1.), 3.);
      outgoingLight = mix(outgoingLight, mirrored(normal, toEye), clamp(uFace + (uEdge - uFace) * slant, 0., 1.));
      #include <opaque_fragment>`,
    );
  };
  return material;
}
