/**
 * Resolves once the Gate52Tile face is actually loaded and available to
 * canvas. The browser's `document.fonts.load(spec)` returns a promise that
 * resolves when the named face is rasterized.
 */
let pending: Promise<void> | null = null;

export function ensureTileFont(sizePx = 60): Promise<void> {
  if (pending) return pending;
  pending = (async () => {
    if (typeof document === 'undefined' || !document.fonts) return;
    try {
      await document.fonts.load(`${sizePx}px "52 Labs Tile"`);
    } catch {
      /* best-effort; canvas will fall back if not ready */
    }
  })();
  return pending;
}
