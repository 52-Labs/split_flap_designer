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
