import type { Accent, AppKey, MarqueeSpec } from '../types';

export const CHARS = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-';

/** Canonical 52 Labs app palette. */
export const APP_COLORS: Record<AppKey | 'gold', string> = {
  beacon:    '#0E8E96',
  radar:     '#7B5BC4',
  penn:      '#3551B2',
  contracts: '#DF5849',
  minnow:    '#4C5566',
  trackr:    '#E5AE00',
  breaker:   '#8C8530',
  counts:    '#166B45',
  gold:      '#FFE000',
};

/** Gate52Tile PUA codepoints — each glyph IS a coloured tile. */
export const APP_GLYPHS: Record<AppKey | 'gold', string> = {
  beacon:    '\uE000',
  radar:     '\uE001',
  penn:      '\uE002',
  minnow:    '\uE003',
  contracts: '\uE004',
  trackr:    '\uE005',
  breaker:   '\uE006',
  counts:    '\uE007',
  gold:      '\uE005', // gold reuses the trackr yellow glyph
};

/**
 * The 8 unique colored-tile codepoints (E000…E007). Used as the spin
 * pool when the dot flap cycles through colors before landing on its
 * target — same idea as a Vestaboard's color flap.
 */
export const COLOR_TILE_GLYPHS: readonly string[] = [
  '\uE000', '\uE001', '\uE002', '\uE003',
  '\uE004', '\uE005', '\uE006', '\uE007',
];

/**
 * The Gate52Tile font renders backtick as a blank (uncolored) split-flap
 * tile — same tile geometry as a colored PUA glyph, but takes its fill
 * from the current CSS `color` (canvas: fillStyle). We use it as the
 * landing glyph for custom-hex accents so the dot reads as a real flap
 * tinted to any hex, instead of a flat CSS background square.
 */
export const BLANK_TILE_GLYPH = '`';

/**
 * Resolve the spec to the glyph the colored dot should LAND on, or `null`
 * if no dot should animate (dot === 'none'). For named accents and gold
 * this is a PUA glyph whose color is baked into the font; for custom-hex
 * accents this is the backtick "blank tile" glyph, which renderers tint
 * to the custom color. Shared by the DOM renderer, the canvas renderer,
 * and the dot-timeline builder so they all agree on the final state.
 */
export function dotGlyphForSpec(spec: MarqueeSpec): string | null {
  if (spec.dot === 'none') return null;
  if (spec.dot === 'gold') return APP_GLYPHS.gold;
  if (typeof spec.accent === 'string') return APP_GLYPHS[spec.accent];
  return BLANK_TILE_GLYPH;
}

/**
 * Resolve an Accent to its hex colour, honouring the `custom` escape hatch.
 * Used by the canvas renderer where we paint the dot procedurally.
 */
export function accentColor(a: Accent): string {
  if (typeof a === 'object') return a.custom;
  return APP_COLORS[a];
}

/**
 * Normalize a single character to the Gate52Tile set: uppercase letters,
 * pass through supported chars, return null for anything else.
 */
export function normalizeChar(c: string): string | null {
  if (c.length !== 1) return null;
  const u = c.toUpperCase();
  return CHARS.includes(u) ? u : null;
}

export function isInCharset(c: string): boolean {
  return normalizeChar(c) !== null;
}

/**
 * Normalize a whole string. Unknown characters become spaces; the original
 * string and a list of offending characters are returned for warning UI.
 */
export function normalizeText(text: string): { normalized: string; rejected: string[] } {
  const rejected: string[] = [];
  let out = '';
  for (const ch of text) {
    const n = normalizeChar(ch);
    if (n === null) {
      rejected.push(ch);
      out += ' ';
    } else {
      out += n;
    }
  }
  return { normalized: out, rejected };
}
