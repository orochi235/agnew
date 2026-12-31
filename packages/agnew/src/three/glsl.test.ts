import { describe, expect, it } from 'vitest';
import { BLOCK_KINDS } from '../blocks.js';
import { createBlock, createDesign, type Design } from '../design.js';
import { PRESETS } from '../presets.js';
import { curveProgram } from './glsl.js';

describe('curveProgram', () => {
  it('has GLSL for every block kind', () => {
    for (const k of BLOCK_KINDS) {
      const { glsl } = curveProgram(createDesign(1, 100, [[k.kind, {}]]));
      const body = glsl.slice(glsl.indexOf('vec3 p = vec3(0.0);') + 19, glsl.indexOf('return p;'));
      expect(body, k.kind).toMatch(/\bp [+*]?= /);
      expect(glsl, k.kind).not.toMatch(/undefined|NaN/);
    }
  });

  it('builds every preset, with a uniform for each number param', () => {
    for (const p of PRESETS) {
      const prog = curveProgram(p.design(), { aspect: 1.5 });
      expect(prog.glsl).toContain('vec3 agnewCurve(float u)');
      expect(prog.values.length % 4).toBe(0);
      expect([...prog.values].every(Number.isFinite)).toBe(true);
    }
  });

  it('keeps one key while only numbers change, and a new one for a choice', () => {
    const d = (amp: number, axis: string): Design => ({
      version: 2,
      loop: 12,
      passes: 1,
      turns: 1,
      samples: 100,
      blocks: [createBlock('pendulum', { amplitude: amp, axis })],
    });
    expect(curveProgram(d(0.2, 'x')).key).toBe(curveProgram(d(0.9, 'x')).key);
    expect(curveProgram(d(0.2, 'x')).key).not.toBe(curveProgram(d(0.2, 'y')).key);
  });
});
