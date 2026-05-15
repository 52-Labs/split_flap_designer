# Split-Flap Builder — Design Spec

**Date:** 2026-05-14
**Status:** Approved for implementation planning

## Goal

A small web app for designing a single Gate52-style split-flap marquee animation and exporting it as a GIF, MP4, WebM, or PNG. The reference look and mechanic are taken from the existing `Flap Animation _offline_.html` demo (the "52 Labs" marquee); the existing `sample-file/` React app is buggy and replaced wholesale.

The **builder UI itself follows the 52 Labs Platform Design System**, as documented in `docs/52 Labs — Platform Design System.pdf` and instantiated in the CSS at the top of the reference HTML. The builder is a 52 Labs app, not a generic React app — paper-canvas background, Display + Barlow typography, gold rule, transit-grammar accents, and the same primitives the rest of the suite uses.

## Non-goals (v1)

- Multi-line marquees, multi-marquee stages.
- Animation sequences (cycle queue of `{text, accent}` pairs).
- Custom character sets or non-Gate52 fonts in the rendered tile.
- Saving / loading presets to disk or localStorage.
- Mobile-first layout. Desktop only; mobile is best-effort.
- A11y audit beyond keyboard navigation of form controls.
- Dark mode for the builder chrome (the 52 Labs system reserves dark for "now playing" surfaces; the builder is a working surface and stays paper-light). Users can still pick a dark *stage background* for their marquee.

## Decisions

| Question                | Choice                                                                                                                                                          |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Render approach         | Font-locked Gate52Tile — each glyph carries its own plate, character, and hinge line. No procedural tile drawing.                                               |
| Builder scope           | Single marquee, single message. Text + size + accent + dot variant + timing + trigger.                                                                          |
| Export engine           | Canvas replay. Offscreen `<canvas>` driven by the same timing model the preview uses. No DOM scraping, no `html2canvas`, no `MediaRecorder` on the live preview. |
| Stack                   | Vite + React 18 + TypeScript. Fresh.                                                                                                                            |

## Architecture

Four modules, each with one job. The cut that matters: **the timing model lives once, in `flap-core`.** Both the DOM preview and the canvas exporter consume it; they cannot drift.

### `flap-core/` — pure logic. No DOM, no React.

- `charset.ts` — Gate52Tile character set, the PUA color-dot codepoints (`U+E000`–`U+E007`), and the eight app-accent → color mapping.
- `timing.ts` — given a previous char and a target char, return the sequence of characters to flash through (the rapid cycle) and the landing offset. Distance-aware along the Gate52 ordering, matching the HTML demo. Pure function, fully testable.
- `state.ts` — tile state machine: `idle → rapid → landing → settled`. Time-driven: feed it `t` in ms, get back what to draw.

### `flap-render-dom/` — the live preview.

A React `<FlapMarquee>` component. Reads the same state machine; renders the 4-half DOM exactly like the HTML demo (CSS keyframes for `rotateX`). Used only in the builder UI.

### `flap-render-canvas/` — the export renderer.

- `renderFrame(ctx, tileVisuals)` — paints one frame to a fixed-size offscreen canvas using the loaded Gate52Tile `FontFace`. The 3D flip is approximated with two `scaleY` ops anchored at the hinge:
  - Top half: `scaleY = cos(progress · π/2)` during the first half of `landingMs`.
  - Bottom half: `scaleY = sin((progress − 0.5) · π)` during the second half.
  - At our tile sizes, visually indistinguishable from the CSS `rotateX`.
- `recordAnimation(spec, fps, sink)` — walks `t = 0, 1/fps, ... totalMs/1000`, calls `renderFrame`, hands each frame to the sink.

### `encoders/` — one interface, four sinks.

```ts
interface FrameSink {
  add(canvas: HTMLCanvasElement, durationMs: number): Promise<void>;
  finish(): Promise<Blob>;
}
```

- `gif.ts` — `gif.js` in a Web Worker. Per-design palette quantization (a marquee uses ≤ 16 distinct colors so GIFs stay small).
- `mp4.ts` — WebCodecs `VideoEncoder` (H.264 baseline, yuv420p) + `mp4-muxer`. Chrome / Edge / Safari 16.4+ / Firefox 130+.
- `webm.ts` — `MediaRecorder` on `canvas.captureStream(fps)`. Fallback for older Firefox.
- PNG (still image) is not a `FrameSink`; it's a one-line `renderFrame` at `t = totalMs` followed by `canvas.toBlob('image/png')`.

### `builder/` — the React shell.

- Left rail: `<ControlPanel>` — message / tile / motion / stage.
- Center: `<Stage>` rendering one `<FlapMarquee>` against the chosen background.
- Right rail: `<ExportPanel>` — format, FPS, scale, loop, progress, download.
- Single `useReducer` store. State reflected to the URL as a base64-json query param (refresh-safe, shareable, zero persistence code).

## Visual design — 52 Labs system adherence

The builder is presented as one of the 52 Labs apps. Its app-accent is **Beacon teal** (`#0E8E96`) by default; the user's chosen marquee accent does NOT change the chrome.

### Foundational rules (non-negotiable)

- **Canvas:** body background is `--lab-canvas` (`#F4F2EC`, warm paper). Never pure white, never grey.
- **Type stack:** locked. `52 Labs Display` for headings/eyebrows/labels/KPI numbers; `Barlow` for body and form controls; `52 Labs Tile` only inside `.lab-mq`; `JetBrains Mono`/`IBM Plex Mono` for code-like values (filename, query param, dimensions readout). No other faces.
- **Gold rule:** every section heading carries the 24×2 gold rule (`--lab-gold` `#FFE000`) — eyebrow's `::before`, plus a long hairline below the page header. The gold is the brand signature; preserve it.
- **Shadows:** almost none. Cards get `--lab-shadow-card` only. No glossy effects.
- **Radii:** 2/4/6 px (`--lab-r-1..3`). The marquee bezel keeps its 4 px corners; UI surfaces are 6 px.
- **Hairlines:** warm rgba ink, never pure black. Use `--lab-rule` / `--lab-rule-strong` / `--lab-rule-soft`.
- **Motion:** `--lab-t-fast` (120 ms) for state changes (hover, focus, segment switch); `--lab-t-base` (200 ms) for layout transitions. Don't invent new durations.

### Surface inventory — which primitive renders which builder surface

| Builder surface              | 52 Labs primitive                                                        | Notes                                                                |
| ---------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------- |
| Page header                  | `.lab-eyebrow` (`MOTION · MARQUEE`) + `.lab-title.lg` ("Flap builder.")  | Identical treatment to the reference HTML's `<header class="hdr">`.  |
| Page container               | The reference HTML's `.page` pattern — `max-width: 1240px; margin: 0 auto; padding: 56px 40px 96px;` over `.lab-canvas` body | NOT `.lab-shell`. The builder is a single-page work surface, not a nav app. |
| Numbered section headers     | `.sec-head` (gold-ruled): `01 · MESSAGE`, `02 · TILE`, `03 · MOTION`, `04 · EXPORT` | One per builder section. Identical grammar to the reference HTML.    |
| Section container            | `.stage` from the reference HTML's showcase styles (white card, 36 px padding, 6 px radius) | The control panels and the preview both sit in their own `.stage`.   |
| Sub-section labels inside a stage | `.stage-label` (uppercase, letter-spaced)                           | E.g. `TEXT`, `TIMING`, `BACKGROUND`.                                 |
| Form labels                  | `.lab-label`                                                             |                                                                      |
| Text input (message)         | `.lab-input`                                                             | Character counter rendered as `.lab-meta` to the right.              |
| Size, FPS, Scale, Loop, etc. | `.lab-segments` + `.lab-seg`                                             | Segmented controls everywhere a small enumerated choice is needed.   |
| Accent picker                | Row of `.lab-bullet.lg` swatches (one per app) + custom-hex `.lab-input` | Bullets are the 52 Labs route markers — perfect for accent choice.   |
| Dot variant                  | `.lab-segments` showing `PLAIN · CHEV · GOLD · NONE`                     |                                                                      |
| Sliders (rapid/landing/etc.) | Custom slider styled to match — track uses `--lab-canvas-soft`, fill uses `--app-accent`, thumb is `--lab-ink` square with `--lab-r-1`. Matches `.lab-progress` visual language. | The reference HTML's `TweakSlider` was a React component; we'll re-skin to match the system primitives. |
| Slider value readout         | `.lab-num` (display font, 13 px, tabular-nums) — same scale as a form value, not a KPI | E.g. `30 ms`. `.lab-num.kpi` is reserved for the export panel's frame counter. |
| Timing presets               | Row of `.lab-btn.ghost.sm`: `Snappy · Default · Languid`                 |                                                                      |
| Replay / primary actions     | `.lab-btn.primary` (ink-on-paper) for "Render", `.lab-btn.accent` (gold-on-ink) for "Replay" | One primary + one accent per surface, max.                            |
| Secondary actions            | `.lab-btn.ghost` for "Reset", `.lab-btn.quiet` for "Copy URL"            |                                                                      |
| Status / unsupported notice  | `.lab-chip.warn` (e.g. "MP4 unavailable — falling back to WebM")         |                                                                      |
| Out-of-charset warning       | `.lab-chip.bad` listing offending characters                             |                                                                      |
| FPS / Scale / Format readout in export panel | `.lab-plate` (numeric platform-style plate)              | E.g. `[ 30 FPS ]`, `[ 2× ]`.                                         |
| Render progress              | `.lab-progress` with frame count as `.lab-num.kpi.compact` to the right  | The one place a KPI scale is used in the builder.                    |
| Export filename / URL share  | `.lab-mono`                                                              |                                                                      |
| Export success card          | `.lab-card.tinted` with a "Download" `.lab-btn.primary`                  |                                                                      |
| Footer                       | `.footnote` pattern from reference HTML: design-system label + `.lab-mq.sm` "52 LABS" nameplate with gold dot | This makes the app self-identify as part of the suite.               |
| Background of the stage      | `.lab-card` (the user can switch to `.dark` per their `background` choice — that affects the stage only, not the builder chrome) | The chrome itself never goes dark.                                   |

### Page layout

```
┌──────────────────────────────────────────────────────────────────────────┐
│  MOTION · MARQUEE                                                        │
│  Flap                                                                    │
│  builder.                          ────── gold rule ──────               │
│  Design a Gate52 split-flap and export it as a GIF or MP4.               │
├──────────────────────────────────────────────────────────────────────────┤
│ ┌────────────────────┐  ┌────────────────────────┐  ┌─────────────────┐ │
│ │ 01 · MESSAGE       │  │                        │  │ 04 · EXPORT     │ │
│ │ [text input]       │  │                        │  │ Format [GIF|MP4]│ │
│ │ length: ●─────○ 8  │  │   ┌──────────────┐    │  │ FPS    [24|30|60│ │
│ │                    │  │   │  ▣ B E A C O N    │ │  │ Scale  [1×|2×|3×│ │
│ │ 02 · TILE          │  │   └──────────────┘    │  │ Loop   [once|loop│ │
│ │ size  [sm|md|lg|xl]│  │                        │  │                 │ │
│ │ dot   [plain|chev|]│  │   [▶ Replay] [Trigger] │  │  ┌────────────┐ │ │
│ │ accent ● ● ● ● ●   │  │                        │  │  │ Render     │ │ │
│ │                    │  │                        │  │  └────────────┘ │ │
│ │ 03 · MOTION        │  │                        │  │  progress ───── │ │
│ │ rapid    ●──── 30  │  │                        │  │  ↓ Download     │ │
│ │ landing  ●──── 300 │  │                        │  │                 │ │
│ │ entry    ●──── 350 │  │                        │  │                 │ │
│ │ Snappy Default Lang│  │                        │  │                 │ │
│ └────────────────────┘  └────────────────────────┘  └─────────────────┘ │
│                                                                          │
│        ─────── 52 LABS · PLATFORM DESIGN SYSTEM ───────  [▣ 52 LABS]    │
└──────────────────────────────────────────────────────────────────────────┘
```

Max content width: 1240 px (matches the reference HTML's `.page`). The center stage stretches to fill what the two rails don't take. On viewports below 1024 px the rails collapse to the bottom; below 720 px the controls become a single column. Mobile is best-effort, not polished.

### Dark mode

Not in scope. The 52 Labs dark variant exists for "now playing" surfaces; the builder is a working surface and stays in the paper-light theme. The user can pick a dark *stage background* for their marquee — that only affects the preview/export, not the chrome.

### Style implementation

`src/styles/tokens.css` and `src/styles/flap.css` are imported verbatim from the reference HTML's first two `<style>` blocks, with two trims:

1. Drop the `data-app="…"` blocks for apps the builder doesn't use (we keep `beacon` for self-identification plus all the accents the user can pick, which is all of them — so this trim is essentially a no-op; keep them all).
2. Drop the per-app aliases that have nothing to do with this app (`[data-app="terminal"]`, `[data-app="union"]`, `[data-app="dispatch"]`, `[data-app="signal"]` already collapse to existing accents, so this also turns out to be a no-op).

Net: we ship the system file as-is. `src/styles/app.css` only contains the page-shell grid (`.hdr`, `.sec`, `.sec-head`, `.stage`, `.footnote`, and the three-column builder layout). Everything else uses the system primitives as-imported.

## Data model

```ts
type MarqueeSpec = {
  text: string;                        // normalized to uppercase before rendering
  length: number;                      // tile count; if > text.length, padded with spaces; if < text.length, text is truncated.

  size: 'sm' | 'md' | 'lg' | 'xl';     // 22 / 30 / 42 / 60 px tile

  accent:                              // dot color
    | 'beacon' | 'radar' | 'penn' | 'contracts'
    | 'minnow' | 'trackr' | 'breaker' | 'counts'
    | 'gold'   | { custom: string };   // custom must be a 3- or 6-digit hex (e.g. '#E5AE00')

  dot: 'plain' | 'chev' | 'gold' | 'none';

  timing: {
    rapidMs:   number;                 // per fast-cycle frame    (10–120, default 30)
    landingMs: number;                 // final flip duration     (120–900, default 300)
    entryMs:   number;                 // delay before row starts (0–1200, default 350)
    stagger:   number;                 // ms between tile starts  (0–80,   default 0)
  };

  trigger: 'onLoad' | 'onHover' | 'manual';      // preview only; export always plays once.

  background: { kind: 'canvas' | 'card' | 'dark' | 'custom'; color?: string };
};
```

Per-tile timeline derived from the spec:

```
tile[i] = {
  startMs:  entryMs + i * stagger,
  cycles:   [c1, c2, c3, ...],          // distance-aware rapid path
  cycleEnd: startMs + cycles.length * rapidMs,
  finalChar: spec.text[i],
  doneMs:   cycleEnd + landingMs,
}
totalMs = max(tile.doneMs) + 200ms tail
```

## Control panel — fields & grouping

1. **Message** — text input + character counter. Length slider (1–24) defaults to `text.length`; increasing pads with spaces, decreasing truncates. Lowercase is uppercased automatically (Gate52Tile is all-caps). Out-of-charset chars get a chip warning naming the offenders (Gate52Tile supports `A–Z`, `0–9`, space, `.`, `,`, `!`, `?`, `-`, `:`, `/`, `&`).
2. **Tile** — size segmented (`SM MD LG XL`); dot segmented (`PLAIN CHEV GOLD NONE`); accent: 8 app swatches + gold + custom hex.
3. **Motion** — three sliders (`rapid`, `landing`, `entry`) + a `stagger` slider, plus a preset row: `Snappy · Default · Languid`.
4. **Stage** — background picker (paper canvas / white card / dark / custom color).

A `▶ Replay` button is always visible. The `trigger` selector controls how the preview fires (load / hover / manual button).

## Export panel — UX

```
Format    [ GIF | MP4 | WebM | PNG ]
FPS       [ 24 | 30 | 60 ]                    (hidden for PNG)
Scale     [ 1× | 2× | 3× ]                    (resolution multiplier)
Loop      [ once | loop ]                     (GIF only; MP4 plays once)
─────────────────────────────────────
Render →  [████████████░░░] 612 / 900 frames
          Download split-flap-BEACON.gif
```

- Progress reported per frame; render is cancellable.
- Filename auto-derived from text + accent: `split-flap-<TEXT>-<accent>.<ext>`.

## Why this kills the old bugs

The old `sample-file/utils/videoExportUtils.ts` recorded the live DOM via `MediaRecorder` while `html2canvas` re-rasterized CSS `rotateX` into flat images — which it can't do faithfully. Frame timing drifted, Safari was choppy, GIFs needed a separate transcoder.

The new pipeline never touches the DOM. It has its own state machine, its own renderer, and emits exact frames at exact intervals. The same renderer produces thumbnails, GIF, MP4, WebM, and PNG.

## File layout (after deletion of `sample-file/` and APM scaffolding)

```
/
├── index.html                  # Vite entry
├── package.json
├── tsconfig.json
├── vite.config.ts
├── public/
│   └── fonts/
│       ├── Gate52Tile-Regular.woff2       # tile glyphs (the marquee)
│       ├── Gate52Tile-Regular.woff        # fallback
│       ├── Gate52Display-Regular.woff2    # headings, eyebrows, labels, KPI numerics
│       ├── Gate52Display-Regular.woff     # fallback
│       └── Barlow-*.woff2                 # 300/400/500/600/700 + italic — body text
│                                          # (Barlow comes via Google Fonts CDN in dev; self-hosted woff2 in prod build)
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── styles/
│   │   ├── labs.css             # 52 Labs design system, imported verbatim from reference HTML's first <style> block (tokens, type, cards, buttons, chips, forms, segments, plates, bullets, etc.)
│   │   ├── flap.css             # .lab-mq + .lab-flap CSS (preview only) — second <style> block from reference HTML
│   │   └── app.css              # builder shell only: .page, .hdr, .sec, .sec-head, .stage, .stage-head, .stage-label, .footnote, plus the three-column rails grid
│   ├── flap-core/
│   │   ├── charset.ts
│   │   ├── timing.ts
│   │   ├── state.ts
│   │   └── __tests__/
│   ├── flap-render-dom/
│   │   ├── FlapMarquee.tsx
│   │   └── useFlapAnimation.ts
│   ├── flap-render-canvas/
│   │   ├── renderFrame.ts
│   │   ├── recordAnimation.ts
│   │   └── __tests__/
│   ├── encoders/
│   │   ├── index.ts             # FrameSink
│   │   ├── gif.ts
│   │   ├── mp4.ts
│   │   └── webm.ts
│   ├── builder/
│   │   ├── store.ts             # useReducer + URL-sync
│   │   ├── ControlPanel.tsx
│   │   ├── Stage.tsx
│   │   ├── ExportPanel.tsx
│   │   └── controls/
│   └── types.ts
├── docs/
│   └── superpowers/specs/
│       └── 2026-05-14-split-flap-builder-design.md
└── README.md
```

### Being deleted

- `sample-file/` (buggy CRA app).
- `Implementation_Plan.md`, `Memory/`, `prompts/`, `.cursor/rules/`, `docs/0*.md`, `assets/apm-graph.png`, `assets/cobuter-man.png` — APM template scaffolding from the starter; not relevant to this project.

### Being kept

- `LICENSE`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`.
- `.git/`, `.github/`.

## Dependencies

```
react ^18
react-dom ^18
gif.js ^0.2
mp4-muxer ^5

devDependencies:
typescript ^5
vite ^5
@vitejs/plugin-react
vitest ^2
@testing-library/react ^16
```

Explicitly NOT used: `html2canvas`, `react-split-flap-effect`, `file-saver`, `lodash.debounce`, `prop-types`, `react-scripts`.

## Testing strategy

Small and load-bearing only.

- `flap-core/timing.ts` — table-driven: distance from `A → Z`, wraparound, length-mismatched text, empty string. ~12 cases.
- `flap-core/state.ts` — given `t` and a precomputed timeline, the returned `TileVisual` is exact at representative timestamps. ~8 cases.
- `flap-render-canvas/renderFrame.ts` — render a tiny 4-tile canvas at a few key timestamps; snapshot PNG bytes. Catches flip-math regressions.
- `encoders/gif.ts` — end-to-end: render a 3-tile 12-frame animation, encode, assert the blob starts with `GIF89a` and is non-trivial size.

No E2E. The builder UI stays under the integration-test threshold; verified by hand.

## Browser support

| Format | Chrome | Edge | Safari 16.4+ | Firefox |
| ------ | :----: | :--: | :----------: | :-----: |
| GIF    |   ✓    |  ✓   |      ✓       |    ✓    |
| PNG    |   ✓    |  ✓   |      ✓       |    ✓    |
| MP4    |   ✓    |  ✓   |      ✓       | 130+ (older falls back to WebM) |
| WebM   |   ✓    |  ✓   |   not in 16  |    ✓    |

When the chosen format isn't supported in the current browser the UI shows a small note and offers the closest alternative.
