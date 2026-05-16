import type { MarqueeSpec, Timeline, TileTimeline } from '../types';
import { CHARS, COLOR_TILE_GLYPHS, dotGlyphForSpec, normalizeText } from './charset';

/* ============================================================================
   Path planner — direct port of getCharacterPath() from
   52labs.com/src/lib/components/SplitFlapDisplay.svelte (as found in the
   reference engine extracted from Flap Animation _offline_.html).

   Behaviour:
   · same char         -> []
   · char not in set   -> []
   · distance <= 3     -> [target]                    (single direct flip)
   · distance >  3     -> [rand, rand, ..., target]   (up to 4 rapid cycles)
============================================================================ */

export function getCharacterPath(chars: string, from: string, to: string): string[] {
  const fromIdx = chars.indexOf(from);
  const toIdx = chars.indexOf(to);
  if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return [];

  let distance: number;
  if (toIdx >= fromIdx) {
    distance = toIdx - fromIdx;
  } else {
    distance = chars.length - fromIdx + toIdx;
  }

  if (distance <= 3) return [chars[toIdx]!];

  const rapidCycles = Math.min(4, Math.floor(distance / 3));
  const path: string[] = [];
  for (let i = 0; i < rapidCycles; i++) {
    let randomIdx: number;
    if (toIdx > fromIdx) {
      // Pick an intermediate strictly between fromIdx and toIdx.
      randomIdx = fromIdx + 1 + Math.floor(Math.random() * (distance - 1));
    } else {
      // Wrap-around: pick anywhere in the full range, then nudge off the target.
      const totalRange = chars.length - 1;
      randomIdx = (fromIdx + 1 + Math.floor(Math.random() * totalRange)) % chars.length;
      if (randomIdx === toIdx) randomIdx = (randomIdx + 1) % chars.length;
    }
    path.push(chars[randomIdx]!);
  }
  path.push(chars[toIdx]!);
  return path;
}

const TAIL_MS = 200;

/**
 * Resolve a spec into the exact characters each tile must land on,
 * given the initial state ("all tiles show a space").
 */
function resolveTargets(spec: MarqueeSpec): string[] {
  const { normalized } = normalizeText(spec.text);
  const padded = normalized.length >= spec.length
    ? normalized.slice(0, spec.length)
    : normalized + ' '.repeat(spec.length - normalized.length);
  return [...padded];
}

/**
 * Build the per-tile timeline for a single playthrough. Initial state for
 * every tile is ' ' (the blank tile). Returns deterministic structure;
 * `path` contents themselves come from getCharacterPath which is random
 * for long distances.
 */
export function buildTimeline(spec: MarqueeSpec): Timeline {
  const targets = resolveTargets(spec);
  const { rapidMs, landingMs, entryMs, stagger, spinCycles } = spec.timing;

  const tiles: TileTimeline[] = targets.map((target, i) => {
    let path = getCharacterPath(CHARS, ' ', target);

    if (path.length > 0) {
      // Desired path length: spinCycles rapid flips + 1 landing flip.
      const desiredLength = spinCycles + 1;
      if (path.length < desiredLength) {
        // Pad with random intermediate chars before the target.
        while (path.length < desiredLength) {
          const randomIdx = Math.floor(Math.random() * CHARS.length);
          path.splice(path.length - 1, 0, CHARS[randomIdx]!);
        }
      } else if (path.length > desiredLength) {
        // Trim: keep first (desiredLength-1) intermediates + target.
        path = [...path.slice(0, desiredLength - 1), path[path.length - 1]!];
      }
    }

    const startMs = entryMs + i * stagger;
    const steps = path.length;
    const doneMs = steps === 0
      ? startMs
      : startMs + (steps - 1) * rapidMs + landingMs;
    return { startMs, path, doneMs };
  });

  const dot = buildDotTimeline(spec);

  const allDones = [...tiles.map((t) => t.doneMs), dot?.doneMs ?? 0];
  const totalMs = Math.max(0, ...allDones) + TAIL_MS;
  return { tiles, dot, totalMs };
}

/**
 * Build the timeline for the colored dot. Like a letter tile, it spins
 * through `spinCycles` random color glyphs (E000…E007) and then lands
 * on the spec's chosen accent. Mirrors the Vestaboard mechanic where
 * the color flap is itself a split-flap that rotates.
 *
 * Returns null when no dot should animate (dot === 'none' or accent is
 * a custom hex without a font-glyph form — in that case the renderer
 * paints a static colored square).
 */
export function buildDotTimeline(spec: MarqueeSpec): TileTimeline | null {
  const target = dotGlyphForSpec(spec);
  if (target === null) return null;

  const { rapidMs, landingMs, entryMs, spinCycles } = spec.timing;
  const startMs = entryMs;

  // Build a spin path: `spinCycles` random color glyphs that aren't the
  // target, then the target. With spinCycles === 0 we still want a
  // single landing flip so the dot reads as a flap (matches letter
  // behavior when the path is non-empty).
  const path: string[] = [];
  for (let i = 0; i < spinCycles; i++) {
    let g = COLOR_TILE_GLYPHS[Math.floor(Math.random() * COLOR_TILE_GLYPHS.length)]!;
    // Avoid landing the spin on the target prematurely — it reads as a
    // missing flip when the same color shows for two consecutive steps.
    if (g === target) {
      g = COLOR_TILE_GLYPHS[(COLOR_TILE_GLYPHS.indexOf(g) + 1) % COLOR_TILE_GLYPHS.length]!;
    }
    // Also avoid two identical adjacent spin colors for the same reason.
    if (path.length > 0 && g === path[path.length - 1]) {
      g = COLOR_TILE_GLYPHS[(COLOR_TILE_GLYPHS.indexOf(g) + 1) % COLOR_TILE_GLYPHS.length]!;
    }
    path.push(g);
  }
  path.push(target);

  const steps = path.length;
  const doneMs = startMs + (steps - 1) * rapidMs + landingMs;
  return { startMs, path, doneMs };
}
