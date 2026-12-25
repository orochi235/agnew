import { packLink, unpackLink } from '@weasel-js/labkit/link';
import { BLOCK_KINDS, PRESETS } from 'agnew';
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

/** A link written before block params were weasel's `ParamShape`: one block of each kind, some params on `'auto'`. */
const EVERY_BLOCK =
  '#1.eyJwcmVzZXQiOiJldmVyeSBibG9jayIsImRlc2lnbiI6eyJ2ZXJzaW9uIjoyLCJibG9ja3MiOlt7ImtpbmQiOiJhcm0iLCJlbmFibGVkIjp0cnVlLCJwYXJhbXMiOnsicmFkaXVzIjowLjMxLCJmcmVxIjozLCJwaGFzZSI6MCwidGlsdFgiOjAsInRpbHRZIjowfSwibW90aW9uIjp7InBoYXNlIjp7ImtpbmQiOiJ3YXZlIiwic2hhcGUiOiJzaW5lIiwiY3ljbGVzIjoyLCJkZXB0aCI6MjAsInBoYXNlIjowfX19LHsia2luZCI6InBlbmR1bHVtIiwiZW5hYmxlZCI6dHJ1ZSwicGFyYW1zIjp7ImF4aXMiOiJ6IiwiYW1wbGl0dWRlIjowLjYsImZyZXEiOjIsInBoYXNlIjowLCJkYW1waW5nIjowfX0seyJraW5kIjoidG9ydXNLbm90IiwiZW5hYmxlZCI6dHJ1ZSwicGFyYW1zIjp7InAiOjcsInEiOjE3LCJSIjowLjcsInIiOjAuMywicGhhc2UiOjAsInVucm9sbFUiOjAsInVucm9sbFYiOjB9fSx7ImtpbmQiOiJ3cmFwU3BoZXJlIiwiZW5hYmxlZCI6dHJ1ZSwicGFyYW1zIjp7InJhZGl1cyI6MSwid3JhcCI6MS40fX0seyJraW5kIjoid3JhcFRvcnVzIiwiZW5hYmxlZCI6dHJ1ZSwicGFyYW1zIjp7IlIiOjAuNzUsInIiOjAuMywidVNjYWxlIjoxLCJ2U2NhbGUiOjMuMTQsInVEcmlmdCI6MSwidkRyaWZ0IjowLCJ1bnJvbGxVIjowLCJ1bnJvbGxWIjowfX0seyJraW5kIjoidG9ydXNQYXRjaCIsImVuYWJsZWQiOnRydWUsInBhcmFtcyI6eyJSIjowLjksInIiOiJhdXRvIiwidTAiOi05MCwidjAiOi0xODAsInUxIjo5MCwidjEiOjE4MCwidHVybiI6MCwiYXNwZWN0IjoiYXV0byJ9fSx7ImtpbmQiOiJkZWNheSIsImVuYWJsZWQiOnRydWUsInBhcmFtcyI6eyJyYXRlIjowLjA1fX0seyJraW5kIjoicHJlY2VzcyIsImVuYWJsZWQiOnRydWUsInBhcmFtcyI6eyJheGlzIjoieSIsInJhdGUiOjN9fSx7ImtpbmQiOiJzY2FsZSIsImVuYWJsZWQiOnRydWUsInBhcmFtcyI6eyJ4IjoxLCJ5IjoxLCJ6IjoxfX1dLCJ0dXJucyI6MTIsInNhbXBsZXMiOiJhdXRvIiwibG9vcCI6MTIsInBhc3NlcyI6MX0sInZpZXciOnsic3R5bGUiOiJuZW9uIiwicGFsZXR0ZSI6ImF1cm9yYSIsImJhY2tncm91bmQiOiIjMDUwNjBhIiwibGluZVdpZHRoIjoiYXV0byIsImxpbmVPcGFjaXR5IjoiYXV0byIsInR1YmVSYWRpdXMiOjAuMDEyLCJyaWJib25XaWR0aCI6MC4wMzUsInJpYmJvblR3aXN0Ijo0MCwiYmxvb20iOiJhdXRvIiwibGF5ZXJzIjp7ImN1cnZlIjp0cnVlLCJ0cmFjZSI6ZmFsc2UsIm1lY2hhbmlzbSI6ZmFsc2V9LCJncHUiOnRydWUsImF1dG9Sb3RhdGUiOiJvcmJpdCIsImZpdCI6Im9yYml0IiwiYXppbXV0aCI6MTksImVsZXZhdGlvbiI6MTUsInNoYXBlIjoiZnJlZSIsInJhdGlvVyI6MzAsInJhdGlvSCI6MSwic3RyZXRjaCI6ZmFsc2UsImh1ZSI6MCwiZmlsdGVyIjoibm9uZSJ9fQ';

describe('a link from before params were a ParamShape', () => {
  it('opens whole, and is written again as it was', () => {
    const read = reading(EVERY_BLOCK);
    expect(read).toMatchObject({ ok: true, dropped: [] });
    if (!read.ok) return;
    const { blocks } = read.value.design;
    expect(blocks.map((b) => b.kind)).toEqual(BLOCK_KINDS.map((k) => k.kind));
    expect(blocks[0].params).toEqual({ radius: 0.31, freq: 3, phase: 0, tiltX: 0, tiltY: 0 });
    expect(blocks[0].motion).toEqual({ phase: { kind: 'wave', shape: 'sine', cycles: 2, depth: 20, phase: 0 } });
    expect(blocks[1].params.axis).toBe('z');
    expect(blocks[5].params).toMatchObject({ R: 0.9, r: 'auto', u0: -90, aspect: 'auto' });
    expect(`#${packLink(read.value, LINK)}`).toBe(EVERY_BLOCK);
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
