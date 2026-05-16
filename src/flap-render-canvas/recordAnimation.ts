import type { MarqueeSpec, FrameSink } from '../types';
import { buildTimeline } from '../flap-core/timing';
import { renderFrame } from './renderFrame';
import { ensureTileFont } from './fontReady';

export interface RecordOptions {
  fps: number;
  scale: number;
  /** Optional: cap total duration. Defaults to timeline.totalMs. */
  durationMs?: number;
  /**
   * Forwarded to `renderFrame` — when set, every frame paints this color
   * around the bezel instead of the spec's stage background. The
   * transparent-GIF path uses a sentinel here and pairs it with the
   * encoder's `transparent` color option.
   */
  bgOverride?: string | null;
  /**
   * If set, append one extra frame (the fully-settled state) with this
   * duration after all animation frames. Used by the GIF "loop once" path:
   * clients that ignore the Netscape loop-count extension will hold on the
   * final frame for this many ms before looping, making the GIF read as
   * "play once" in practice. 30 000 ms (30 s) is a reasonable default.
   */
  holdMs?: number;
  /**
   * When true, each frame is cropped to the bezel bounds (no surrounding
   * margin). Forwarded to `renderFrame`. Used by transparent GIF export.
   */
  crop?: boolean;
}

/**
 * Walk the animation from t=0 to durationMs at 1/fps steps, painting each
 * frame to a single reusable canvas and handing it to `sink`. Returns the
 * sink's final blob.
 *
 * The same canvas is reused (its bits are copied/encoded by the sink before
 * the next frame paints over it).
 */
export async function recordAnimation(
  spec: MarqueeSpec,
  sink: FrameSink,
  opts: RecordOptions,
): Promise<Blob> {
  await ensureTileFont();

  const timeline = buildTimeline(spec);
  const totalMs = opts.durationMs ?? timeline.totalMs;
  const frameMs = 1000 / opts.fps;
  const frameCount = Math.max(1, Math.ceil(totalMs / frameMs));

  const canvas = document.createElement('canvas');

  for (let i = 0; i < frameCount; i++) {
    const t = i * frameMs;
    renderFrame(canvas, spec, timeline, t, opts.scale, { bgOverride: opts.bgOverride, crop: opts.crop });
    await sink.add(canvas, frameMs);
    sink.onProgress?.((i + 1) / frameCount);
  }

  if (opts.holdMs) {
    // Re-render at totalMs (guaranteed fully settled) so clients that ignore
    // the GIF Netscape loop-count extension hold on the final frame for
    // holdMs before looping — making "loop once" GIFs read as play-once.
    renderFrame(canvas, spec, timeline, timeline.totalMs, opts.scale, { bgOverride: opts.bgOverride, crop: opts.crop });
    await sink.add(canvas, opts.holdMs);
  }

  return sink.finish();
}
