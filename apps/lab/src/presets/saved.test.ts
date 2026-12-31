import { PRESETS } from 'agnew';
import { DEFAULT_VIEW } from 'agnew/three';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { LabState } from '../state';
import { presetFor, savedValue } from './options';
import { parsePresetFile } from './saved';

const KEY = 'agnew.presets';
const state = (p = PRESETS[0]): LabState => ({ preset: p.name, design: p.design(), view: { ...DEFAULT_VIEW, elevation: 35 } });

let stored: Map<string, string>;
let tab: EventTarget;
/** The store as a page that just loaded has it. */
const load = () => {
  vi.resetModules();
  return import('./saved');
};

beforeEach(() => {
  stored = new Map();
  tab = new EventTarget();
  vi.stubGlobal('localStorage', { getItem: (k: string) => stored.get(k) ?? null, setItem: (k: string, v: string) => stored.set(k, v) });
  vi.stubGlobal('window', tab);
  return () => vi.unstubAllGlobals();
});

describe('saved presets', () => {
  it('reach every panel that lists them as they are saved, replaced, and removed', async () => {
    const { onSavedPresets, removePreset, savedPresets, savePreset } = await load();
    const panels: string[][] = [[], []];
    const stops = panels.map((_, i) =>
      onSavedPresets(() => {
        panels[i] = savedPresets().map((p) => p.name);
      }),
    );
    savePreset('B', state());
    savePreset('A', state());
    savePreset('B', state(PRESETS[1]));
    expect(panels).toEqual([['A', 'B'], ['A', 'B']]);
    expect(presetFor(savedValue('B'), savedPresets())?.design.blocks).toHaveLength(PRESETS[1].design().blocks.length);
    stops[1]();
    removePreset('A');
    expect(panels).toEqual([['B'], ['A', 'B']]);
  });

  it('are one array until they change, as a component following them needs', async () => {
    const { savedPresets, savePreset } = await load();
    const before = savedPresets();
    expect(savedPresets()).toBe(before);
    savePreset('A', state());
    expect(savedPresets()).not.toBe(before);
  });

  it('follow what another tab saves', async () => {
    const { onSavedPresets, savedPresets } = await load();
    const seen = vi.fn();
    onSavedPresets(seen);
    expect(savedPresets()).toEqual([]);
    stored.set(KEY, JSON.stringify([{ name: 'There', state: state() }]));
    tab.dispatchEvent(Object.assign(new Event('storage'), { key: 'something else' }));
    expect(seen).not.toHaveBeenCalled();
    tab.dispatchEvent(Object.assign(new Event('storage'), { key: KEY }));
    expect(seen).toHaveBeenCalledOnce();
    expect(savedPresets().map((p) => p.name)).toEqual(['There']);
  });

  it('stay listed, and say so, when the browser will not store them', async () => {
    const { savedPresets, savePreset } = await load();
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {
        throw new Error('full');
      },
    });
    expect(savePreset('A', state())).toBe(false);
    expect(savedPresets().map((p) => p.name)).toEqual(['A']);
  });

  it('open from what an older lab stored', async () => {
    const old = [
      { name: 'Mine', state: { preset: 'saved:Mine', design: { version: 1, turns: 2, samples: 900, blocks: [{ kind: 'arm', params: { radius: 0.4 } }] }, view: { style: 'ink', elevation: 40 } } },
      { name: 'Broken', state: {} },
    ];
    stored.set(KEY, JSON.stringify(old));
    const { savedPresets } = await load();
    expect(savedPresets().map((p) => p.name)).toEqual(['Mine']);
    expect(presetFor('saved:Mine', savedPresets())).toMatchObject({
      design: { version: 2, turns: 2, samples: 900, blocks: [{ kind: 'arm', params: { radius: 0.4 } }] },
      view: { ...DEFAULT_VIEW, style: 'ink', elevation: 40 },
    });
  });
});

const file = (design: unknown) => JSON.stringify({ agnew: 1, name: 'Shared', design });

describe('parsePresetFile', () => {
  it('says what a file’s design left out', () => {
    const p = parsePresetFile(file({ blocks: [{ kind: 'arm' }, { kind: 'nope' }] }));
    expect(p.state.design.blocks).toHaveLength(1);
    expect(p.notice).toBe('Left out of the file, which this agnew can’t read: block “nope”.');
  });

  it('says nothing when the file loads whole', () => {
    expect(parsePresetFile(file({ blocks: [{ kind: 'arm' }] })).notice).toBe('');
  });

  it('names the version it refuses', () => {
    expect(() => parsePresetFile(file({ version: 3, blocks: [] }))).toThrow(
      'That file’s design can’t be read here: a version 3 design.',
    );
  });
});
