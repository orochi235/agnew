import { autoNum, choice, num, type ParamSpecs, type ParamValues } from './params.js';
import { patchAt, torusAt } from './torus.js';
import { rotateX, rotateY, rotateZ, type Vec3 } from './vec.js';

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;

/**
 * A block maps the running pen position at time `t`. Time is measured in
 * radians of the base cycle, so a frequency of 1 is one revolution per turn.
 */
export interface BlockKind {
  kind: string;
  label: string;
  /** Sources add a motion to the pen; modifiers transform everything so far. */
  role: 'source' | 'modifier';
  params: ParamSpecs;
  apply(p: Vec3, t: number, params: ParamValues): Vec3;
  /**
   * `apply` as GLSL, for drawing on the GPU, which must agree with it: statements that update `vec3 p` at time
   * `float t`, reading a param through `q`. The functions they call sit beside the math they copy, in `vec.ts` and
   * `torus.ts`; `three/glsl.ts` builds the whole program.
   */
  glsl(q: (key: string) => string): string;
  /**
   * A modifier that is linear at any fixed `t` (scale, rotate). Earlier joints
   * of the mechanism can be carried through it; through any other modifier
   * they are meaningless, so the mechanism restarts after it.
   */
  linear?: boolean;
  /** Wireframe of the surface a wrap modifier projects onto, as polylines. */
  guide?(params: ParamValues): Vec3[][];
  /** The value of a param set to `'auto'`, from what surrounds the block. */
  autoParam?(key: string, context: EvalContext): number | undefined;
}

/** What a block can see when its params are worked out. */
export interface EvalContext {
  /** Width over height of the frame the curve will be drawn in. */
  aspect?: number;
  /** Radii of the nearest torus block above, resolved. */
  torus?: { R: number; r: number };
}

const n = (p: ParamValues, k: string) => p[k] as number;
const axisRotate = (axis: string): ((v: Vec3, a: number) => Vec3) =>
  axis === 'x' ? rotateX : axis === 'y' ? rotateY : rotateZ;
const unitAxis = (axis: string): Vec3 => (axis === 'x' ? [1, 0, 0] : axis === 'y' ? [0, 1, 0] : [0, 0, 1]);

/** Straighten the torus's circles into a flat strip: 0 is the torus, 1 flat. */
const unrollU = num('Unroll around', 0, 0, 1, 0.01);
const unrollV = num('Unroll through', 0, 0, 1, 0.01);

export const arm: BlockKind = {
  kind: 'arm',
  label: 'Epicycle arm',
  role: 'source',
  params: {
    radius: num('Radius', 0.5, 0, 2, 0.01),
    freq: num('Frequency', 3, -200, 200, 0.01),
    phase: num('Phase', 0, 0, 360, 1, '°'),
    tiltX: num('Tilt X', 0, -180, 180, 1, '°'),
    tiltY: num('Tilt Y', 0, -180, 180, 1, '°'),
  },
  apply(p, t, q) {
    const a = n(q, 'freq') * t + n(q, 'phase') * DEG;
    let v: Vec3 = [n(q, 'radius') * Math.cos(a), n(q, 'radius') * Math.sin(a), 0];
    v = rotateY(rotateX(v, n(q, 'tiltX') * DEG), n(q, 'tiltY') * DEG);
    return [p[0] + v[0], p[1] + v[1], p[2] + v[2]];
  },
  glsl: (q) => `{
    float a = ${q('freq')} * t + ${q('phase')} * AG_DEG;
    vec3 v = vec3(${q('radius')} * cos(a), ${q('radius')} * sin(a), 0.0);
    p += agRotY(agRotX(v, ${q('tiltX')} * AG_DEG), ${q('tiltY')} * AG_DEG);
  }`,
};

export const pendulum: BlockKind = {
  kind: 'pendulum',
  label: 'Pendulum',
  role: 'source',
  params: {
    axis: choice('Axis', 'x', ['x', 'y', 'z']),
    amplitude: num('Amplitude', 0.6, 0, 2, 0.01),
    freq: num('Frequency', 2, 0, 1000, 0.001),
    phase: num('Phase', 0, 0, 360, 1, '°'),
    damping: num('Damping', 0, 0, 1, 0.001),
  },
  apply(p, t, q) {
    const s =
      n(q, 'amplitude') *
      Math.sin(n(q, 'freq') * t + n(q, 'phase') * DEG) *
      Math.exp((-n(q, 'damping') * t) / TAU);
    const ax = unitAxis(q.axis as string);
    return [p[0] + ax[0] * s, p[1] + ax[1] * s, p[2] + ax[2] * s];
  },
  glsl: (q) => `{
    float s = ${q('amplitude')} * sin(${q('freq')} * t + ${q('phase')} * AG_DEG) * exp(-${q('damping')} * t / AG_TAU);
    p += ${q('axis')} * s;
  }`,
};

export const torusKnot: BlockKind = {
  kind: 'torusKnot',
  label: 'Torus winding',
  role: 'source',
  params: {
    p: num('Around (p)', 7, 1, 60, 1),
    q: num('Through (q)', 17, 1, 60, 1),
    R: num('Major radius', 0.7, 0, 2, 0.01),
    r: num('Minor radius', 0.3, 0, 1.5, 0.01),
    phase: num('Phase', 0, 0, 360, 1, '°'),
    unrollU,
    unrollV,
  },
  apply(p, t, q) {
    const u = n(q, 'p') * t;
    const v = n(q, 'q') * t + n(q, 'phase') * DEG;
    const k = torusAt(n(q, 'R'), n(q, 'r'), u, v, n(q, 'unrollU'), n(q, 'unrollV'));
    return [p[0] + k[0], p[1] + k[1], p[2] + k[2]];
  },
  glsl: (q) =>
    `p += agTorusAt(${q('R')}, ${q('r')}, ${q('p')} * t, ${q('q')} * t + ${q('phase')} * AG_DEG, ${q('unrollU')}, ${q('unrollV')});`,
};

function sphereAt(radius: number, polar: number, azimuth: number): Vec3 {
  const s = Math.sin(polar);
  return [radius * s * Math.cos(azimuth), radius * s * Math.sin(azimuth), radius * Math.cos(polar)];
}

export const wrapSphere: BlockKind = {
  kind: 'wrapSphere',
  label: 'Wrap onto sphere',
  role: 'modifier',
  params: {
    radius: num('Radius', 1, 0.1, 2, 0.01),
    wrap: num('Wrap amount', 1.4, 0, 4, 0.01),
  },
  /** The flat pattern's distance from the origin becomes the polar angle; its
   *  height becomes altitude above the surface. */
  apply([x, y, z], _t, q) {
    return sphereAt(n(q, 'radius') + z, Math.hypot(x, y) * n(q, 'wrap'), Math.atan2(y, x));
  },
  glsl: (q) => `{
    float rr = ${q('radius')} + p.z;
    float polar = length(p.xy) * ${q('wrap')};
    float az = agAtan(p.y, p.x);
    p = vec3(rr * sin(polar) * cos(az), rr * sin(polar) * sin(az), rr * cos(polar));
  }`,
  guide(q) {
    const r = n(q, 'radius');
    const lines: Vec3[][] = [];
    for (let m = 0; m < 12; m++) {
      const az = (m / 12) * TAU;
      lines.push(Array.from({ length: 49 }, (_, i) => sphereAt(r, (i / 48) * Math.PI, az)));
    }
    for (let k = 1; k < 7; k++) {
      const pol = (k / 7) * Math.PI;
      lines.push(Array.from({ length: 65 }, (_, i) => sphereAt(r, pol, (i / 64) * TAU)));
    }
    return lines;
  },
};

export const wrapTorus: BlockKind = {
  kind: 'wrapTorus',
  label: 'Wrap onto torus',
  role: 'modifier',
  params: {
    R: num('Major radius', 0.75, 0.1, 2, 0.01),
    r: num('Minor radius', 0.3, 0.02, 1.5, 0.01),
    uScale: num('X → around', 1, 0, 10, 0.01),
    vScale: num('Y → through', 3.14, 0, 10, 0.01),
    uDrift: num('Drift around', 1, -20, 20, 0.01),
    vDrift: num('Drift through', 0, -20, 20, 0.01),
    unrollU,
    unrollV,
  },
  /** x and y become angles around and through the torus, each with an
   *  optional steady drift; z becomes altitude above the surface. */
  apply([x, y, z], t, q) {
    const u = x * n(q, 'uScale') + n(q, 'uDrift') * t;
    const v = y * n(q, 'vScale') + n(q, 'vDrift') * t;
    return torusAt(n(q, 'R'), n(q, 'r') + z, u, v, n(q, 'unrollU'), n(q, 'unrollV'));
  },
  glsl: (q) =>
    `p = agTorusAt(${q('R')}, ${q('r')} + p.z, p.x * ${q('uScale')} + ${q('uDrift')} * t, p.y * ${q('vScale')} + ${q('vDrift')} * t, ${q('unrollU')}, ${q('unrollV')});`,
  guide(q) {
    const at = (u: number, v: number) => torusAt(n(q, 'R'), n(q, 'r'), u, v, n(q, 'unrollU'), n(q, 'unrollV'));
    const lines: Vec3[][] = [];
    for (let k = 0; k < 24; k++) {
      const u = (k / 24) * TAU;
      lines.push(Array.from({ length: 33 }, (_, i) => at(u, (i / 32) * TAU)));
    }
    for (let k = 0; k < 8; k++) {
      const v = (k / 8) * TAU;
      lines.push(Array.from({ length: 97 }, (_, i) => at((i / 96) * TAU, v)));
    }
    return lines;
  },
};

export const torusPatch: BlockKind = {
  kind: 'torusPatch',
  label: 'Torus patch',
  role: 'modifier',
  params: {
    R: autoNum('Major radius', 0.72, 0.1, 2, 0.01),
    r: autoNum('Minor radius', 0.3, 0.02, 1.5, 0.01),
    u0: num('Corner A around', -90, -360, 360, 1, '°'),
    v0: num('Corner A through', -180, -360, 360, 1, '°'),
    u1: num('Corner B around', 90, -360, 360, 1, '°'),
    v1: num('Corner B through', 180, -360, 360, 1, '°'),
    turn: num('Turn', 0, -180, 180, 1, '°'),
    aspect: autoNum('Width ÷ height', 8, 0.1, 60, 0.1),
  },
  /** The radii follow the torus the curve was laid on, and the shape the
   *  frame it is drawn in. */
  autoParam(key, context) {
    if (key === 'R') return context.torus?.R;
    if (key === 'r') return context.torus?.r;
    if (key === 'aspect') return context.aspect;
    return undefined;
  },
  /** Reads the curve so far as lying on a torus with these radii, and lays
   *  the patch between the two corners flat; see `patchAt`. */
  apply(p, _t, q) {
    return patchAt(p, n(q, 'R'), n(q, 'r'), n(q, 'u0') * DEG, n(q, 'v0') * DEG, n(q, 'u1') * DEG, n(q, 'v1') * DEG, n(q, 'turn') * DEG, n(q, 'aspect'));
  },
  glsl: (q) =>
    `p = agPatchAt(p, ${q('R')}, ${q('r')}, ${q('u0')} * AG_DEG, ${q('v0')} * AG_DEG, ${q('u1')} * AG_DEG, ${q('v1')} * AG_DEG, ${q('turn')} * AG_DEG, ${q('aspect')});`,
};

export const decay: BlockKind = {
  kind: 'decay',
  label: 'Decay',
  role: 'modifier',
  linear: true,
  params: { rate: num('Rate per turn', 0.05, 0, 2, 0.001) },
  apply(p, t, q) {
    const k = Math.exp((-n(q, 'rate') * t) / TAU);
    return [p[0] * k, p[1] * k, p[2] * k];
  },
  glsl: (q) => `p *= exp(-${q('rate')} * t / AG_TAU);`,
};

export const precess: BlockKind = {
  kind: 'precess',
  label: 'Precess',
  role: 'modifier',
  linear: true,
  params: {
    axis: choice('Axis', 'y', ['x', 'y', 'z']),
    rate: num('Degrees per turn', 3, -180, 180, 0.1, '°'),
  },
  apply(p, t, q) {
    return axisRotate(q.axis as string)(p, ((n(q, 'rate') * DEG) * t) / TAU);
  },
  glsl: (q) => `p = agRotAxis(p, ${q('axis')}, ${q('rate')} * AG_DEG * t / AG_TAU);`,
};

export const scaleBlock: BlockKind = {
  kind: 'scale',
  label: 'Scale',
  role: 'modifier',
  linear: true,
  params: {
    x: num('X', 1, -3, 3, 0.01),
    y: num('Y', 1, -3, 3, 0.01),
    z: num('Z', 1, -3, 3, 0.01),
  },
  apply(p, _t, q) {
    return [p[0] * n(q, 'x'), p[1] * n(q, 'y'), p[2] * n(q, 'z')];
  },
  glsl: (q) => `p *= vec3(${q('x')}, ${q('y')}, ${q('z')});`,
};

export const BLOCK_KINDS: readonly BlockKind[] = [
  arm,
  pendulum,
  torusKnot,
  wrapSphere,
  wrapTorus,
  torusPatch,
  decay,
  precess,
  scaleBlock,
];

const byKind = new Map(BLOCK_KINDS.map((k) => [k.kind, k]));

export function blockKind(kind: string): BlockKind {
  const k = byKind.get(kind);
  if (!k) throw new Error(`agnew: unknown block kind "${kind}"`);
  return k;
}
