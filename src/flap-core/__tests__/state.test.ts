import { describe, expect, it } from 'vitest';
import { tileVisualAt } from '../state';
import type { TileTimeline } from '../../types';

const INITIAL = ' ';

function tl(over: Partial<TileTimeline> = {}): TileTimeline {
  return {
    startMs: 100,
    path: ['X', 'Y', 'Z'], // 2 rapid steps + 1 landing step
    doneMs: 100 + 2 * 30 + 300, // = 460
    ...over,
  };
}

describe('tileVisualAt', () => {
  const RAPID = 30;
  const LANDING = 300;

  it('returns idle (showing initial char) before startMs', () => {
    const v = tileVisualAt(tl(), 0, INITIAL, RAPID, LANDING);
    expect(v).toEqual({ state: 'idle', char: ' ' });
  });

  it('returns settled when path is empty', () => {
    const v = tileVisualAt(tl({ path: [], doneMs: 100 }), 200, INITIAL, RAPID, LANDING);
    expect(v).toEqual({ state: 'settled', char: ' ' });
  });

  it('starts rapid at startMs', () => {
    const v = tileVisualAt(tl(), 100, INITIAL, RAPID, LANDING);
    expect(v).toEqual({ state: 'rapid', from: ' ', to: 'X', progress: 0 });
  });

  it('rapid progress is fractional through the step', () => {
    const v = tileVisualAt(tl(), 115, INITIAL, RAPID, LANDING); // 15 ms into a 30 ms step
    expect(v.state).toBe('rapid');
    if (v.state === 'rapid') {
      expect(v.from).toBe(' ');
      expect(v.to).toBe('X');
      expect(v.progress).toBeCloseTo(0.5, 5);
    }
  });

  it('advances to the next rapid step at the boundary', () => {
    const v = tileVisualAt(tl(), 130, INITIAL, RAPID, LANDING); // exactly at end of step 0
    expect(v.state).toBe('rapid');
    if (v.state === 'rapid') {
      expect(v.from).toBe('X');
      expect(v.to).toBe('Y');
      expect(v.progress).toBeCloseTo(0, 5);
    }
  });

  it('uses landingMs for the last step', () => {
    // After 2 rapid steps: t = 100 + 2*30 = 160. The 3rd step (the landing) runs from 160 to 460.
    const v = tileVisualAt(tl(), 310, INITIAL, RAPID, LANDING); // 150 ms into a 300 ms landing
    expect(v.state).toBe('landing');
    if (v.state === 'landing') {
      expect(v.from).toBe('Y');
      expect(v.to).toBe('Z');
      expect(v.progress).toBeCloseTo(0.5, 5);
    }
  });

  it('returns settled at and after doneMs', () => {
    expect(tileVisualAt(tl(), 460, INITIAL, RAPID, LANDING)).toEqual({ state: 'settled', char: 'Z' });
    expect(tileVisualAt(tl(), 1000, INITIAL, RAPID, LANDING)).toEqual({ state: 'settled', char: 'Z' });
  });

  it('handles a single-step (direct-flip) path: that one step uses landing duration', () => {
    const single = tl({ path: ['A'], doneMs: 100 + 0 + 300 });
    const v = tileVisualAt(single, 250, INITIAL, RAPID, LANDING); // 150 ms in
    expect(v.state).toBe('landing');
    if (v.state === 'landing') {
      expect(v.from).toBe(' ');
      expect(v.to).toBe('A');
      expect(v.progress).toBeCloseTo(0.5, 5);
    }
  });
});
