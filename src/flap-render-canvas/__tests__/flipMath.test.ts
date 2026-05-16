import { describe, expect, it } from 'vitest';
import { computeHalfTransform } from '../flipMath';

describe('computeHalfTransform', () => {
  it('at progress=0, the top half is fully visible and the bottom is edge-on', () => {
    const { topScaleY, bottomScaleY } = computeHalfTransform(0);
    expect(topScaleY).toBeCloseTo(1, 5);
    expect(bottomScaleY).toBeCloseTo(0, 5);
  });
  it('at progress=0.5, both halves are edge-on (the hinge instant)', () => {
    const { topScaleY, bottomScaleY } = computeHalfTransform(0.5);
    expect(topScaleY).toBeCloseTo(0, 5);
    expect(bottomScaleY).toBeCloseTo(0, 5);
  });
  it('at progress=1, the top is gone and the bottom is fully visible', () => {
    const { topScaleY, bottomScaleY } = computeHalfTransform(1);
    expect(topScaleY).toBeCloseTo(0, 5);
    expect(bottomScaleY).toBeCloseTo(1, 5);
  });
  it('top falls in the first half: at p=0.25, top is at cos(pi/4) ≈ 0.707', () => {
    const { topScaleY, bottomScaleY } = computeHalfTransform(0.25);
    expect(topScaleY).toBeCloseTo(Math.cos(Math.PI * 0.5 * 0.5), 5);
    expect(bottomScaleY).toBe(0);
  });
  it('bottom rises in the second half: at p=0.75, bottom is at sin(pi*0.25) ≈ 0.707', () => {
    const { topScaleY, bottomScaleY } = computeHalfTransform(0.75);
    expect(topScaleY).toBe(0);
    expect(bottomScaleY).toBeCloseTo(Math.sin(Math.PI * (0.75 - 0.5)), 5);
  });
});
