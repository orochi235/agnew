import { PRESETS } from 'agnew';
import { DEFAULT_VIEW } from 'agnew/three';
import { expect, it } from 'vitest';
import { presetFor, presetOptions } from './options';

it('lists every preset once, and only what presetFor can load', () => {
  const [{ name, design }] = PRESETS;
  const saved = [{ name, state: { preset: `saved:${name}`, design: design(), view: DEFAULT_VIEW } }];
  const options = presetOptions(saved);
  expect(options.map((o) => o.label)).toEqual([...PRESETS.map((p) => p.name), `${name} (saved)`]);
  expect(new Set(options.map((o) => o.value)).size).toBe(options.length);
  for (const o of options) expect(presetFor(o.value, saved), o.value).not.toBeNull();
  expect(presetFor('saved:nope', saved)).toBeNull();
  expect(presetFor('nope', saved)).toBeNull();
});
