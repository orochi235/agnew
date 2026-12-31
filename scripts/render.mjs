#!/usr/bin/env node
// Renders named looks from a module to PNGs, one per look, through the lab's
// ?bare mode. A looks module exports `LOOKS`: [{ name, width, height, design,
// view }], width and height in CSS pixels (rendered at 2×). Needs the lab dev
// server running and `npm run build -w agnew`.
//
//   node scripts/render.mjs scripts/looks/guilloche.mjs [--out renders/guilloche] [--url ...] [--only <pattern>]

import { mkdirSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import { fileSlug, LAB_URL, labHash, launchBrowser, openLab, reportErrors, watchErrors } from './lib/lab.mjs';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    url: { type: 'string', default: LAB_URL },
    out: { type: 'string' },
    only: { type: 'string', default: '' },
  },
});
const file = positionals[0];
if (!file) throw new Error('usage: render.mjs <looks module> [--out dir]');
const { LOOKS } = await import(pathToFileURL(resolve(file)).href);
const out = values.out ?? join('renders', basename(file, '.mjs'));
const only = new RegExp(values.only, 'i');
const selected = LOOKS.filter((l) => only.test(l.name));
mkdirSync(out, { recursive: true });
console.log(`onto: plan ${selected.length} renders`);

const browser = await launchBrowser();
const errors = [];
let i = 0;
for (const look of selected) {
  i += 1;
  const page = await browser.newPage({ viewport: { width: look.width, height: look.height }, deviceScaleFactor: 2 });
  watchErrors(page, errors);
  await openLab(page, values.url, labHash({ design: look.design, view: look.view }), { bare: true });
  await page.waitForTimeout(2500);
  const path = join(out, `${fileSlug(look.name)}.png`);
  await page.locator('.ag-canvas').screenshot({ path });
  await page.close();
  console.log(`${String(i).padStart(2)}/${selected.length} ${path}`);
  console.log(`onto: progress ${i}/${selected.length}`);
}
await browser.close();
reportErrors(errors);
