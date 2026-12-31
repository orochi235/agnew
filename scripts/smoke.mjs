#!/usr/bin/env node
// Drives the lab like a person would and fails on anything broken: the canvas
// draws, presets and styles switch, layers toggle, blocks add and remove,
// undo steps back, the URL keeps the state, and both exports download. Needs
// the dev server and a built library (`npm run smoke` builds it).
//
//   node scripts/smoke.mjs [--url http://localhost:5190] [--only <text>]...
//
// --only runs just the steps whose names contain the text, after the first,
// which loads the lab.

import { parseArgs } from 'node:util';
import { LAB_URL, launchBrowser, watchErrors } from './lib/lab.mjs';
import { cameraSteps } from './steps/camera.mjs';
import { drawingSteps } from './steps/drawing.mjs';
import { editingSteps } from './steps/editing.mjs';
import { playbackSteps } from './steps/playback.mjs';
import { savingSteps } from './steps/saving.mjs';

const { values } = parseArgs({
  options: { url: { type: 'string', default: LAB_URL }, only: { type: 'string', multiple: true } },
});

const browser = await launchBrowser();
// Retina scale: large exports only fail when device pixels multiply the size.
const page = await browser.newPage({
  viewport: { width: 1280, height: 800 },
  deviceScaleFactor: 2,
  acceptDownloads: true,
});
const errors = [];
watchErrors(page, errors);

const steps = [];
const step = (name, fn) => steps.push([name, fn]);
// In this order: each step starts from what the one before it left on the page.
for (const area of [drawingSteps, editingSteps, cameraSteps, playbackSteps, savingSteps]) area(step, { page, url: values.url });

const chosen = values.only ? steps.filter(([name], i) => i === 0 || values.only.some((t) => name.includes(t))) : steps;
let failed = 0;
for (const [i, [name, fn]] of chosen.entries()) {
  try {
    await fn();
    console.log(`${String(i + 1).padStart(2)}/${chosen.length} ok    ${name}`);
  } catch (e) {
    failed++;
    console.log(`${String(i + 1).padStart(2)}/${chosen.length} FAIL  ${name}: ${e.message}`);
  }
}
if (errors.length) {
  failed++;
  console.log(`page errors:\n  ${[...new Set(errors)].join('\n  ')}`);
}
await browser.close();
process.exitCode = failed ? 1 : 0;
