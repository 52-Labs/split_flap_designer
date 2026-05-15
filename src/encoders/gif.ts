import type { FrameSink } from '../types';
import GIF from 'gif.js';
import workerUrl from './gif.worker-url';

export interface GifOptions {
  /** Loop the GIF? Default true (loop forever); false = play once. */
  loop?: boolean;
  /** Quality. 1 = best, 10 = fastest. Default 5. */
  quality?: number;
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
  });

  let onProgress: ((p: number) => void) | undefined;
  let cancelled = false;
  let frameCount = 0;

  const sink: FrameSink = {
    async add(canvas, durationMs) {
      if (cancelled) return;
      frameCount++;
      gif.addFrame(canvas, { delay: durationMs, copy: true });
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
