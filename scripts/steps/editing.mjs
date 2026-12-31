// Editing the block stack, undoing it, and the URL that keeps it.

import { fail, labPage } from './page.mjs';

export function editingSteps(step, { page }) {
  const { hash, blockCards, openFirstCard } = labPage(page);

  step('adds, disables and removes a block', async () => {
    const n = await blockCards().count();
    await page.locator('.ag-add select').selectOption('precess');
    await page.getByRole('button', { name: 'Add block' }).click();
    if ((await blockCards().count()) !== n + 1) fail('block was not added');
    if (!(await page.locator('.ag-badge').isVisible())) fail('custom badge missing after edit');
    const run = page.getByRole('switch', { name: 'Run Precess' });
    // The switch's input sits under its drawn track, which takes the click.
    await run.click({ force: true });
    if (await run.isChecked()) fail('switch did not turn the block off');
    await page.getByRole('button', { name: 'Remove Precess' }).click();
    if ((await blockCards().count()) !== n) fail('block was not removed');
  });

  step('edits a block parameter from its slider', async () => {
    const before = await hash();
    await openFirstCard();
    const slider = page.locator('.ag-stack__list').getByRole('slider').first();
    await slider.focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(500);
    if ((await hash()) === before) fail('slider edit did not reach the URL');
  });

  step('undoes a slider drag as one step, and redoes it', async () => {
    const before = await hash();
    await openFirstCard();
    const slider = page.locator('.ag-stack__list').getByRole('slider').first();
    await slider.focus();
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(700);
    const after = await hash();
    if (after === before) fail('slider edit did not reach the URL');
    await page.evaluate(() => document.activeElement.blur());
    await page.keyboard.press('ControlOrMeta+z');
    await page.waitForTimeout(500);
    if ((await hash()) !== before) fail('Mod+Z did not undo the whole drag');
    await page.getByRole('button', { name: 'Redo', exact: true }).click();
    await page.waitForTimeout(500);
    if ((await hash()) !== after) fail('Redo did not restore the drag');
  });

  step('restores state from the URL', async () => {
    const url = page.url();
    await page.goto('about:blank');
    await page.goto(url);
    await page.waitForTimeout(1000);
    if ((await blockCards().count()) !== 4) fail('reload lost the stack');
    if (!(await page.locator('.ag-badge').isVisible())) fail('reload lost the custom state');
  });
}
