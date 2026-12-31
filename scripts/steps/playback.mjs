// States opened from a link: GPU lines against CPU ones, motion, and the transport.

import { PRESETS } from '../../packages/agnew/dist/index.js';
import { DEFAULT_VIEW } from '../../packages/agnew/dist/three/index.js';
import { labHash, openLab, stateIn } from '../lib/lab.mjs';
import { fail, labPage, PICTURE_SPOT } from './page.mjs';

export function playbackSteps(step, { page, url }) {
  const { hash, pngDiff } = labPage(page);

  /** Load a design and view straight from the URL, with nothing carried over. */
  const open = (preset, design, view) => openLab(page, url, labHash({ preset, design, view }));

  step('draws GPU lines that match the CPU ones, for every preset and a morph', async () => {
    const still = { ...DEFAULT_VIEW, autoRotate: 'off', bloom: 0 };
    const knot = PRESETS.find((x) => x.name === 'Torus knot').design();
    const morph = { ...knot, morph: { to: PRESETS.find((x) => x.name === 'Harmonograph').design(), weight: 0.4 } };
    const cases = [...PRESETS.map((p) => [p.name, p.design()]), ['morph', morph]];
    for (const [i, [name, d]] of cases.entries()) {
      const shots = [];
      for (const gpu of [false, true]) {
        await open(name, d, { ...still, gpu });
        await page.waitForTimeout(900);
        shots.push(await page.locator('.ag-canvas').screenshot());
      }
      const diff = await pngDiff(shots[0], shots[1]);
      console.log(`  ${i + 1}/${cases.length} ${name}: ${diff.toFixed(2)}`);
      if (diff > 1.5) fail(`${name}: GPU lines differ from CPU ones by ${diff.toFixed(2)} per channel`);
    }
  });

  step('moves a curve that has a motion, in every style, and holds it while paused', async () => {
    const design = PRESETS.find((x) => x.name === 'Torus knot').design();
    design.loop = 4;
    design.blocks[0].motion = { r: { kind: 'wave', shape: 'sine', cycles: 1, depth: 0.2, phase: 0 } };
    const canvas = page.locator('.ag-canvas');
    for (const style of ['neon', 'tube']) {
      await open('', design, { ...DEFAULT_VIEW, style, autoRotate: 'off' });
      await page.waitForTimeout(900);
      const a = await canvas.screenshot();
      await page.waitForTimeout(700);
      const b = await canvas.screenshot();
      if ((await pngDiff(a, b)) < 0.3) fail(`${style}: the moving curve did not change`);
      await page.getByRole('button', { name: 'Pause' }).click();
      await page.waitForTimeout(300);
      const c = await canvas.screenshot();
      await page.waitForTimeout(600);
      const d = await canvas.screenshot();
      if ((await pngDiff(c, d)) > 0.05) fail(`${style}: the curve kept moving while paused`);
    }
  });

  step('pauses, scrubs, and stops auto-rotating once the view is grabbed', async () => {
    const design = PRESETS.find((x) => x.name === 'Gear train').design();
    const view = { ...DEFAULT_VIEW, autoRotate: 'orbit', layers: { curve: true, trace: true, mechanism: true } };
    await open('Gear train', design, view);
    await page.waitForTimeout(1500);
    const canvas = page.locator('.ag-canvas');

    await page.getByRole('button', { name: 'Pause' }).click();
    await page.waitForTimeout(300);
    const a = await canvas.screenshot();
    await page.waitForTimeout(800);
    const b = await canvas.screenshot();
    if ((await pngDiff(a, b)) > 0.05) fail('picture kept changing while paused');

    const scrub = page.getByRole('slider', { name: 'Position' });
    await scrub.focus();
    await page.keyboard.press('Home');
    await page.waitForTimeout(300);
    const c = await canvas.screenshot();
    if ((await pngDiff(b, c)) < 0.05) fail('scrubbing did not move the pen');
    const at = await scrub.getAttribute('aria-valuenow');
    await page.waitForTimeout(500);
    const held = await scrub.getAttribute('aria-valuenow');
    if (held !== at) fail(`scrubber drifted from ${at} to ${held} while paused`);

    await canvas.click(PICTURE_SPOT);
    await page.keyboard.press('Space');
    if (!(await page.getByRole('button', { name: 'Pause' }).isVisible())) fail('Space did not resume');

    const box = await canvas.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 80, box.y + box.height / 2 + 20, { steps: 5 });
    await page.mouse.up();
    await page.waitForTimeout(400);
    if (stateIn(await hash()).view.autoRotate !== 'off') fail('grabbing the view left auto-rotate on');
  });
}
