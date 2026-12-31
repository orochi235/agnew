// Saving presets, and exporting pictures and video.

import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { fail, labPage } from './page.mjs';

export function savingSteps(step, { page, url }) {
  const { autoRotateOff, selects, blockCards, pngDiff } = labPage(page);

  step('saves a preset in the browser, keeps it across reloads, and deletes it', async () => {
    const n = await blockCards().count();
    await page.getByLabel('Preset name').fill('Smoke test');
    await page.getByRole('button', { name: 'Save preset' }).click();
    const option = selects().nth(0).locator('option', { hasText: 'Smoke test (saved)' });
    if ((await option.count()) !== 1) fail('saved preset missing from the dropdown');
    await selects().nth(0).selectOption('Torus knot');
    if ((await blockCards().count()) !== 1) fail('built-in preset did not load');
    await page.goto('about:blank');
    await page.goto(url);
    await page.waitForTimeout(800);
    await selects().nth(0).selectOption('saved:Smoke test');
    if ((await blockCards().count()) !== n) fail(`saved preset reloaded with ${await blockCards().count()} blocks, not ${n}`);
    if ((await page.getByLabel('Preset name').inputValue()) !== 'Smoke test') fail('name field not filled from preset');
    await page.getByRole('button', { name: 'Delete' }).click();
    if ((await option.count()) !== 0) fail('deleted preset still listed');
  });

  step('saves a preset file and loads it back', async () => {
    const n = await blockCards().count();
    const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save file' }).click()]);
    if (!dl.suggestedFilename().endsWith('.agnew.json')) fail(`bad file name ${dl.suggestedFilename()}`);
    const file = await dl.path();
    await selects().nth(0).selectOption('Torus knot');
    await page.locator('input[type=file]').setInputFiles(file);
    await page.waitForTimeout(300);
    if ((await blockCards().count()) !== n) fail('file did not restore the stack');
    if (!(await page.getByRole('status').textContent()).startsWith('Loaded')) fail('no load confirmation');
    await page.locator('input[type=file]').setInputFiles({ name: 'junk.json', mimeType: 'application/json', buffer: Buffer.from('{"nope":1}') });
    await page.waitForTimeout(300);
    if (!(await page.getByRole('status').textContent()).includes('no agnew design')) fail('bad file not reported');
    if ((await blockCards().count()) !== n) fail('bad file changed the stack');
  });

  /** Download a PNG export at `k`× and return its bytes. */
  async function exportPNG(k) {
    const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: `PNG ${k}×` }).click()]);
    if (!dl.suggestedFilename().endsWith(`@${k}x.png`)) fail(`bad PNG name ${dl.suggestedFilename()}`);
    const bytes = readFileSync(await dl.path());
    if (process.env.SMOKE_KEEP) writeFileSync(`${process.env.SMOKE_KEEP}/export@${k}x.png`, bytes);
    return bytes;
  }

  step('exports PNGs that match the screen at every scale', async () => {
    await autoRotateOff();
    await page.getByRole('checkbox', { name: 'Trace' }).uncheck();
    await page.getByRole('checkbox', { name: 'Mechanism' }).uncheck();
    await page.waitForTimeout(1500);
    const box = await page.locator('.ag-viewport').boundingBox();
    const one = await exportPNG(1);
    for (const k of [2, 4]) {
      const big = await exportPNG(k);
      const w = big.readUInt32BE(16);
      const h = big.readUInt32BE(20);
      // A box laid out at a fractional size rounds to whole device pixels
      // before the export scales them, so it may be a device pixel off, times k.
      if (Math.abs(w - box.width * 2 * k) > k || Math.abs(h - box.height * 2 * k) > k) {
        fail(`${k}×: PNG is ${w}x${h}, expected ${k}× the ${box.width}x${box.height} framed picture at 2 device pixels`);
      }
      const d = await pngDiff(one, big);
      if (d > 3) fail(`${k}×: scaled down it differs from 1× by ${d.toFixed(2)}/255 — blank, or lines/bloom not scale-invariant`);
    }
  });

  step('records a video', async () => {
    await page.locator('.ag-inline input').fill('2');
    const [dl] = await Promise.all([
      page.waitForEvent('download', { timeout: 15000 }),
      page.getByRole('button', { name: 'Record video' }).click(),
    ]);
    if (!dl.suggestedFilename().endsWith('.webm')) fail(`bad video name ${dl.suggestedFilename()}`);
    const bytes = statSync(await dl.path()).size;
    if (bytes < 20_000) fail(`video is only ${bytes} bytes`);
  });
}
