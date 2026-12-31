// Turning, framing, and flying the camera.

import { stateIn } from '../lib/lab.mjs';
import { fail, labPage, PICTURE_SPOT } from './page.mjs';

export function cameraSteps(step, { page }) {
  const { frameBox, autoRotateOff, hash } = labPage(page);

  step('turns the camera from the Elevation slider, and a drag writes the angle back', async () => {
    const angle = async () => {
      const v = stateIn(await hash()).view;
      return { azimuth: v.azimuth, elevation: v.elevation };
    };
    await autoRotateOff();
    await page.waitForTimeout(800);
    const start = await angle();
    const before = await page.screenshot({ clip: await frameBox() });
    const slider = page.getByRole('slider', { name: 'Elevation' });
    await slider.focus();
    for (let i = 0; i < 10; i++) await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(800);
    if ((await angle()).elevation === start.elevation) fail('Elevation slider did not reach the URL');
    const after = await page.screenshot({ clip: await frameBox() });
    if (before.equals(after)) fail('Elevation slider did not move the camera');

    const box = await frameBox();
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    const turned = await angle();
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx + 120, cy, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(800);
    if ((await angle()).azimuth === turned.azimuth) fail('dragging the view did not write its azimuth to the URL');
  });

  step('frames a shape, aims from a camera preset, and flies with the keyboard', async () => {
    const shape = page.locator('select:has(option[value="banner"])');
    await shape.selectOption('banner');
    await page.waitForTimeout(800);
    if (!(await page.locator('.ag-shape').isVisible())) fail('no outline for the banner shape');
    const v = stateIn(await hash()).view;
    if (v.shape !== 'banner' || v.fit !== 'tight' || v.stretch || v.ratioW !== 8) fail(`picking a shape left ${JSON.stringify(v)}`);
    await page.getByRole('button', { name: 'Raking' }).click();
    await page.waitForTimeout(800);
    if (stateIn(await hash()).view.elevation !== 35) fail('Raking preset did not set the angle');
    await page.locator('.ag-canvas').click(PICTURE_SPOT);
    const before = await page.screenshot({ clip: await frameBox() });
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(400);
    await page.keyboard.up('KeyW');
    await page.waitForTimeout(300);
    const after = await page.screenshot({ clip: await frameBox() });
    if (before.equals(after)) fail('holding W did not move the camera');
    await shape.selectOption('free');
    await page.waitForTimeout(500);
  });
}
