import { describe, expect, it } from 'vitest';
import { CHARS, APP_COLORS, APP_GLYPHS, normalizeChar, isInCharset } from '../charset';
import { APP_KEYS } from '../../types';

describe('CHARS', () => {
  it('starts with space (the "blank tile")', () => {
    expect(CHARS[0]).toBe(' ');
  });
  it('contains uppercase A-Z and digits and a hyphen', () => {
    expect(CHARS).toBe(' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-');
  });
  it('has no duplicates', () => {
    expect(new Set(CHARS).size).toBe(CHARS.length);
  });
});

describe('APP_COLORS', () => {
  it('has one entry per APP_KEY plus "gold"', () => {
    for (const k of APP_KEYS) expect(APP_COLORS[k]).toMatch(/^#[0-9A-F]{6}$/);
    expect(APP_COLORS.gold).toBe('#FFE000');
  });
  it('matches the canonical 52 Labs palette', () => {
    expect(APP_COLORS.beacon).toBe('#0E8E96');
    expect(APP_COLORS.radar).toBe('#7B5BC4');
    expect(APP_COLORS.penn).toBe('#3551B2');
    expect(APP_COLORS.contracts).toBe('#DF5849');
    expect(APP_COLORS.minnow).toBe('#4C5566');
    expect(APP_COLORS.trackr).toBe('#E5AE00');
    expect(APP_COLORS.breaker).toBe('#8C8530');
    expect(APP_COLORS.counts).toBe('#166B45');
  });
});

describe('APP_GLYPHS', () => {
  it('returns the PUA codepoint for each app accent', () => {
    expect(APP_GLYPHS.beacon).toBe('\uE000');
    expect(APP_GLYPHS.radar).toBe('\uE001');
    expect(APP_GLYPHS.penn).toBe('\uE002');
    expect(APP_GLYPHS.minnow).toBe('\uE003');
    expect(APP_GLYPHS.contracts).toBe('\uE004');
    expect(APP_GLYPHS.trackr).toBe('\uE005');
    expect(APP_GLYPHS.breaker).toBe('\uE006');
    expect(APP_GLYPHS.counts).toBe('\uE007');
    expect(APP_GLYPHS.gold).toBe('\uE005');
  });
});

describe('normalizeChar', () => {
  it('uppercases lowercase letters', () => {
    expect(normalizeChar('a')).toBe('A');
    expect(normalizeChar('z')).toBe('Z');
  });
  it('passes through already-supported characters', () => {
    expect(normalizeChar('B')).toBe('B');
    expect(normalizeChar('5')).toBe('5');
    expect(normalizeChar('-')).toBe('-');
    expect(normalizeChar(' ')).toBe(' ');
  });
  it('returns null for unsupported characters', () => {
    expect(normalizeChar('@')).toBeNull();
    expect(normalizeChar('#')).toBeNull();
    expect(normalizeChar('!')).toBeNull();
    expect(normalizeChar('.')).toBeNull();
    expect(normalizeChar('?')).toBeNull();
    expect(normalizeChar('é')).toBeNull();
  });
});

describe('isInCharset', () => {
  it('is true for any normalizable character', () => {
    expect(isInCharset('A')).toBe(true);
    expect(isInCharset('a')).toBe(true);
    expect(isInCharset('-')).toBe(true);
  });
  it('is false for unsupported characters', () => {
    expect(isInCharset('@')).toBe(false);
  });
});
