import { type Design, PRESETS, presetByName } from 'agnew';
import type { ViewSettings } from 'agnew/three';
import type { SavedPreset } from './saved';

/** Built-in presets are addressed by name; saved ones by this prefix plus theirs. */
const SAVED_PREFIX = 'saved:';

/** The value that stands for the preset saved as `name`, in a picker, a link, or a morph. */
export const savedValue = (name: string): string => SAVED_PREFIX + name;

/** The name a saved preset's value stands for, or null when it is not a saved preset's. */
export const savedName = (value: string): string | null =>
  value.startsWith(SAVED_PREFIX) ? value.slice(SAVED_PREFIX.length) : null;

/** What to call the preset `value` stands for. */
export const presetLabel = (value: string): string => savedName(value) ?? value;

export interface PresetOption {
  value: string;
  label: string;
}

/** Every preset there is to pick, built-in ones first. */
export const presetOptions = (saved: readonly SavedPreset[]): PresetOption[] => [
  ...PRESETS.map((p) => ({ value: p.name, label: p.name })),
  ...saved.map((p) => ({ value: savedValue(p.name), label: `${p.name} (saved)` })),
];

/** What picking `value` loads: a built-in preset is a design alone, a saved one a look too. Null when there is none. */
export function presetFor(value: string, saved: readonly SavedPreset[]): { design: Design; view?: ViewSettings } | null {
  const name = savedName(value);
  if (name === null) {
    const p = presetByName(value);
    return p ? { design: p.design() } : null;
  }
  const p = saved.find((x) => x.name === name);
  return p ? { design: p.state.design, view: p.state.view } : null;
}
