import type { FrameSink, MarqueeSpec } from '../types';
import { createGifSink } from './gif';
import { canEncodeMp4, createMp4Sink } from './mp4';
import { canEncodeWebm, createWebmSink } from './webm';
import { exportPng } from './png';

export type Format = 'gif' | 'mp4' | 'webm' | 'png';

export interface ExportOptions {
  format: Format;
  fps: number;     // ignored for PNG
  scale: number;
  loop: boolean;   // GIF only
}

/** Returns the effective format the browser can use, or the requested one. */
export function resolveFormat(req: Format): { effective: Format; warning: string | null } {
  if (req === 'mp4' && !canEncodeMp4()) {
    return { effective: 'webm', warning: 'MP4 not supported in this browser. Falling back to WebM.' };
  }
  if (req === 'webm' && !canEncodeWebm()) {
    return { effective: 'gif', warning: 'WebM not supported in this browser. Falling back to GIF.' };
  }
  return { effective: req, warning: null };
}

export function createSink(format: Format, opts: ExportOptions): FrameSink | null {
  switch (format) {
    case 'gif':  return createGifSink({ loop: opts.loop });
    case 'mp4':  return createMp4Sink({ fps: opts.fps });
    case 'webm': return createWebmSink({ fps: opts.fps });
    case 'png':  return null; // PNG is handled by exportPng directly
  }
}

export { exportPng };
export type { FrameSink, MarqueeSpec };
