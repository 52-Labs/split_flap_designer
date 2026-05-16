import type { MarqueeSpec } from '../types';
import { buildTimeline } from '../flap-core/timing';
import { renderFrame } from '../flap-render-canvas/renderFrame';
import { ensureTileFont } from '../flap-render-canvas/fontReady';

/**
 * Render the spec at its settled time (timeline.totalMs) and return a PNG Blob.
 */
export async function exportPng(spec: MarqueeSpec, scale: number): Promise<Blob> {
  await ensureTileFont();
  const tl = buildTimeline(spec);
  const canvas = document.createElement('canvas');
  renderFrame(canvas, spec, tl, tl.totalMs, scale);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => b ? resolve(b) : reject(new Error('toBlob failed')), 'image/png');
  });
}
