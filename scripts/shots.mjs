#!/usr/bin/env node
// Screenshots of the lab's canvas for every preset and style, for eyeballing
// changes. Needs the lab dev server running and `npm run build -w agnew`.
//
//   node scripts/shots.mjs [--url http://localhost:5190] [--out shots] [--only <substring>]

import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { PRESETS } from '../packages/agnew/dist/index.js';
import { STYLES } from '../packages/agnew/dist/three/index.js';
import { fileSlug, LAB_URL, labHash, launchBrowser, openLab, reportErrors, styledView, watchErrors } from './lib/lab.mjs';

const { values } = parseArgs({
  options: {
    url: { type: 'string', default: LAB_URL },
    out: { type: 'string', default: 'shots' },
    only: { type: 'string', default: '' },
  },
});

const naturalStyle = { torus: 'neon', harmonograph: 'neon', epicycles: 'tube', sphere: 'neon', combo: 'neon' };

const shots = [];
for (const p of PRESETS) {
  shots.push({ name: `preset-${p.name}`, preset: p, view: styledView(naturalStyle[p.family]) });
}
for (const name of ['Torus knot', 'Harmonograph', 'Gear train']) {
  const p = PRESETS.find((x) => x.name === name);
  for (const style of STYLES) shots.push({ name: `style-${style}-${name}`, preset: p, view: styledView(style) });
}
for (const name of ['Gear train', 'Globe rosette', 'Harmonograph on a torus']) {
  const p = PRESETS.find((x) => x.name === name);
  shots.push({
    name: `mechanism-${name}`,
    preset: p,
    wait: 4000,
    view: styledView('neon', { layers: { curve: true, trace: true, mechanism: true } }),
  });
}

const selected = shots.filter((s) => s.name.toLowerCase().includes(values.only.toLowerCase()));
mkdirSync(values.out, { recursive: true });
const browser = await launchBrowser();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
watchErrors(page, errors);

let i = 0;
for (const s of selected) {
  i += 1;
  await openLab(page, values.url, labHash({ preset: s.preset.name, design: s.preset.design(), view: s.view }));
  await page.waitForTimeout(s.wait ?? 1500);
  const file = join(values.out, `${fileSlug(s.name)}.png`);
  await page.locator('.ag-canvas').screenshot({ path: file });
  console.log(`${String(i).padStart(2)}/${selected.length} ${file}`);
}
await browser.close();
reportErrors(errors);
