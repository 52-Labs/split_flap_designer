import { useEffect, useReducer } from 'react';
import type { MarqueeSpec, Accent, DotVariant, Size, Trigger, Background, Timing } from '../types';

export const DEFAULT_SPEC: MarqueeSpec = {
  text: 'BEACON',
  length: 6,
  size: 'xl',
  accent: 'beacon',
  dot: 'plain',
  timing: { rapidMs: 30, landingMs: 300, entryMs: 350, stagger: 0, spinCycles: 3 },
  trigger: 'onLoad',
  background: { kind: 'canvas' },
};

type Action =
  | { type: 'set'; patch: Partial<MarqueeSpec> }
  | { type: 'setTiming'; patch: Partial<Timing> }
  | { type: 'reset' };

function reducer(state: MarqueeSpec, a: Action): MarqueeSpec {
  switch (a.type) {
    case 'set':
      return { ...state, ...a.patch };
    case 'setTiming':
      return { ...state, timing: { ...state.timing, ...a.patch } };
    case 'reset':
      return DEFAULT_SPEC;
  }
}

/* ── URL sync ───────────────────────────────────────────────────────── */
const PARAM = 's';

function encode(spec: MarqueeSpec): string {
  return btoa(unescape(encodeURIComponent(JSON.stringify(spec))));
}
function decode(s: string): MarqueeSpec | null {
  try {
    const json = decodeURIComponent(escape(atob(s)));
    const obj = JSON.parse(json);
    // Trust but don't verify deeply; if a field is missing the UI will fall back.
    return { ...DEFAULT_SPEC, ...obj, timing: { ...DEFAULT_SPEC.timing, ...obj.timing } };
  } catch {
    return null;
  }
}

function loadFromUrl(): MarqueeSpec {
  if (typeof window === 'undefined') return DEFAULT_SPEC;
  const sp = new URLSearchParams(window.location.search);
  const raw = sp.get(PARAM);
  if (!raw) return DEFAULT_SPEC;
  return decode(raw) ?? DEFAULT_SPEC;
}

function saveToUrl(spec: MarqueeSpec) {
  if (typeof window === 'undefined') return;
  const sp = new URLSearchParams(window.location.search);
  sp.set(PARAM, encode(spec));
  const newUrl = `${window.location.pathname}?${sp.toString()}`;
  window.history.replaceState(null, '', newUrl);
}

export function useBuilderStore() {
  const [spec, dispatch] = useReducer(reducer, undefined, loadFromUrl);

  // Reflect spec to URL whenever it changes.
  useEffect(() => { saveToUrl(spec); }, [spec]);

  return {
    spec,
    set: (patch: Partial<MarqueeSpec>) => dispatch({ type: 'set', patch }),
    setTiming: (patch: Partial<Timing>) => dispatch({ type: 'setTiming', patch }),
    reset: () => dispatch({ type: 'reset' }),
  };
}

// Re-export the convenience types for the control components.
export type { MarqueeSpec, Accent, DotVariant, Size, Trigger, Background, Timing };
