// Driving the lab from a script: a browser, the page errors it hits, and links that open the lab on a state.

import { packLink, unpackLink } from '@weasel-js/labkit/link';
import { chromium } from 'playwright-core';
import { portableDesign } from '../../packages/agnew/dist/index.js';
import { DEFAULT_VIEW, STYLE_DEFAULTS } from '../../packages/agnew/dist/three/index.js';

/** Where `npm run dev` serves the lab. */
export const LAB_URL = 'http://localhost:5190';

export const launchBrowser = () => chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal'] });

/** Adds whatever goes wrong on `page` to `errors`. */
export function watchErrors(page, errors) {
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
}

/** Prints each distinct error and fails the script, if there were any. */
export function reportErrors(errors) {
  if (!errors.length) return;
  console.error(`page errors:\n${[...new Set(errors)].join('\n')}`);
  process.exitCode = 1;
}

/** The version `apps/lab/src/link.ts` writes. */
const LINK = { version: 1 };

/** The hash that opens the lab on a state. */
export const labHash = ({ preset = '', design, view }) => `#${packLink({ preset, design: portableDesign(design), view }, LINK)}`;

/** The state a lab URL's hash holds. */
export function stateIn(hash) {
  const read = unpackLink(hash, LINK);
  if (!read?.ok) throw new Error(`not a lab link: ${hash.slice(0, 40)}`);
  return read.value;
}

/** Opens the lab at `url` afresh on `hash`, `bare` for the picture alone, and waits for its canvas. */
export async function openLab(page, url, hash, { bare = false } = {}) {
  await page.goto('about:blank');
  await page.goto(`${url}/${bare ? '?bare' : ''}${hash}`);
  await page.waitForSelector('.ag-canvas');
}

/** View settings for a still picture in `style`, as the lab sets them when it is picked, then `patch`. */
export const styledView = (style, patch = {}) => ({
  ...DEFAULT_VIEW,
  ...STYLE_DEFAULTS[style],
  style,
  autoRotate: 'off',
  ...patch,
  layers: { ...DEFAULT_VIEW.layers, ...patch.layers },
});

/** `name` as part of a file name. */
export const fileSlug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
