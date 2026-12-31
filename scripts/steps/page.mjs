// What the smoke steps share: reading the lab's page, and working its controls.

export const fail = (msg) => {
  throw new Error(msg);
};

/** A click on the picture that lands on nothing over it: clear of the
 *  sidebar's resize seam along the canvas's left edge. */
export const PICTURE_SPOT = { position: { x: 40, y: 40 } };

/** The helpers for one page open on the lab. */
export function labPage(page) {
  /** The area the picture is composed for, less the transport bar over its
   *  bottom edge. */
  async function frameBox() {
    const b = await page.locator('.ag-viewport').boundingBox();
    // Inset, so the corner `inked` reads as ground is not the trial's border.
    return { x: b.x + 4, y: b.y + 4, width: b.width - 8, height: b.height - 74 };
  }

  /** Stop the view turning by itself, from the Look panel. */
  async function autoRotateOff() {
    // The picker is named by its value, then its label; a changed row also has "Reset Auto-rotate".
    await page.locator('button[aria-haspopup="listbox"]').and(page.getByRole('button', { name: /Auto-rotate$/ })).click();
    await page.getByRole('option', { name: 'Off', exact: true }).click();
  }

  /** Fraction of sampled pixels in that area differing from its corner pixel. */
  async function inked() {
    const shot = await page.screenshot({ clip: await frameBox() });
    return page.evaluate(async (b64) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const c = new OffscreenCanvas(img.width, img.height);
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, img.width, img.height).data;
      const [r0, g0, b0] = d;
      let hit = 0;
      let n = 0;
      for (let i = 0; i < d.length; i += 4 * 97) {
        n++;
        if (Math.abs(d[i] - r0) + Math.abs(d[i + 1] - g0) + Math.abs(d[i + 2] - b0) > 60) hit++;
      }
      return hit / n;
    }, shot.toString('base64'));
  }

  const hash = () => page.evaluate(() => location.hash);
  const selects = () => page.locator('.ag-panel select');
  /** One drag handle per block card, which also opens and closes it. */
  const blockCards = () => page.getByRole('button', { name: /^Drag to reorder / });

  /** Open the first block card, so its sliders show; only the open card has any. */
  async function openFirstCard() {
    const handle = blockCards().first();
    if ((await handle.getAttribute('aria-pressed')) !== 'true') await handle.click();
  }

  /** Mean per-channel difference (0–255) between two PNGs, the second scaled to the first. */
  function pngDiff(a, b) {
    return page.evaluate(
      async ([a64, b64]) => {
        const load = async (s) => createImageBitmap(await (await fetch(`data:image/png;base64,${s}`)).blob());
        const [ia, ib] = await Promise.all([load(a64), load(b64)]);
        const pixels = (im) => {
          const c = new OffscreenCanvas(ia.width, ia.height);
          const g = c.getContext('2d');
          g.imageSmoothingQuality = 'high';
          g.drawImage(im, 0, 0, ia.width, ia.height);
          return g.getImageData(0, 0, ia.width, ia.height).data;
        };
        const pa = pixels(ia);
        const pb = pixels(ib);
        let sum = 0;
        for (let i = 0; i < pa.length; i += 4) {
          sum += Math.abs(pa[i] - pb[i]) + Math.abs(pa[i + 1] - pb[i + 1]) + Math.abs(pa[i + 2] - pb[i + 2]);
        }
        return sum / ((pa.length / 4) * 3);
      },
      [a.toString('base64'), b.toString('base64')],
    );
  }

  return { frameBox, autoRotateOff, inked, hash, selects, blockCards, openFirstCard, pngDiff };
}
