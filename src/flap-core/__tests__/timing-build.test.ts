import { describe, expect, it } from 'vitest';
import { buildTimeline } from '../timing';
import type { MarqueeSpec } from '../../types';

function spec(over: Partial<MarqueeSpec> = {}): MarqueeSpec {
  return {
    text: 'AB',
    length: 2,
    size: 'lg',
    accent: 'beacon',
    dot: 'plain',
    timing: { rapidMs: 30, landingMs: 300, entryMs: 350, stagger: 0, spinCycles: 3 },
    trigger: 'onLoad',
    background: { kind: 'canvas' },
    ...over,
  };
}

describe('buildTimeline', () => {
  it('produces one TileTimeline per tile position', () => {
    const tl = buildTimeline(spec());
    expect(tl.tiles).toHaveLength(2);
  });

  it('pads the text with spaces when length > text.length', () => {
    const tl = buildTimeline(spec({ text: 'A', length: 3 }));
    expect(tl.tiles).toHaveLength(3);
    // Tiles 1 and 2 land on space.
    expect(tl.tiles[1]!.path[tl.tiles[1]!.path.length - 1] ?? ' ').toBe(' ');
    expect(tl.tiles[2]!.path[tl.tiles[2]!.path.length - 1] ?? ' ').toBe(' ');
  });

  it('truncates the text when length < text.length', () => {
    const tl = buildTimeline(spec({ text: 'HELLO', length: 3 }));
    expect(tl.tiles).toHaveLength(3);
    // Last tile lands on 'L' (the 3rd char of "HELLO").
    expect(tl.tiles[2]!.path[tl.tiles[2]!.path.length - 1]).toBe('L');
  });

  it('uppercases lowercase input', () => {
    const tl = buildTimeline(spec({ text: 'ab', length: 2 }));
    expect(tl.tiles[0]!.path[tl.tiles[0]!.path.length - 1]).toBe('A');
    expect(tl.tiles[1]!.path[tl.tiles[1]!.path.length - 1]).toBe('B');
  });

  it('every tile starts at entryMs when stagger=0', () => {
    const tl = buildTimeline(spec({ timing: { rapidMs: 30, landingMs: 300, entryMs: 350, stagger: 0, spinCycles: 3 } }));
    expect(tl.tiles[0]!.startMs).toBe(350);
    expect(tl.tiles[1]!.startMs).toBe(350);
  });

  it('staggers tile starts by `stagger` ms when stagger > 0', () => {
    const tl = buildTimeline(spec({ text: 'ABC', length: 3, timing: { rapidMs: 30, landingMs: 300, entryMs: 350, stagger: 40, spinCycles: 3 } }));
    expect(tl.tiles[0]!.startMs).toBe(350);
    expect(tl.tiles[1]!.startMs).toBe(390);
    expect(tl.tiles[2]!.startMs).toBe(430);
  });

  it('doneMs = startMs + (path.length-1)*rapidMs + landingMs', () => {
    // spinCycles: 0 forces a direct land (path = [target]) regardless of charset distance.
    const tl = buildTimeline(spec({ text: 'A', length: 1, timing: { rapidMs: 30, landingMs: 300, entryMs: 350, stagger: 0, spinCycles: 0 } }));
    const t = tl.tiles[0]!;
    expect(t.path).toHaveLength(1);
    expect(t.doneMs).toBe(t.startMs + 0 + 300);
  });

  it('totalMs = max(doneMs) + 200 tail', () => {
    const tl = buildTimeline(spec({ text: 'A', length: 1 }));
    expect(tl.totalMs).toBe(tl.tiles[0]!.doneMs + 200);
  });

  it('a tile whose target equals its initial value has an empty path and is settled at startMs', () => {
    // Initial value of every tile is ' '. If the target is ' ' too, path is [].
    const tl = buildTimeline(spec({ text: 'A', length: 3 }));
    // tile 1 and 2 are ' ' -> ' ': empty path.
    expect(tl.tiles[1]!.path).toEqual([]);
    expect(tl.tiles[1]!.doneMs).toBe(tl.tiles[1]!.startMs);
  });
});
