import { blockKind, type EvalContext } from '../blocks.js';
import { type Design, morphTarget, morphWeight, resolvedBlocks, timeSpan } from '../design.js';
import type { ParamValues } from '../params.js';
import { TORUS_GLSL } from '../torus.js';
import { ROTATE_GLSL } from '../vec.js';

const AXIS: Record<string, string> = { x: 'vec3(1.0, 0.0, 0.0)', y: 'vec3(0.0, 1.0, 0.0)', z: 'vec3(0.0, 0.0, 1.0)' };

const HELPERS = /* glsl */ `
#define AG_PI 3.141592653589793
#define AG_TAU 6.283185307179586
#define AG_DEG 0.017453292519943295
bool agGap;
float agAtan(float y, float x) { return (x == 0.0 && y == 0.0) ? 0.0 : atan(y, x); }
${ROTATE_GLSL}${TORUS_GLSL}`;

/** One design's curve as a GLSL function `vec3 agnewCurve(float u)`, for u
 *  0–1 along it, setting `agGap` where the curve has a gap. */
export interface CurveProgram {
  /** Equal for two designs that can share a compiled program. */
  key: string;
  glsl: string;
  /** The values of `uniform vec4 agP[]`, this moment's number params. */
  values: Float32Array;
  /** Time spans of the curve and of any morph target. */
  span: [number, number];
  morph: number;
}

/** A number param reads a uniform, so it can move without a recompile; a choice is fixed in the source. */
export function curveProgram(design: Design, context: EvalContext = {}): CurveProgram {
  const values: number[] = [];
  const keyParts: string[] = [];
  const stack = (blocks: { kind: string; params: ParamValues }[]): string =>
    blocks
      .map(({ kind, params }) => {
        const fixed: string[] = [];
        const code = blockKind(kind).glsl((key) => {
          const v = params[key];
          if (typeof v === 'number') {
            values.push(v);
            const i = values.length - 1;
            return `agP[${i >> 2}].${'xyzw'[i & 3]}`;
          }
          fixed.push(`${key}=${String(v)}`);
          return AXIS[String(v)] ?? (v ? '1.0' : '0.0');
        });
        keyParts.push(`${kind}(${fixed.join(',')})`);
        return code;
      })
      .join('\n    ');
  const own = stack(resolvedBlocks(design, context));
  const target = morphTarget(design);
  keyParts.push('|');
  const other = target ? stack(resolvedBlocks(target, context)) : '';
  // Packed four to a vec4: a float array takes a whole uniform vector per element.
  const slots = Math.max(1, Math.ceil(values.length / 4));
  while (values.length < slots * 4) values.push(0);
  const glsl = `
uniform vec4 agP[${slots}];
uniform vec2 agSpan;
uniform float agMorph;
${HELPERS}
vec3 agStack0(float t) {
  vec3 p = vec3(0.0);
  ${own}
  return p;
}
${
  target
    ? `vec3 agStack1(float t) {
  vec3 p = vec3(0.0);
  ${other}
  return p;
}`
    : ''
}
vec3 agnewCurve(float u) {
  agGap = false;
  vec3 a = agStack0(u * agSpan.x);
  ${
    target
      ? `bool gapA = agGap && agMorph < 1.0;
  agGap = false;
  vec3 b = agStack1(u * agSpan.y);
  agGap = gapA || (agGap && agMorph > 0.0);
  return mix(a, b, agMorph);`
      : 'return a;'
  }
}
`;
  return {
    key: `${keyParts.join(';')}#${slots}`,
    glsl,
    values: Float32Array.from(values),
    span: [timeSpan(design), target ? timeSpan(target) : 0],
    morph: morphWeight(design),
  };
}
