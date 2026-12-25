import { packLink, unpackLink } from '@weasel-js/labkit/link';
import { PRESETS } from 'agnew';
import { DEFAULT_VIEW } from 'agnew/three';
import { describe, expect, it } from 'vitest';
import { LINK, linkNotice, upgraded } from './link';
import { type LabState, snapshot } from './state';

const states: LabState[] = PRESETS.map((p) => ({ preset: p.name, design: p.design(), view: { ...DEFAULT_VIEW, elevation: 35 } }));
/** A link as the lab wrote it before labkit's: `#s=` and the state's JSON as base64url. */
const oldHash = (v: unknown) => `#s=${Buffer.from(JSON.stringify(v)).toString('base64url')}`;
const reading = (hash: string) => unpackLink(upgraded(hash), LINK)!;

describe('a link', () => {
  it.each(states.map((s) => [s.preset, s] as const))('carries %s whole, whichever lab wrote it', (_, state) => {
    for (const [version, hash] of [`#${packLink(state, LINK)}`, oldHash(snapshot(state))].entries()) {
      const read = reading(hash);
      expect(read).toMatchObject({ ok: true, version: 1 - version, dropped: [] });
      expect(read.ok && snapshot(read.value)).toEqual(snapshot(state));
    }
  });

  it('carries no block ids, so the same design is the same link', () => {
    const p = PRESETS[0];
    expect(packLink({ ...states[0], design: p.design() }, LINK)).toBe(packLink({ ...states[0], design: p.design() }, LINK));
  });
});

describe('linkNotice', () => {
  it('names what a link left out', () => {
    const read = reading(oldHash({ design: { blocks: [{ kind: 'arm' }, { kind: 'nope' }] } }));
    expect(linkNotice(read)).toBe('Left out of this link, which this agnew can’t read: block “nope”.');
  });

  it('says why a link was not opened', () => {
    expect(linkNotice(reading(oldHash({ design: { version: 3, blocks: [] } })))).toBe(
      'This link’s design couldn’t be read (a version 3 design), so it wasn’t opened.',
    );
    expect(linkNotice(reading(oldHash({ preset: 'x' })))).toBe('This link’s design couldn’t be read (no design in it), so it wasn’t opened.');
    expect(linkNotice(reading('#s=bm90IGpzb24'))).toBe('This link’s design couldn’t be read, so it wasn’t opened.');
    const newer = packLink(states[0], { ...LINK, version: LINK.version + 1 });
    expect(linkNotice(reading(`#${newer}`))).toBe('This link was made by a newer agnew, so it wasn’t opened.');
  });
});

describe('upgraded', () => {
  it('leaves every other hash alone', () => {
    for (const hash of ['', '#', '#s=', '#s=a+b', `#${packLink(states[0], LINK)}`]) expect(upgraded(hash)).toBe(hash);
  });
});
