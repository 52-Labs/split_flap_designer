import type { FrameSink } from '../types';

export interface WebMOptions { fps: number; bitrate?: number; }

export function canEncodeWebm(): boolean {
  return typeof MediaRecorder !== 'undefined' &&
         MediaRecorder.isTypeSupported('video/webm');
}

export function createWebmSink(opts: WebMOptions): FrameSink {
  if (!canEncodeWebm()) throw new Error('MediaRecorder/WebM not supported');

  let recorder: MediaRecorder | null = null;
  let stream: MediaStream | null = null;
  const chunks: BlobPart[] = [];
  let onProgress: ((p: number) => void) | undefined;
  let cancelled = false;
  let initialized = false;

  function init(canvas: HTMLCanvasElement) {
    stream = canvas.captureStream(opts.fps);
    const mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
      .find((m) => MediaRecorder.isTypeSupported(m)) ?? 'video/webm';
    recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: opts.bitrate ?? 4_000_000 });
    recorder.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    recorder.start();
    initialized = true;
  }

  function frameDelay(): Promise<void> {
    return new Promise((r) => setTimeout(r, 1000 / opts.fps));
  }

  const sink: FrameSink = {
    async add(canvas, _durationMs) {
      if (cancelled) return;
      if (!initialized) init(canvas);
      await frameDelay();
    },
    async finish(): Promise<Blob> {
      if (!recorder || !stream) throw new Error('no frames added');
      const done = new Promise<void>((resolve) => {
        recorder!.onstop = () => resolve();
      });
      recorder.stop();
      stream.getTracks().forEach((t) => t.stop());
      await done;
      onProgress?.(1);
      return new Blob(chunks, { type: recorder.mimeType });
    },
    cancel() {
      cancelled = true;
      try { recorder?.stop(); } catch { /* no-op */ }
    },
    set onProgress(p) { onProgress = p; },
    get onProgress() { return onProgress; },
  } as FrameSink;

  return sink;
}
