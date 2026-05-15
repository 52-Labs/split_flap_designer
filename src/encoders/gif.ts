import type { FrameSink } from '../types';
import GIF from 'gif.js';
import workerUrl from './gif.worker-url';

export interface GifOptions {
  /** Loop the GIF? Default true (loop forever); false = play once. */
  loop?: boolean;
  /** Quality. 1 = best, 10 = fastest. Default 5. */
  quality?: number;
  /**
   * If set, treat this color as transparent in the output GIF. Caller is
   * responsible for painting pixels with this exact color where they want
   * transparency. Encode as a 24-bit RGB integer, e.g. 0xFE00FE.
   *
   * GIFs are paletted with at most one transparent color, so we use a
   * magenta sentinel that doesn't appear anywhere in the marquee art.
   */
  transparent?: number | null;
}

/**
 * gif.js-backed FrameSink. Frames are added with explicit per-frame delay.
 */
export function createGifSink(opts: GifOptions = {}): FrameSink {
  const gif = new GIF({
    workers: 2,
    quality: opts.quality ?? 5,
    workerScript: workerUrl,
    repeat: opts.loop === false ? -1 : 0, // 0 = loop forever; -1 = once
    // @types/gif.js declares this as string|null, but the runtime wants
    // a 24-bit integer color (the index will be marked transparent). Cast
    // to keep TS happy while passing the real type the encoder expects.
    transparent: (opts.transparent ?? null) as unknown as string | null,
  });

  let onProgress: ((p: number) => void) | undefined;
  let cancelled = false;
  let frameCount = 0;

  // Frame-disposal method. For transparent GIFs we MUST use 2 (restore
  // to background) so transparent pixels really stay transparent on each
  // frame instead of leaking through from the previous one. For opaque
  // GIFs leave it unspecified (default 0) — every frame fully covers
  // the previous one, so disposal doesn't matter.
  const dispose = opts.transparent != null ? 2 : -1;

  const sink: FrameSink = {
    async add(canvas, durationMs) {
      if (cancelled) return;
      frameCount++;
      gif.addFrame(canvas, { delay: durationMs, copy: true, dispose });
      onProgress?.(Math.min(0.5, frameCount / 1000));
    },
    finish(): Promise<Blob> {
      return new Promise((resolve, reject) => {
        if (cancelled) return reject(new Error('cancelled'));
        gif.on('progress', (p) => onProgress?.(0.5 + p * 0.5));
        gif.on('finished', (blob: Blob) => resolve(blob));
        gif.on('abort', () => reject(new Error('aborted')));
        gif.render();
      });
    },
    cancel() {
      cancelled = true;
      try { gif.abort(); } catch { /* no-op */ }
    },
    set onProgress(p) { onProgress = p; },
    get onProgress() { return onProgress; },
  } as FrameSink;

  return sink;
}
