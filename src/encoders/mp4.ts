import type { FrameSink } from '../types';
import { Muxer, ArrayBufferTarget } from 'mp4-muxer';

export interface Mp4Options { fps: number; bitrate?: number; }

/** Returns true if the browser can do H.264 via WebCodecs. */
export function canEncodeMp4(): boolean {
  return typeof VideoEncoder !== 'undefined';
}

export function createMp4Sink(opts: Mp4Options): FrameSink {
  if (!canEncodeMp4()) throw new Error('WebCodecs VideoEncoder not available');

  const target = new ArrayBufferTarget();
  let muxer: Muxer<ArrayBufferTarget> | null = null;
  let encoder: VideoEncoder | null = null;
  let onProgress: ((p: number) => void) | undefined;
  let cancelled = false;
  let frameIdx = 0;
  let initialized = false;

  function init(width: number, height: number) {
    muxer = new Muxer<ArrayBufferTarget>({
      target,
      video: {
        codec: 'avc',
        width,
        height,
        frameRate: opts.fps,
      },
      fastStart: 'in-memory',
      firstTimestampBehavior: 'offset',
    });

    encoder = new VideoEncoder({
      output: (chunk, meta) => muxer!.addVideoChunk(chunk, meta),
      error: (e) => { throw e; },
    });

    encoder.configure({
      codec: 'avc1.42001f',     // H.264 baseline 3.1
      width,
      height,
      bitrate: opts.bitrate ?? 4_000_000,
      framerate: opts.fps,
    });
    initialized = true;
  }

  const sink: FrameSink = {
    async add(canvas, _durationMs) {
      if (cancelled) return;
      if (!initialized) init(canvas.width, canvas.height);
      const ts = (frameIdx * 1_000_000) / opts.fps; // microseconds
      const dur = 1_000_000 / opts.fps;
      const frame = new VideoFrame(canvas, { timestamp: ts, duration: dur });
      const keyFrame = frameIdx % (opts.fps * 2) === 0;
      encoder!.encode(frame, { keyFrame });
      frame.close();
      frameIdx++;
    },
    async finish(): Promise<Blob> {
      if (!encoder || !muxer) throw new Error('no frames added');
      await encoder.flush();
      muxer.finalize();
      const blob = new Blob([target.buffer], { type: 'video/mp4' });
      onProgress?.(1);
      return blob;
    },
    cancel() {
      cancelled = true;
      try { encoder?.close(); } catch { /* no-op */ }
    },
    set onProgress(p) { onProgress = p; },
    get onProgress() { return onProgress; },
  } as FrameSink;

  return sink;
}
