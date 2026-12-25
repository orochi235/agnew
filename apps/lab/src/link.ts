import { hashLink, jsonCodec, type LinkRead, type LinkSpec } from '@weasel-js/labkit/link';
import { PRESETS } from 'agnew';
import { DEFAULT_VIEW } from 'agnew/three';
import { droppedNotice, type LabState, restore, snapshot } from './state';

/** How the lab writes its state into a link. Version 0 is a link from before links were versioned: the
 *  same JSON. A design carries a version of its own, which `restore` reads here as it does in a file. */
export const LINK: LinkSpec<LabState> = {
  version: 1,
  codec: { pack: (state) => jsonCodec.pack(snapshot(state)), unpack: jsonCodec.unpack },
  migrate: (value) => value,
  clean: (value, dropped) => {
    const state = restore(value, dropped);
    if (!state && dropped.length === 0) dropped.push('no design in it');
    return state;
  },
};

/** An `#s=<base64url>` hash, from before labkit's links, as the version-0 link it is; any other as it stands. */
export const upgraded = (hash: string): string => hash.replace(/^#s=([A-Za-z0-9_-]+)$/, '#$1');

/** Rewrites an old hash in place so labkit reads it. `replaceState` fires no `hashchange`, so the
 *  listener's own rewrite does not loop. */
function upgradeOldHash(): void {
  const hash = upgraded(location.hash);
  if (hash !== location.hash) history.replaceState(null, '', hash);
}

if (typeof window !== 'undefined') {
  upgradeOldHash();
  // Added at import, before the lab mounts, so it runs ahead of useHashLink's own listener.
  window.addEventListener('hashchange', upgradeOldHash);
}

export function initialState(): LabState {
  const read = hashLink(LINK);
  if (read?.ok) return read.value;
  const p = PRESETS[0];
  return { preset: p.name, design: p.design(), view: DEFAULT_VIEW };
}

/** A sentence on what a link left out, or why it was not opened. */
export function linkNotice(read: LinkRead<LabState>): string {
  if (read.ok) return droppedNotice('this link', read.dropped);
  if (read.fault === 'newer') return 'This link was made by a newer agnew, so it wasn’t opened.';
  // A malformed link's phrase is labkit's own, and says no more than the sentence does.
  const why = read.fault === 'refused' ? ` (${read.dropped.join(', ')})` : '';
  return `This link’s design couldn’t be read${why}, so it wasn’t opened.`;
}
