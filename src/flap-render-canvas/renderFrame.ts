import type { MarqueeSpec, TileVisual, Timeline } from '../types';
import { accentColor } from '../flap-core/charset';
import { tileVisualAt } from '../flap-core/state';
import { computeHalfTransform } from './flipMath';

const SIZE_PX: Record<MarqueeSpec['size'], number> = {
  sm: 22, md: 30, lg: 42, xl: 60,
};
const PAD_PX: Record<MarqueeSpec['size'], number> = {
  sm: 2, md: 3, lg: 4, xl: 5,
};

// Mirrors the CSS `margin-right: var(--mq-tile-gap, -0.28em)` applied to
// each .lab-flap and .lab-mq-dot in animated mode. The canvas renderer must
// use the same stride so exported frames match the DOM preview.
const TILE_GAP_RATIO = 0.28;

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
  const tileGap = Math.round(tile * TILE_GAP_RATIO);
  // Each tile is `tile` px wide with a -tileGap margin on its right, except
  // the last tile which has no margin. Matches CSS `.lab-flap` layout.
  const tilesWidth = spec.length * tile - (spec.length - 1) * tileGap;
  // Dot also carries -tileGap margin-right in animated mode (flap.css overrides
  // labs.css's static +2px margin).
  const dotWidth = spec.dot === 'none' ? 0 : tile - tileGap;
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

/**
 * Paint the bezel (black plate) and the colored dot. The dot is driven
 * by its own TileTimeline so it spins through colors before landing,
 * matching the DOM preview. Custom-hex accents land on the backtick
 * "blank tile" glyph, tinted to the accent color via `paintTile`'s
 * fill argument (PUA glyphs ignore fill — their colors are baked in).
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

  if (spec.dot === 'none' || !timeline.dot) return;

  const dx = bezel.x + pad;
  const dy = bezel.y + pad;
  const visual = tileVisualAt(
    timeline.dot,
    tMs,
    ' ',
    spec.timing.rapidMs,
    spec.timing.landingMs,
  );
  // For custom-hex accents we tint the backtick glyph to the custom
  // color; PUA spin glyphs ignore the fill since they're a color font.
  const dotFill = typeof spec.accent === 'object' ? accentColor(spec.accent) : '#F5F3EE';
  paintTile(ctx, visual, dx, dy, tile, dotFill);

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
  fill: string = '#F5F3EE',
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
    ctx.fillStyle = fill;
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
  /**
   * When true, the canvas is sized to the bezel only (no surrounding margin
   * padding). The transform is shifted so the bezel starts at (0, 0).
   */
  crop?: boolean;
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
  const crop = options?.crop ?? false;
  const canvasW = crop ? dims.bezel.w : dims.width;
  const canvasH = crop ? dims.bezel.h : dims.height;
  const offsetX = crop ? -dims.bezel.x : 0;
  const offsetY = crop ? -dims.bezel.y : 0;

  const w = Math.round(canvasW * scale);
  const h = Math.round(canvasH * scale);
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2d context unavailable');
  ctx.setTransform(scale, 0, 0, scale, offsetX * scale, offsetY * scale);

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
  const tileGap = Math.round(tile * TILE_GAP_RATIO);
  const stride = tile - tileGap; // matches CSS margin-right: -0.28em on .lab-flap
  const dotWidth = spec.dot === 'none' ? 0 : stride; // dot also uses -tileGap margin
  const startX = dims.bezel.x + pad + dotWidth;
  const tileY = dims.bezel.y + pad;
  for (let i = 0; i < timeline.tiles.length; i++) {
    const v = tileVisualAt(timeline.tiles[i]!, tMs, ' ', spec.timing.rapidMs, spec.timing.landingMs);
    paintTile(ctx, v, startX + i * stride, tileY, tile);
  }
}
