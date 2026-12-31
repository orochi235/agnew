import { useSyncExternalStore } from 'react';
import { droppedNotice, type LabState, restore, snapshot } from '../state';
import { savedValue } from './options';

const KEY = 'agnew.presets';

export interface SavedPreset {
  name: string;
  state: LabState;
}

function read(): SavedPreset[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    if (!Array.isArray(raw)) return [];
    const out: SavedPreset[] = [];
    for (const item of raw) {
      const state = restore(item?.state);
      if (typeof item?.name === 'string' && state) out.push({ name: item.name, state });
    }
    return out;
  } catch {
    return [];
  }
}

function write(presets: readonly SavedPreset[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(presets.map((p) => ({ name: p.name, state: snapshot(p.state) }))));
    return true;
  } catch {
    return false;
  }
}

let list: readonly SavedPreset[] | null = null;
const listeners = new Set<() => void>();

function set(next: readonly SavedPreset[]) {
  list = next;
  for (const listener of listeners) listener();
}

if (typeof window !== 'undefined') {
  // Fires for another tab's writes only; a null key is the whole storage cleared.
  window.addEventListener('storage', (e) => {
    if (e.key === KEY || e.key === null) set(read());
  });
}

/** The presets saved in this browser, by name. The same array until one is saved or removed. */
export const savedPresets = (): readonly SavedPreset[] => (list ??= read());

/** Runs `listener` whenever `savedPresets` changes; returns how to stop it. */
export function onSavedPresets(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** `savedPresets`, for a component to follow. */
export const useSavedPresets = () => useSyncExternalStore(onSavedPresets, savedPresets);

/** Saves `state` under `name`, in place of any preset already there. False when the browser would not store it,
 *  which leaves it listed until the page reloads. */
export function savePreset(name: string, state: LabState): boolean {
  const next = [...read().filter((p) => p.name !== name), { name, state: { ...state, preset: savedValue(name) } }];
  next.sort((a, b) => a.name.localeCompare(b.name));
  const ok = write(next);
  set(next);
  return ok;
}

export function removePreset(name: string) {
  const next = read().filter((p) => p.name !== name);
  write(next);
  set(next);
}

/** A preset as a downloadable JSON file. */
export function presetFile(name: string, state: LabState): Blob {
  return new Blob([JSON.stringify({ agnew: 1, name, ...(snapshot(state) as object) }, null, 2)], {
    type: 'application/json',
  });
}

/** A preset from a file's text, and a sentence on anything it left out; throws
 *  with a readable message when it is not one. */
export function parsePresetFile(text: string): { name: string; state: LabState; notice: string } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('That file is not JSON.');
  }
  const dropped: string[] = [];
  const state = restore(raw, dropped);
  if (!state) {
    throw new Error(
      dropped.length > 0 ? `That file’s design can’t be read here: ${dropped.join(', ')}.` : 'That file has no agnew design in it.',
    );
  }
  const name = typeof (raw as { name?: unknown }).name === 'string' ? (raw as { name: string }).name : 'Imported';
  return { name, state, notice: droppedNotice('the file', dropped) };
}
