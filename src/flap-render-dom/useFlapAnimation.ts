import { useEffect, useMemo, useRef, useState } from 'react';
import type { MarqueeSpec, TileVisual } from '../types';
import { buildTimeline } from '../flap-core/timing';
import { tileVisualAt } from '../flap-core/state';

/**
 * Hook that drives an animation for a given spec. Returns the current
 * per-tile visual array and a `replay()` function. The animation auto-starts
 * once on mount when `trigger === 'onLoad'`, and stays settled otherwise.
 *
 * The clock is wall-clock based: replay() captures `performance.now()` and
 * each RAF tick computes `t = now - replayStart`.
 */
export function useFlapAnimation(spec: MarqueeSpec): {
  visuals: TileVisual[];
  /** Visual state for the leading color dot; null when no dot timeline. */
  dotVisual: TileVisual | null;
  replay: () => void;
  playing: boolean;
} {
  const timeline = useMemo(() => buildTimeline(spec), [spec]);
  const initial = ' '; // every tile begins blank
  const startRef = useRef<number | null>(null);

  const dotVisualFor = (tMs: number): TileVisual | null => {
    if (!timeline.dot) return null;
    return tileVisualAt(timeline.dot, tMs, initial, spec.timing.rapidMs, spec.timing.landingMs);
  };

  // The visual array is stored in state so React renders on each RAF tick.
  const [visuals, setVisuals] = useState<TileVisual[]>(
    () => timeline.tiles.map((t) => tileVisualAt(t, 0, initial, spec.timing.rapidMs, spec.timing.landingMs))
  );
  const [dotVisual, setDotVisual] = useState<TileVisual | null>(() => dotVisualFor(0));
  const [playing, setPlaying] = useState(false);

  // When the spec changes, we settle to the new state's final view immediately,
  // unless we're already mid-animation (then we let it complete).
  useEffect(() => {
    if (startRef.current === null) {
      setVisuals(timeline.tiles.map((t) => ({
        state: 'settled' as const,
        char: t.path.length === 0 ? initial : t.path[t.path.length - 1]!,
      })));
      setDotVisual(timeline.dot
        ? { state: 'settled', char: timeline.dot.path[timeline.dot.path.length - 1]! }
        : null);
    }
  }, [timeline]);

  // RAF loop.
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const tick = (now: number) => {
      if (startRef.current === null) startRef.current = now;
      const t = now - startRef.current;
      const next = timeline.tiles.map((tl) =>
        tileVisualAt(tl, t, initial, spec.timing.rapidMs, spec.timing.landingMs),
      );
      setVisuals(next);
      setDotVisual(dotVisualFor(t));
      if (t < timeline.totalMs) {
        raf = requestAnimationFrame(tick);
      } else {
        setPlaying(false);
        startRef.current = null;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, timeline, spec.timing.rapidMs, spec.timing.landingMs]);

  const replay = () => {
    startRef.current = null;
    setPlaying(true);
  };

  // Auto-trigger on mount if requested.
  const triggeredOnceRef = useRef(false);
  useEffect(() => {
    if (spec.trigger === 'onLoad' && !triggeredOnceRef.current) {
      triggeredOnceRef.current = true;
      replay();
    }
    // Intentionally no cleanup — replay logic handles its own lifecycle.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { visuals, dotVisual, replay, playing };
}
