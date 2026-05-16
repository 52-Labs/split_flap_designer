import { describe, expect, it } from 'vitest';
import { getCharacterPath } from '../timing';
import { CHARS } from '../charset';

// CHARS = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,!?-'  (length 43)
// indices: space=0, A=1, ..., Z=26, 0=27, ..., 9=36, .=37, ,=38, !=39, ?=40, -=41
// Wait — count again: ' ' + 26 letters + 10 digits + '.,!?-' (5) = 1+26+10+5 = 42.
// (The reference DEFAULT_CHARS in flap-animate.js has exactly this string;
//  verify the length in CHARS.length once and pin to that.)

describe('getCharacterPath', () => {
  it('returns [] when from === to', () => {
    expect(getCharacterPath(CHARS, 'A', 'A')).toEqual([]);
  });
  it('returns [] when a character is not in the set', () => {
    expect(getCharacterPath(CHARS, 'A', '#')).toEqual([]);
    expect(getCharacterPath(CHARS, '#', 'A')).toEqual([]);
  });
  it('returns a direct flip for distance <= 3', () => {
    expect(getCharacterPath(CHARS, 'A', 'B')).toEqual(['B']);
    expect(getCharacterPath(CHARS, 'A', 'D')).toEqual(['D']);
  });
  it('returns rapidCycles + target for distance > 3', () => {
    // A -> Z: forward distance = 25. floor(25/3) = 8, capped at 4. So 4 intermediates + target = 5.
    const path = getCharacterPath(CHARS, 'A', 'Z');
    expect(path).toHaveLength(5);
    expect(path[path.length - 1]).toBe('Z');
    // Every intermediate must be a different character than the target and in CHARS.
    for (let i = 0; i < path.length - 1; i++) {
      expect(CHARS.includes(path[i]!)).toBe(true);
    }
  });
  it('wraps around for to-before-from', () => {
    // Z -> B: chars.length - (Z idx) + (B idx) = 42 - 26 + 2 = 18. min(4, floor(18/3)) = min(4, 6) = 4.
    const path = getCharacterPath(CHARS, 'Z', 'B');
    expect(path).toHaveLength(5);
    expect(path[path.length - 1]).toBe('B');
  });
  it('intermediates never equal the target (for cycle count > 0)', () => {
    // Run many times to be confident — the reference algorithm avoids the
    // target as an intermediate by construction.
    for (let i = 0; i < 50; i++) {
      const path = getCharacterPath(CHARS, 'A', 'Z');
      for (let j = 0; j < path.length - 1; j++) {
        expect(path[j]).not.toBe('Z');
      }
    }
  });
});
