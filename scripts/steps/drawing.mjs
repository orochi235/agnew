// Picking what is drawn: presets, styles, filters, and layers.

import { fail, labPage } from './page.mjs';

export function drawingSteps(step, { page, url }) {
  const { inked, hash, selects, blockCards } = labPage(page);

  step('loads and draws', async () => {
    await page.goto(url);
    await page.waitForSelector('.ag-canvas');
    await page.waitForTimeout(1200);
    const f = await inked();
    if (f < 0.01) fail(`canvas looks blank (${(f * 100).toFixed(1)}% inked)`);
  });

  step('switches preset', async () => {
    const before = await hash();
    await selects().nth(0).selectOption('Harmonograph');
    await page.waitForTimeout(800);
    if ((await blockCards().count()) !== 4) fail(`expected 4 pendulum cards, got ${await blockCards().count()}`);
    if ((await hash()) === before) fail('URL hash did not change');
  });

  step('switches every style and still draws', async () => {
    for (const style of ['tube', 'ribbon', 'ink', 'neon']) {
      await selects().nth(1).selectOption(style);
      await page.waitForTimeout(900);
      const f = await inked();
      if (f < 0.01) fail(`${style}: canvas looks blank`);
    }
  });

  step('draws through a hue shift and every color filter', async () => {
    const filter = page.locator('select:has(option[value="sepia"])');
    const hue = page.getByRole('slider', { name: 'Hue' });
    await hue.focus();
    for (let i = 0; i < 40; i++) await page.keyboard.press('ArrowRight');
    for (const f of ['grayscale', 'sepia', 'invert', 'duotone', 'none']) {
      await filter.selectOption(f);
      await page.waitForTimeout(500);
      if ((await inked()) < 0.01) fail(`${f}: canvas looks blank`);
    }
    for (let i = 0; i < 40; i++) await page.keyboard.press('ArrowLeft');
  });

  step('toggles trace and mechanism layers', async () => {
    await page.getByRole('checkbox', { name: 'Trace' }).check();
    await page.getByRole('checkbox', { name: 'Mechanism' }).check();
    await page.waitForTimeout(1500);
    if ((await inked()) < 0.005) fail('canvas blank with trace + mechanism');
    await page.getByRole('checkbox', { name: 'Curve' }).uncheck();
    await page.waitForTimeout(500);
    await page.getByRole('checkbox', { name: 'Curve' }).check();
  });
}
