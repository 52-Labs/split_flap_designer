import type { TileTimeline, TileVisual } from '../types';

/**
 * What does a tile look like at time `tMs`?
 *
 * Path semantics:
 *  - path is empty → tile never moves; permanently settled at `initial`.
 *  - path has N steps → the last step (index N-1) takes `landingMs`,
 *    every earlier step takes `rapidMs`.
 *  - step k starts at startMs + k * rapidMs (because only the LAST step
 *    is slower; all earlier steps run at the rapid clock).
 *  - tile is settled at doneMs.
 *
 * `initial` is the character the tile shows before it starts moving.
 */
export function tileVisualAt(
  tl: TileTimeline,
  tMs: number,
  initial: string,
  rapidMs: number,
  landingMs: number,
): TileVisual {
  const n = tl.path.length;

  if (n === 0) {
    return { state: 'settled', char: initial };
  }

  if (tMs < tl.startMs) {
    return { state: 'idle', char: initial };
  }

  if (tMs >= tl.doneMs) {
    return { state: 'settled', char: tl.path[n - 1]! };
  }

  const localMs = tMs - tl.startMs;
  const lastStepStart = (n - 1) * rapidMs;

  if (localMs < lastStepStart) {
    const stepIdx = Math.floor(localMs / rapidMs);
    const stepLocalMs = localMs - stepIdx * rapidMs;
    const from = stepIdx === 0 ? initial : tl.path[stepIdx - 1]!;
    const to = tl.path[stepIdx]!;
    return { state: 'rapid', from, to, progress: stepLocalMs / rapidMs };
  }

  const landingLocalMs = localMs - lastStepStart;
  const from = n === 1 ? initial : tl.path[n - 2]!;
  const to = tl.path[n - 1]!;
  return { state: 'landing', from, to, progress: landingLocalMs / landingMs };
}
