import type { MarqueeSpec, TileVisual, Timeline } from '../types';
import { accentColor, dotGlyphForSpec } from '../flap-core/charset';
import { tileVisualAt } from '../flap-core/state';
import { computeHalfTransform } from './flipMath';

const SIZE_PX: Record<MarqueeSpec['size'], number> = {
  sm: 22, md: 30, lg: 42, xl: 60,
};
const PAD_PX: Record<MarqueeSpec['size'], number> = {
  sm: 2, md: 3, lg: 4, xl: 5,
};

const BG: Record<MarqueeSpec['background']['kind'], string> = {
  canvas: '#F4F2EC',
  card:   '#FFFFFF',
  dark:   '#0A0A0A',
  custom: '#F4F2EC', // overridden when kind === 'custom'
};

export interface RenderDims {
  /** Total canvas width/height at scale=1. */
  width: number;
  height: number;
  /** Bezel rect for hit-testing / debugging. */
  bezel: { x: number; y: number; w: number; h: number };
}

/** Compute canvas dimensions for a spec (at scale=1). */
export function computeDims(spec: MarqueeSpec): RenderDims {
  const tile = SIZE_PX[spec.size];
  const pad = PAD_PX[spec.size];
  const tilesWidth = spec.length * tile;
  const dotWidth = spec.dot === 'none' ? 0 : tile + 2;
  const margin = 24;
  const width  = margin * 2 + dotWidth + tilesWidth + pad * 2;
  const height = margin * 2 + tile + pad * 2;
  const bezel  = {
    x: margin,
    y: margin,
    w: dotWidth + tilesWidth + pad * 2,
    h: tile + pad * 2,
  };
  return { width, height, bezel };
}

/** Pick the colour for the dot tile (used only for the custom-hex fallback). */
function dotFill(spec: MarqueeSpec): string {
  if (spec.dot === 'gold') return '#FFE000';
  if (spec.dot === 'none') return 'transparent';
  return accentColor(spec.accent);
}

/**
 * Paint the bezel (black plate) and the colored dot. The dot is driven
 * by its own TileTimeline (so it spins through colors before landing,
 * matching the DOM preview), or rendered as a flat colored square when
 * the accent has no font-glyph form (custom hex).
 */
function paintBezelAndDot(
  ctx: CanvasRenderingContext2D,
  spec: MarqueeSpec,
  dims: RenderDims,
  timeline: Timeline,
  tMs: number,
) {
  const { bezel } = dims;
  const tile = SIZE_PX[spec.size];
  const pad = PAD_PX[spec.size];
  ctx.fillStyle = '#0A0A0A';
  ctx.beginPath();
  ctx.roundRect(bezel.x, bezel.y, bezel.w, bezel.h, 4);
  ctx.fill();

  if (spec.dot === 'none') return;

  const dx = bezel.x + pad;
  const dy = bezel.y + pad;
  const finalGlyph = dotGlyphForSpec(spec);

  if (finalGlyph !== null && timeline.dot) {
    // Drive the dot through the same state machine as letter tiles so
    // the canvas export shows the spin → land choreography Vestaboard
    // does. The result is one or two glyph paints clipped per half,
    // identical to `paintTile`.
    const visual = tileVisualAt(
      timeline.dot,
      tMs,
      ' ',
      spec.timing.rapidMs,
      spec.timing.landingMs,
    );
    paintTile(ctx, visual, dx, dy, tile);
  } else {
    // Custom-hex accent (no font glyph available): paint a flat colored
    // square with a thin hinge line at the mid-line.
    ctx.fillStyle = dotFill(spec);
    ctx.fillRect(dx, dy, tile, tile);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(dx, dy + tile / 2 - 0.5, tile, 1);
  }

  if (spec.dot === 'chev') {
    ctx.fillStyle = '#0A0A0A';
    ctx.font = `700 ${Math.round(tile * 0.7)}px "52 Labs Display", Arial Narrow, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('›', dx + tile / 2, dy + tile / 2);
  }
}

/**
 * Paint one tile's glyph using a (top, bottom) half clip and the flip
 * transform. We avoid the per-half DOM apparatus by painting the WHOLE
 * glyph into a scratch path and clipping in two passes.
 */
function paintTile(
  ctx: CanvasRenderingContext2D,
  visual: TileVisual,
  x: number,
  y: number,
  tile: number,
) {
  const drawGlyph = (ch: string, scaleY: number, anchor: 'top' | 'bottom') => {
    if (scaleY <= 0) return;
    ctx.save();
    if (anchor === 'top') {
      ctx.beginPath();
      ctx.rect(x, y, tile, tile / 2);
      ctx.clip();
      ctx.translate(x + tile / 2, y + tile / 2);
      ctx.scale(1, scaleY);
      ctx.translate(-(x + tile / 2), -(y + tile / 2));
    } else {
      ctx.beginPath();
      ctx.rect(x, y + tile / 2, tile, tile / 2);
      ctx.clip();
      ctx.translate(x + tile / 2, y + tile / 2);
      ctx.scale(1, scaleY);
      ctx.translate(-(x + tile / 2), -(y + tile / 2));
    }
    ctx.fillStyle = '#F5F3EE';
    ctx.font = `${tile}px "52 Labs Tile", "Courier New", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // No vertical nudge: the Tile font's hinge sits at the glyph's
    // geometric mid-line, which must align with the clip boundary at
    // y + tile/2. Any extra offset paints a thin black gap (a faint
    // second hinge) on one side of the seam.
    ctx.fillText(ch, x + tile / 2, y + tile / 2);
    ctx.restore();
  };

  switch (visual.state) {
    case 'idle':
    case 'settled':
      drawGlyph(visual.char, 1, 'top');
      drawGlyph(visual.char, 1, 'bottom');
      return;
    case 'rapid':
    case 'landing': {
      const { topScaleY, bottomScaleY } = computeHalfTransform(visual.progress);
      // BACK-TOP: the TO char (revealed when front-top falls away).
      drawGlyph(visual.to, 1, 'top');
      // BACK-BOTTOM: the FROM char (covered when front-bottom rises in).
      drawGlyph(visual.from, 1, 'bottom');
      // FRONT-TOP: the FROM char, scaled to topScaleY.
      drawGlyph(visual.from, topScaleY, 'top');
      // FRONT-BOTTOM: the TO char, scaled to bottomScaleY.
      drawGlyph(visual.to, bottomScaleY, 'bottom');
    }
  }
}

export interface RenderFrameOptions {
  /**
   * Override the stage background fill. Used by the transparent GIF
   * export path to paint a sentinel color around the bezel that the
   * encoder will mark transparent. Pass `null` to skip the background
   * fill entirely (leaves the canvas transparent — useful for PNG).
   */
  bgOverride?: string | null;
}

/**
 * Paint one frame of the spec's animation onto `canvas`. Sizes the canvas
 * to fit; clears with the stage background; draws bezel, dot, and tiles.
 *
 * `scale` is the resolution multiplier (1 / 2 / 3).
 */
export function renderFrame(
  canvas: HTMLCanvasElement,
  spec: MarqueeSpec,
  timeline: Timeline,
  tMs: number,
  scale: number,
  options?: RenderFrameOptions,
): void {
  const dims = computeDims(spec);
  const w = Math.round(dims.width * scale);
  const h = Math.round(dims.height * scale);
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2d context unavailable');
  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  // Stage background. The override path lets export paint a transparent
  // sentinel (for GIF) or skip the fill entirely (for transparent PNG).
  if (options?.bgOverride === null) {
    ctx.clearRect(0, 0, dims.width, dims.height);
  } else {
    const bg = options?.bgOverride
      ?? (spec.background.kind === 'custom'
            ? (spec.background.color ?? '#F4F2EC')
            : BG[spec.background.kind]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, dims.width, dims.height);
  }

  paintBezelAndDot(ctx, spec, dims, timeline, tMs);

  // Compute the visuals for this t.
  const tile = SIZE_PX[spec.size];
  const pad = PAD_PX[spec.size];
  const dotWidth = spec.dot === 'none' ? 0 : tile + 2;
  const startX = dims.bezel.x + pad + dotWidth;
  const tileY = dims.bezel.y + pad;
  for (let i = 0; i < timeline.tiles.length; i++) {
    const v = tileVisualAt(timeline.tiles[i]!, tMs, ' ', spec.timing.rapidMs, spec.timing.landingMs);
    paintTile(ctx, v, startX + i * tile, tileY, tile);
  }
}
