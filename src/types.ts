/* ============================================================================
   Shared types. Nothing here imports React or browser globals.
============================================================================ */

export type Size = 'sm' | 'md' | 'lg' | 'xl';

export const APP_KEYS = [
  'beacon', 'radar', 'penn', 'contracts',
  'minnow', 'trackr', 'breaker', 'counts',
] as const;
export type AppKey = (typeof APP_KEYS)[number];

export type Accent = AppKey | 'gold' | { custom: string };

export type DotVariant = 'plain' | 'chev' | 'gold' | 'none';

export type Trigger = 'onLoad' | 'onHover' | 'manual';

export type BackgroundKind = 'canvas' | 'card' | 'dark' | 'custom';
export interface Background {
  kind: BackgroundKind;
  /** Required iff kind === 'custom'. Hex string like '#0E8E96'. */
  color?: string;
}

export interface Timing {
  /** Per fast-cycle frame, ms. 10–120. */
  rapidMs: number;
  /** Final flip duration, ms. 120–900. */
  landingMs: number;
  /** Delay before the row starts, ms. 0–1200. */
  entryMs: number;
  /** Ms between adjacent tile starts. 0 = lockstep. 0–80. */
  stagger: number;
  /** Number of rapid spin cycles before the landing flip. 0 = direct land. 0–8. */
  spinCycles: number;
}

export interface MarqueeSpec {
  text: string;
  length: number;
  size: Size;
  accent: Accent;
  dot: DotVariant;
  timing: Timing;
  trigger: Trigger;
  background: Background;
}

/* ── Derived from MarqueeSpec by flap-core/timing.ts ──────────────── */

export interface TileTimeline {
  /** ms from t=0 that this tile begins its first flip. */
  startMs: number;
  /**
   * The character path. Each entry is the value the tile shows AFTER that
   * step's flip. The last entry is the settled character. May be empty if
   * the previous and target characters are equal (no animation).
   */
  path: string[];
  /** ms at which the tile is fully settled (= startMs + (path.length-1)*rapidMs + landingMs). */
  doneMs: number;
}

export interface Timeline {
  /** Per-tile timelines, indexed by tile position. */
  tiles: TileTimeline[];
  /**
   * Timeline for the colored leading dot, or null when no dot is shown
   * (dot === 'none') or the accent has no font-glyph form (custom hex).
   * Cycles through random color-tile PUA codepoints before landing on
   * the spec's chosen accent — Vestaboard-style.
   */
  dot: TileTimeline | null;
  /** ms at which every tile is settled, plus a 200 ms tail. */
  totalMs: number;
}

/* ── Per-frame visual state for one tile ──────────────────────────── */

export type TileVisual =
  | { state: 'idle';    char: string }                                                 // showing previous char, no animation yet
  | { state: 'rapid';   from: string; to: string; progress: number }                   // 0..1 within rapidMs
  | { state: 'landing'; from: string; to: string; progress: number }                   // 0..1 within landingMs
  | { state: 'settled'; char: string };                                                // fully landed

/* ── FrameSink — the encoder boundary ─────────────────────────────── */

export interface FrameSink {
  /**
   * Add one rendered frame. `durationMs` is how long the frame should be
   * displayed (= 1000 / fps for steady playback).
   */
  add(canvas: HTMLCanvasElement, durationMs: number): Promise<void>;
  /** Finalise and return the encoded blob. */
  finish(): Promise<Blob>;
  /** Optional cancellation; encoders that can't cancel mid-stream may no-op. */
  cancel(): void;
  /** Optional progress callback hook (0..1). */
  onProgress?: (p: number) => void;
}
