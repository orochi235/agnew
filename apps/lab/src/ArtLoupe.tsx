import { createPixelSource, useFrameSchedule, useLensRegion } from '@weasel-js/labkit/loupe';
import { type RefObject, useMemo } from 'react';

/** Declares the render to the loupe every labkit `<Lab>` mounts, switched from
 *  the trial's toolbar: a lens over the canvas enlarges its pixels. The view
 *  keeps its drawing buffer, so the lens reads the WebGL canvas directly, with
 *  no capture after each draw. Renders nothing. */
export function ArtLoupe({ canvasRef }: { canvasRef: RefObject<HTMLCanvasElement | null> }) {
  const onFrame = useFrameSchedule();
  const sources = useMemo(
    () => ({
      pixels: createPixelSource({ source: () => canvasRef.current, host: () => canvasRef.current, onFrame }),
    }),
    [canvasRef, onFrame],
  );
  useLensRegion(canvasRef, sources);
  return null;
}
