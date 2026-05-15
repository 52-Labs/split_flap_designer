# Split-Flap Builder Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A web app to design a single Gate52-style split-flap marquee animation and export it as GIF / MP4 / WebM / PNG, with the builder UI itself rendered in the 52 Labs Platform Design System.

**Architecture:** Fresh Vite + React 18 + TypeScript. One timing model (`flap-core`) drives two renderers (live DOM preview and offscreen canvas exporter), so preview and export are always in sync. Frames go through a tiny `FrameSink` interface so GIF / MP4 / WebM each plug in without touching the renderer.

**Tech Stack:** Vite 5, React 18, TypeScript 5, Vitest 2, `gif.js`, `mp4-muxer`, WebCodecs, MediaRecorder. No `html2canvas`, no `react-split-flap-effect`, no CRA.

**Reference material (READ FIRST):**
- Design spec: `docs/superpowers/specs/2026-05-14-split-flap-builder-design.md` (authoritative).
- Reference HTML: `/Users/mikemauer/Downloads/Flap Animation _offline_.html` — the 52 Labs marquee demo. Its first `<style>` block IS the design system; its second `<style>` block IS the flap CSS.
- Reference JS engine (extracted to `/tmp/flap-animate.js` during planning): the canonical algorithm for `getCharacterPath`, the four-half Flap class, and the lockstep step loop. Pasted into Task B3 / B4 as needed; consult it directly if anything is ambiguous.
- Fonts: `/Users/mikemauer/Projects/Gate 52 Font/fonts/` — Gate52Tile, Gate52TileMono, Gate52Display in `.otf` / `.woff` / `.woff2`.

**Conventions used in this plan:**
- `tile.something` means "the value of `something` for that tile" — see types in Task B1.
- `CHARS` is the constant `' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,!?-'` (43 chars). Defined in Task B2.
- Test framework: Vitest. `npm test` runs all tests; `npx vitest run <path>` runs one file.

---

## Phase A — Foundation (scaffold, design system, app shell)

The end state of Phase A is: `npm run dev` shows the page header (`MOTION · MARQUEE` eyebrow + "Flap builder." title + gold rule + paper canvas background + the 52 LABS footer nameplate). No interactivity yet, but the typography and layout look like they belong to the 52 Labs suite.

### Task A1: Wipe old scaffolding

**Files:**
- Delete: `sample-file/`
- Delete: `Implementation_Plan.md`, `Memory/`, `prompts/`, `.cursor/rules/`, `assets/apm-graph.png`, `assets/cobuter-man.png`, `docs/00_Introduction.md`, `docs/01_Workflow_Overview.md`, `docs/02_Getting_Started.md`, `docs/03_Core_Concepts.md`, `docs/04_Cursor_Integration_Guide.md`, `docs/06_Troubleshooting.md`, `CHANGELOG.md`
- Keep: `LICENSE`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `.git/`, `.github/`, `README.md` (will be rewritten in Task F3), the design system PDF in `docs/`, `docs/superpowers/`.

- [ ] **Step 1: Remove APM scaffolding and the old sample app**

```bash
cd /Users/mikemauer/Projects/split_flap_designer
git rm -r sample-file Memory prompts .cursor/rules \
  Implementation_Plan.md \
  assets/apm-graph.png assets/cobuter-man.png \
  docs/00_Introduction.md docs/01_Workflow_Overview.md \
  docs/02_Getting_Started.md docs/03_Core_Concepts.md \
  docs/04_Cursor_Integration_Guide.md docs/06_Troubleshooting.md \
  CHANGELOG.md
rmdir assets 2>/dev/null || true   # remove only if now empty
```

- [ ] **Step 2: Verify only intentional files remain**

```bash
ls -A
```

Expected: `.git`, `.github`, `CODE_OF_CONDUCT.md`, `CONTRIBUTING.md`, `LICENSE`, `README.md`, `docs/`. No `sample-file/`, no `Memory/`, no `prompts/`, no `Implementation_Plan.md`.

- [ ] **Step 3: Commit**

```bash
git commit -m "Remove APM scaffolding and CRA sample app

Project is being rebuilt as a Vite app from a fresh design spec."
```

### Task A2: Initialize Vite + React + TS + Vitest

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/App.tsx`, `.gitignore`

- [ ] **Step 1: Initialize package.json with exact dependencies**

Create `package.json`:

```json
{
  "name": "split-flap-builder",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "gif.js": "^0.2.0",
    "mp4-muxer": "^5.1.5"
  },
  "devDependencies": {
    "@types/react": "^18.3.12",
    "@types/react-dom": "^18.3.1",
    "@types/gif.js": "^0.2.5",
    "@vitejs/plugin-react": "^4.3.4",
    "typescript": "^5.6.3",
    "vite": "^5.4.11",
    "vitest": "^2.1.5",
    "happy-dom": "^15.11.6"
  }
}
```

Run:
```bash
npm install
```

Expected: installs cleanly, creates `node_modules/` and `package-lock.json`.

- [ ] **Step 2: Add tsconfig.json**

Create `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable", "WebWorker"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "isolatedModules": true,
    "esModuleInterop": true,
    "resolveJsonModule": true,
    "allowImportingTsExtensions": false,
    "noEmit": true,
    "types": ["vite/client"]
  },
  "include": ["src", "vite.config.ts"]
}
```

- [ ] **Step 3: Add vite.config.ts**

Create `vite.config.ts`:

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'happy-dom',
    globals: false,
  },
  worker: {
    format: 'es',
  },
});
```

Note: `vitest` reads the `test` block from `vite.config.ts`, so no separate `vitest.config.ts` is needed.

- [ ] **Step 4: Add .gitignore**

Create `.gitignore`:

```
node_modules/
dist/
.vite/
.DS_Store
*.log
```

- [ ] **Step 5: Add index.html**

Create `index.html`:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>52 Labs · Split-Flap Builder</title>
  </head>
  <body data-app="beacon">
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 6: Add src/main.tsx and src/App.tsx**

Create `src/main.tsx`:

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

Create `src/App.tsx`:

```tsx
export default function App() {
  return <div>Split-flap builder — bootstrap</div>;
}
```

- [ ] **Step 7: Verify dev server boots**

```bash
npm run dev
```

Expected: Vite prints `Local: http://localhost:5173/`. Opening that URL in a browser shows the text "Split-flap builder — bootstrap". Kill the dev server (`Ctrl-C`) before continuing.

- [ ] **Step 8: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: no output (zero errors).

- [ ] **Step 9: Commit**

```bash
git add package.json package-lock.json tsconfig.json vite.config.ts \
        index.html .gitignore src/main.tsx src/App.tsx
git commit -m "Scaffold Vite + React + TypeScript + Vitest"
```

### Task A3: Install Gate52 fonts and Barlow

**Files:**
- Create: `public/fonts/Gate52Tile-Regular.woff2`, `Gate52Tile-Regular.woff` (copies)
- Create: `public/fonts/Gate52Display-Regular.woff2`, `Gate52Display-Regular.woff` (copies)
- Create: `public/fonts/Gate52TileMono-Regular.woff2`, `Gate52TileMono-Regular.woff` (copies)
- Create: `src/styles/fonts.css`

- [ ] **Step 1: Copy the Gate52 font files into public/fonts/**

```bash
mkdir -p public/fonts
cp "/Users/mikemauer/Projects/Gate 52 Font/fonts/Gate52Tile-Regular.woff2" public/fonts/
cp "/Users/mikemauer/Projects/Gate 52 Font/fonts/Gate52Tile-Regular.woff"  public/fonts/
cp "/Users/mikemauer/Projects/Gate 52 Font/fonts/Gate52Display-Regular.woff2" public/fonts/
cp "/Users/mikemauer/Projects/Gate 52 Font/fonts/Gate52Display-Regular.woff"  public/fonts/
cp "/Users/mikemauer/Projects/Gate 52 Font/fonts/Gate52TileMono-Regular.woff2" public/fonts/
cp "/Users/mikemauer/Projects/Gate 52 Font/fonts/Gate52TileMono-Regular.woff"  public/fonts/
ls public/fonts/
```

Expected: six `.woff2`/`.woff` files listed.

- [ ] **Step 2: Create src/styles/fonts.css**

This declares the font faces with self-hosted Gate52 and CDN-hosted Barlow (single network round trip in dev; we self-host in prod via Step 3 of Task F3 if needed).

Create `src/styles/fonts.css`:

```css
@import url('https://fonts.googleapis.com/css2?family=Barlow:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400&display=swap');

@font-face {
  font-family: '52 Labs Display';
  src: url('/fonts/Gate52Display-Regular.woff2') format('woff2'),
       url('/fonts/Gate52Display-Regular.woff')  format('woff');
  font-weight: 400 900;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: '52 Display';
  src: url('/fonts/Gate52Display-Regular.woff2') format('woff2'),
       url('/fonts/Gate52Display-Regular.woff')  format('woff');
  font-weight: 400 900;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: '52 Labs Tile';
  src: url('/fonts/Gate52Tile-Regular.woff2') format('woff2'),
       url('/fonts/Gate52Tile-Regular.woff')  format('woff');
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: '52 Tile';
  src: url('/fonts/Gate52Tile-Regular.woff2') format('woff2'),
       url('/fonts/Gate52Tile-Regular.woff')  format('woff');
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
```

- [ ] **Step 3: Import fonts.css from src/main.tsx**

Modify `src/main.tsx`:

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/fonts.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

- [ ] **Step 4: Verify fonts load**

```bash
npm run dev
```

Open `http://localhost:5173/`. Open DevTools → Network → filter by "Font". Reload. Expected: three Gate52 woff2 files load (200 OK), Barlow files load from Google. Kill dev server.

- [ ] **Step 5: Commit**

```bash
git add public/fonts src/styles/fonts.css src/main.tsx
git commit -m "Install Gate52 font faces and Barlow body font"
```

### Task A4: Import the 52 Labs design system CSS verbatim

The reference HTML's first `<style>` block IS the design system. We copy it into `src/styles/labs.css` with two small adjustments: rewrite the manifest-UUID font URLs to point at `/fonts/...`, and drop the JS-bundler-specific `@font-face` for the UUID-loaded Barlow `.ttf` (we use Google Fonts CDN instead, per Task A3).

The reference HTML's second `<style>` block is the flap animation CSS. We copy it into `src/styles/flap.css` unchanged.

**Files:**
- Create: `src/styles/labs.css`
- Create: `src/styles/flap.css`

- [ ] **Step 1: Extract the two CSS blocks from the reference HTML**

```bash
cd /Users/mikemauer/Projects/split_flap_designer
node -e "
const fs = require('fs');
const html = fs.readFileSync('/Users/mikemauer/Downloads/Flap Animation _offline_.html', 'utf8');
const tplMatch = html.match(/<script type=\"__bundler\/template\">\s*([\s\S]*?)\s*<\/script>/);
const tpl = JSON.parse(tplMatch[1]);
const styles = [...tpl.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m => m[1]);
// styles[0] = labs.css; styles[1] = flap.css; styles[2] = page-specific styles (used in A5).
fs.mkdirSync('src/styles', { recursive: true });
fs.writeFileSync('src/styles/labs.css', styles[0].trim() + '\n');
fs.writeFileSync('src/styles/flap.css', styles[1].trim() + '\n');
fs.writeFileSync('/tmp/page-styles.css', styles[2].trim() + '\n');
console.log('labs.css:', styles[0].length, 'flap.css:', styles[1].length, 'page-styles:', styles[2].length);
"
```

Expected: three lengths printed (roughly 35 KB / 5 KB / 6 KB).

- [ ] **Step 2: Rewrite the font URLs in labs.css to local paths**

The labs.css `@font-face` blocks reference manifest UUIDs (e.g. `url("e541d775-…")`). Replace them with local `/fonts/...` paths. The `fonts.css` already declares the active `@font-face` rules; remove the now-redundant declarations from `labs.css` entirely:

Open `src/styles/labs.css`. Delete every `@font-face { ... }` block at the top of the file (six of them — three `@font-face` for Display variants, three for Tile variants, six for Barlow weights). The file should now start at the comment header `/* ============================================================================ TOKENS — LIGHT ...`.

Use a search-and-replace or text-editor multi-cursor. To verify:

```bash
grep -c '@font-face' src/styles/labs.css
```

Expected: `0`.

- [ ] **Step 3: Import both stylesheets from main.tsx**

Modify `src/main.tsx` (add the two new imports after fonts.css):

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/fonts.css';
import './styles/labs.css';
import './styles/flap.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

- [ ] **Step 4: Verify the design system loads**

Modify `src/App.tsx` (a small visual smoke test):

```tsx
export default function App() {
  return (
    <div className="lab" style={{ padding: 40 }}>
      <span className="lab-eyebrow">Motion · Marquee</span>
      <h1 className="lab-title lg" style={{ marginTop: 16 }}>Design system loaded.</h1>
      <hr className="lab-rule" style={{ marginTop: 16 }} />
      <p className="lab-body" style={{ marginTop: 16 }}>
        If you can read this in Barlow, with the title in 52 Labs Display and a 24×3 gold rule above, the system is wired.
      </p>
    </div>
  );
}
```

Run `npm run dev` and visually verify: warm paper background, Barlow body text, Display heading, gold rule. Kill server.

- [ ] **Step 5: Commit**

```bash
git add src/styles/labs.css src/styles/flap.css src/main.tsx src/App.tsx
git commit -m "Import 52 Labs design system and flap CSS"
```

### Task A5: Create app.css for the builder shell

The reference HTML's third `<style>` block contains `.page`, `.hdr`, `.sec`, `.sec-head`, `.stage`, `.stage-head`, `.stage-label`, `.stage-note`, `.footnote`, plus `grid-apps`, `app-cell`, `.ctrl`, `pre.code`, `.hero-marquee`, `.now-playing`, `.source-pill`. We're keeping `.page`, `.hdr`, `.sec`, `.sec-head`, `.stage`, `.stage-head`, `.stage-label`, `.stage-note`, `.footnote`, `.ctrl`, `.source-pill`, and `.row`. The rest (showcase grid, code blocks, hero, now-playing) belongs to the demo, not our builder; drop them. We add a `.builder-grid` for the three-column rails.

**Files:**
- Create: `src/styles/app.css`

- [ ] **Step 1: Write app.css**

Create `src/styles/app.css`:

```css
/* ============================================================================
   BUILDER SHELL — adapts the reference HTML's .page / .hdr / .sec / .stage
   primitives plus a three-column rails grid.
============================================================================ */

html, body { margin: 0; padding: 0; background: var(--lab-canvas); }
body {
  font-family: var(--lab-font-body);
  color: var(--lab-ink-2);
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

.page { max-width: 1240px; margin: 0 auto; padding: 56px 40px 96px; }

/* ── Header ────────────────────────────────────────────────────────── */
.hdr {
  display: grid;
  grid-template-columns: 1fr 380px;
  gap: 48px;
  align-items: flex-end;
  border-bottom: 1px solid var(--lab-rule);
  padding-bottom: 28px;
  margin-bottom: 56px;
}
.hdr h1 {
  font-family: var(--lab-font-display);
  font-weight: 700;
  text-transform: uppercase;
  font-size: 88px;
  line-height: 0.92;
  letter-spacing: -0.02em;
  color: var(--lab-ink);
  margin: 16px 0 0;
}
.hdr .lede {
  color: var(--lab-ink-3);
  font-size: 15px;
  line-height: 1.6;
  padding-bottom: 8px;
}
.hdr .lede strong { color: var(--lab-ink); font-weight: 600; }

/* ── Section frame ─────────────────────────────────────────────────── */
.sec { margin-top: 56px; }
.sec-head {
  display: grid;
  grid-template-columns: 1fr 380px;
  gap: 32px;
  align-items: flex-end;
  margin-bottom: 20px;
  border-bottom: 1px solid var(--lab-rule);
  padding-bottom: 12px;
}
.sec-head .num {
  font-family: var(--lab-font-display);
  font-size: 11px; font-weight: 700; letter-spacing: 0.22em;
  text-transform: uppercase; color: var(--lab-ink-4);
  margin-bottom: 10px;
  display: inline-flex; align-items: center; gap: 12px;
}
.sec-head .num::before {
  content: ""; width: 24px; height: 2px; background: var(--lab-gold);
}
.sec-head h2 {
  font-family: var(--lab-font-display);
  font-size: 28px; font-weight: 700; text-transform: uppercase;
  letter-spacing: -0.005em; line-height: 1; color: var(--lab-ink);
  margin: 0;
}
.sec-head .r { color: var(--lab-ink-3); font-size: 13px; line-height: 1.55; padding-bottom: 2px; }
.sec-head .r strong { color: var(--lab-ink); font-weight: 600; }

/* ── Showcase / panel card ─────────────────────────────────────────── */
.stage {
  background: var(--lab-card);
  border: 1px solid var(--lab-rule);
  border-radius: var(--lab-r-3);
  padding: 28px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.stage.dark {
  background: #0A0A0A;
  border-color: rgba(245,243,238,0.08);
}
.stage-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
.stage-label {
  font-family: var(--lab-font-display);
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.18em;
  color: var(--lab-ink-4);
}
.stage-note {
  font-family: var(--lab-font-body);
  font-size: 12px;
  color: var(--lab-ink-4);
}

/* ── Row helper (used inside stages) ───────────────────────────────── */
.row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
}
.row.tight { gap: 8px; }
.row.center { justify-content: center; }

/* ── Action footer inside a stage ──────────────────────────────────── */
.ctrl {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 4px;
  padding-top: 14px;
  border-top: 1px dashed var(--lab-rule-strong);
}

/* ── Footer ────────────────────────────────────────────────────────── */
.footnote {
  margin-top: 80px;
  border-top: 1px solid var(--lab-rule);
  padding-top: 24px;
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: flex-end;
  color: var(--lab-ink-4);
  font-size: 12px;
}

/* ── Provenance pill ───────────────────────────────────────────────── */
.source-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 9px;
  border: 1px solid var(--lab-rule-strong);
  border-radius: 999px;
  font-family: var(--lab-font-mono);
  font-size: 10.5px;
  color: var(--lab-ink-3);
  background: var(--lab-card);
}
.source-pill::before {
  content: "";
  width: 6px; height: 6px;
  background: var(--lab-gold);
  border-radius: 999px;
}

/* ============================================================================
   BUILDER LAYOUT — three rails: controls / stage / export.
============================================================================ */
.builder-grid {
  display: grid;
  grid-template-columns: 320px 1fr 320px;
  gap: 20px;
  align-items: start;
}

.builder-stack {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

/* Each control section sits in its own .stage; .stage-section adds a numbered
   header pattern that mirrors .sec-head but at panel scale. */
.stage-section .stage-num {
  font-family: var(--lab-font-display);
  font-size: 10px; font-weight: 700; letter-spacing: 0.22em;
  text-transform: uppercase; color: var(--lab-ink-4);
  display: inline-flex; align-items: center; gap: 10px;
  margin-bottom: 4px;
}
.stage-section .stage-num::before {
  content: ""; width: 18px; height: 2px; background: var(--lab-gold);
}
.stage-section h3 {
  font-family: var(--lab-font-display);
  font-size: 16px; font-weight: 700; text-transform: uppercase;
  letter-spacing: 0; line-height: 1; color: var(--lab-ink);
  margin: 0;
}

/* Field stack within a section. */
.field { display: flex; flex-direction: column; gap: 6px; }
.field-row { display: flex; align-items: center; gap: 10px; justify-content: space-between; }
.field-row .lab-label { margin-bottom: 0; }

/* ── Responsive: collapse rails below 1024px ───────────────────────── */
@media (max-width: 1024px) {
  .builder-grid { grid-template-columns: 1fr; }
}
```

- [ ] **Step 2: Import app.css from main.tsx**

Modify `src/main.tsx`:

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/fonts.css';
import './styles/labs.css';
import './styles/flap.css';
import './styles/app.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

- [ ] **Step 3: Verify the shell renders**

Modify `src/App.tsx`:

```tsx
export default function App() {
  return (
    <div className="lab page">
      <header className="hdr">
        <div>
          <span className="lab-eyebrow">Motion · Marquee</span>
          <h1>Flap<br />builder.</h1>
        </div>
        <p className="lede">
          Design a <strong>Gate52</strong> split-flap marquee and export it as
          a GIF or MP4. The look is locked to the 52 Labs system; the motion
          is the same four-half, two-phase flip the rest of the suite uses.
        </p>
      </header>

      <div className="builder-grid">
        <aside className="builder-stack">
          <div className="stage stage-section">
            <span className="stage-num">01 · MESSAGE</span>
            <h3>Text</h3>
            <p className="stage-note">Controls go here in Task C4.</p>
          </div>
        </aside>
        <main className="stage" style={{ minHeight: 320, alignItems: 'center', justifyContent: 'center' }}>
          <span className="stage-note">Preview goes here in Task C5.</span>
        </main>
        <aside className="builder-stack">
          <div className="stage stage-section">
            <span className="stage-num">04 · EXPORT</span>
            <h3>Render</h3>
            <p className="stage-note">Export controls go here in Task E6.</p>
          </div>
        </aside>
      </div>

      <footer className="footnote">
        <div>
          <div className="stage-label" style={{ marginBottom: 6 }}>52 Labs · Split-Flap Builder</div>
          <span>v0.1</span>
        </div>
        <div className="lab-mq sm">
          <span className="lab-mq-dot gold"></span>
          <span className="lab-mq-text">52 LABS</span>
        </div>
      </footer>
    </div>
  );
}
```

Run `npm run dev` and visually verify:
- Warm paper canvas background.
- Header reads `MOTION · MARQUEE` (eyebrow with gold tick) above `FLAP BUILDER.` (large Display caps).
- Three columns: a 320-px left rail with one `01 · MESSAGE` section, a center stage, a 320-px right rail with `04 · EXPORT`.
- Footer at the bottom shows `52 LABS · SPLIT-FLAP BUILDER` and a small `52 LABS` nameplate marquee with a gold dot.

Kill the dev server.

- [ ] **Step 4: Commit**

```bash
git add src/styles/app.css src/main.tsx src/App.tsx
git commit -m "Build 52 Labs page shell: header, three rails, footer"
```

---

## Phase B — flap-core (pure logic, TDD)

End state: `npm test` runs and all of `timing.test.ts`, `state.test.ts`, `charset.test.ts` pass. No React, no DOM, no canvas — these are pure functions only.

### Task B1: types.ts — shared types

**Files:**
- Create: `src/types.ts`

- [ ] **Step 1: Write the types**

Create `src/types.ts`:

```ts
/* ============================================================================
   Shared types. Nothing here imports React or browser globals.
============================================================================ */

export type Size = 'sm' | 'md' | 'lg' | 'xl';

export const APP_KEYS = [
  'beacon', 'radar', 'penn', 'contracts',
  'minnow', 'trackr', 'breaker', 'counts',
] as const;
export type AppKey = (typeof APP_KEYS)[number];

export type Accent = AppKey | 'gold' | { custom: string };

export type DotVariant = 'plain' | 'chev' | 'gold' | 'none';

export type Trigger = 'onLoad' | 'onHover' | 'manual';

export type BackgroundKind = 'canvas' | 'card' | 'dark' | 'custom';
export interface Background {
  kind: BackgroundKind;
  /** Required iff kind === 'custom'. Hex string like '#0E8E96'. */
  color?: string;
}

export interface Timing {
  /** Per fast-cycle frame, ms. 10–120. */
  rapidMs: number;
  /** Final flip duration, ms. 120–900. */
  landingMs: number;
  /** Delay before the row starts, ms. 0–1200. */
  entryMs: number;
  /** Ms between adjacent tile starts. 0 = lockstep. 0–80. */
  stagger: number;
}

export interface MarqueeSpec {
  text: string;
  length: number;
  size: Size;
  accent: Accent;
  dot: DotVariant;
  timing: Timing;
  trigger: Trigger;
  background: Background;
}

/* ── Derived from MarqueeSpec by flap-core/timing.ts ──────────────── */

export interface TileTimeline {
  /** ms from t=0 that this tile begins its first flip. */
  startMs: number;
  /**
   * The character path. Each entry is the value the tile shows AFTER that
   * step's flip. The last entry is the settled character. May be empty if
   * the previous and target characters are equal (no animation).
   */
  path: string[];
  /** ms at which the tile is fully settled (= startMs + (path.length-1)*rapidMs + landingMs). */
  doneMs: number;
}

export interface Timeline {
  /** Per-tile timelines, indexed by tile position. */
  tiles: TileTimeline[];
  /** ms at which every tile is settled, plus a 200 ms tail. */
  totalMs: number;
}

/* ── Per-frame visual state for one tile ──────────────────────────── */

export type TileVisual =
  | { state: 'idle';    char: string }                                                 // showing previous char, no animation yet
  | { state: 'rapid';   from: string; to: string; progress: number }                   // 0..1 within rapidMs
  | { state: 'landing'; from: string; to: string; progress: number }                   // 0..1 within landingMs
  | { state: 'settled'; char: string };                                                // fully landed

/* ── FrameSink — the encoder boundary ─────────────────────────────── */

export interface FrameSink {
  /**
   * Add one rendered frame. `durationMs` is how long the frame should be
   * displayed (= 1000 / fps for steady playback).
   */
  add(canvas: HTMLCanvasElement, durationMs: number): Promise<void>;
  /** Finalise and return the encoded blob. */
  finish(): Promise<Blob>;
  /** Optional cancellation; encoders that can't cancel mid-stream may no-op. */
  cancel(): void;
  /** Optional progress callback hook (0..1). */
  onProgress?: (p: number) => void;
}
```

- [ ] **Step 2: Verify types compile**

```bash
npx tsc --noEmit
```

Expected: zero errors.

- [ ] **Step 3: Commit**

```bash
git add src/types.ts
git commit -m "Define MarqueeSpec, Timeline, TileVisual, FrameSink types"
```

### Task B2: charset.ts — Gate52Tile character set and accent colors

**Files:**
- Create: `src/flap-core/charset.ts`
- Test: `src/flap-core/__tests__/charset.test.ts`

- [ ] **Step 1: Write the failing test**

Create `src/flap-core/__tests__/charset.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { CHARS, APP_COLORS, APP_GLYPHS, normalizeChar, isInCharset } from '../charset';
import { APP_KEYS } from '../../types';

describe('CHARS', () => {
  it('starts with space (the "blank tile")', () => {
    expect(CHARS[0]).toBe(' ');
  });
  it('contains uppercase A-Z and digits and the canonical punctuation', () => {
    expect(CHARS).toBe(' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,!?-');
  });
  it('has no duplicates', () => {
    expect(new Set(CHARS).size).toBe(CHARS.length);
  });
});

describe('APP_COLORS', () => {
  it('has one entry per APP_KEY plus "gold"', () => {
    for (const k of APP_KEYS) expect(APP_COLORS[k]).toMatch(/^#[0-9A-F]{6}$/);
    expect(APP_COLORS.gold).toBe('#FFE000');
  });
  it('matches the canonical 52 Labs palette', () => {
    expect(APP_COLORS.beacon).toBe('#0E8E96');
    expect(APP_COLORS.radar).toBe('#7B5BC4');
    expect(APP_COLORS.penn).toBe('#3551B2');
    expect(APP_COLORS.contracts).toBe('#DF5849');
    expect(APP_COLORS.minnow).toBe('#4C5566');
    expect(APP_COLORS.trackr).toBe('#E5AE00');
    expect(APP_COLORS.breaker).toBe('#8C8530');
    expect(APP_COLORS.counts).toBe('#166B45');
  });
});

describe('APP_GLYPHS', () => {
  it('returns the PUA codepoint for each app accent', () => {
    expect(APP_GLYPHS.beacon).toBe('\uE000');
    expect(APP_GLYPHS.radar).toBe('\uE001');
    expect(APP_GLYPHS.penn).toBe('\uE002');
    expect(APP_GLYPHS.minnow).toBe('\uE003');
    expect(APP_GLYPHS.contracts).toBe('\uE004');
    expect(APP_GLYPHS.trackr).toBe('\uE005');
    expect(APP_GLYPHS.breaker).toBe('\uE006');
    expect(APP_GLYPHS.counts).toBe('\uE007');
    expect(APP_GLYPHS.gold).toBe('\uE005');
  });
});

describe('normalizeChar', () => {
  it('uppercases lowercase letters', () => {
    expect(normalizeChar('a')).toBe('A');
    expect(normalizeChar('z')).toBe('Z');
  });
  it('passes through already-supported characters', () => {
    expect(normalizeChar('B')).toBe('B');
    expect(normalizeChar('5')).toBe('5');
    expect(normalizeChar('!')).toBe('!');
    expect(normalizeChar(' ')).toBe(' ');
  });
  it('returns null for unsupported characters', () => {
    expect(normalizeChar('@')).toBeNull();
    expect(normalizeChar('#')).toBeNull();
    expect(normalizeChar('é')).toBeNull();
  });
});

describe('isInCharset', () => {
  it('is true for any normalizable character', () => {
    expect(isInCharset('A')).toBe(true);
    expect(isInCharset('a')).toBe(true);
    expect(isInCharset('-')).toBe(true);
  });
  it('is false for unsupported characters', () => {
    expect(isInCharset('@')).toBe(false);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

```bash
npx vitest run src/flap-core/__tests__/charset.test.ts
```

Expected: FAIL — `Cannot find module '../charset'`.

- [ ] **Step 3: Implement charset.ts**

Create `src/flap-core/charset.ts`:

```ts
import type { Accent, AppKey } from '../types';

export const CHARS = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,!?-';

/** Canonical 52 Labs app palette. */
export const APP_COLORS: Record<AppKey | 'gold', string> = {
  beacon:    '#0E8E96',
  radar:     '#7B5BC4',
  penn:      '#3551B2',
  contracts: '#DF5849',
  minnow:    '#4C5566',
  trackr:    '#E5AE00',
  breaker:   '#8C8530',
  counts:    '#166B45',
  gold:      '#FFE000',
};

/** Gate52Tile PUA codepoints — each glyph IS a coloured tile. */
export const APP_GLYPHS: Record<AppKey | 'gold', string> = {
  beacon:    '\uE000',
  radar:     '\uE001',
  penn:      '\uE002',
  minnow:    '\uE003',
  contracts: '\uE004',
  trackr:    '\uE005',
  breaker:   '\uE006',
  counts:    '\uE007',
  gold:      '\uE005', // gold reuses the trackr yellow glyph
};

/**
 * Resolve an Accent to its hex colour, honouring the `custom` escape hatch.
 * Used by the canvas renderer where we paint the dot procedurally.
 */
export function accentColor(a: Accent): string {
  if (typeof a === 'object') return a.custom;
  return APP_COLORS[a];
}

/**
 * Normalize a single character to the Gate52Tile set: uppercase letters,
 * pass through supported chars, return null for anything else.
 */
export function normalizeChar(c: string): string | null {
  if (c.length !== 1) return null;
  const u = c.toUpperCase();
  return CHARS.includes(u) ? u : null;
}

export function isInCharset(c: string): boolean {
  return normalizeChar(c) !== null;
}

/**
 * Normalize a whole string. Unknown characters become spaces; the original
 * string and a list of offending characters are returned for warning UI.
 */
export function normalizeText(text: string): { normalized: string; rejected: string[] } {
  const rejected: string[] = [];
  let out = '';
  for (const ch of text) {
    const n = normalizeChar(ch);
    if (n === null) {
      rejected.push(ch);
      out += ' ';
    } else {
      out += n;
    }
  }
  return { normalized: out, rejected };
}
```

- [ ] **Step 4: Run the test to verify it passes**

```bash
npx vitest run src/flap-core/__tests__/charset.test.ts
```

Expected: all tests PASS (12 of 12).

- [ ] **Step 5: Commit**

```bash
git add src/flap-core/charset.ts src/flap-core/__tests__/charset.test.ts
git commit -m "flap-core/charset: Gate52 char set, app palette, normalization"
```

### Task B3: timing.ts — getCharacterPath (the path planner)

This is the canonical algorithm from the reference engine. Direct port.

**Files:**
- Create: `src/flap-core/timing.ts`
- Test: `src/flap-core/__tests__/timing-path.test.ts`

- [ ] **Step 1: Write the failing test**

Create `src/flap-core/__tests__/timing-path.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { getCharacterPath } from '../timing';
import { CHARS } from '../charset';

// CHARS = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,!?-'  (length 43)
// indices: space=0, A=1, ..., Z=26, 0=27, ..., 9=36, .=37, ,=38, !=39, ?=40, -=41
// Wait — count again: ' ' + 26 letters + 10 digits + '.,!?-' (5) = 1+26+10+5 = 42.
// (The reference DEFAULT_CHARS in flap-animate.js has exactly this string;
//  verify the length in CHARS.length once and pin to that.)

describe('getCharacterPath', () => {
  it('returns [] when from === to', () => {
    expect(getCharacterPath(CHARS, 'A', 'A')).toEqual([]);
  });
  it('returns [] when a character is not in the set', () => {
    expect(getCharacterPath(CHARS, 'A', '#')).toEqual([]);
    expect(getCharacterPath(CHARS, '#', 'A')).toEqual([]);
  });
  it('returns a direct flip for distance <= 3', () => {
    expect(getCharacterPath(CHARS, 'A', 'B')).toEqual(['B']);
    expect(getCharacterPath(CHARS, 'A', 'D')).toEqual(['D']);
  });
  it('returns rapidCycles + target for distance > 3', () => {
    // A -> Z: forward distance = 25. floor(25/3) = 8, capped at 4. So 4 intermediates + target = 5.
    const path = getCharacterPath(CHARS, 'A', 'Z');
    expect(path).toHaveLength(5);
    expect(path[path.length - 1]).toBe('Z');
    // Every intermediate must be a different character than the target and in CHARS.
    for (let i = 0; i < path.length - 1; i++) {
      expect(CHARS.includes(path[i]!)).toBe(true);
    }
  });
  it('wraps around for to-before-from', () => {
    // Z -> B: chars.length - (Z idx) + (B idx) = 42 - 26 + 2 = 18. min(4, floor(18/3)) = min(4, 6) = 4.
    const path = getCharacterPath(CHARS, 'Z', 'B');
    expect(path).toHaveLength(5);
    expect(path[path.length - 1]).toBe('B');
  });
  it('intermediates never equal the target (for cycle count > 0)', () => {
    // Run many times to be confident — the reference algorithm avoids the
    // target as an intermediate by construction.
    for (let i = 0; i < 50; i++) {
      const path = getCharacterPath(CHARS, 'A', 'Z');
      for (let j = 0; j < path.length - 1; j++) {
        expect(path[j]).not.toBe('Z');
      }
    }
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

```bash
npx vitest run src/flap-core/__tests__/timing-path.test.ts
```

Expected: FAIL — `Cannot find module '../timing'`.

- [ ] **Step 3: Implement getCharacterPath**

Create `src/flap-core/timing.ts`:

```ts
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
```

- [ ] **Step 4: Run the test to verify it passes**

```bash
npx vitest run src/flap-core/__tests__/timing-path.test.ts
```

Expected: all tests PASS (6 of 6).

- [ ] **Step 5: Commit**

```bash
git add src/flap-core/timing.ts src/flap-core/__tests__/timing-path.test.ts
git commit -m "flap-core/timing: port getCharacterPath path planner"
```

### Task B4: timing.ts — buildTimeline (per-tile schedules)

**Files:**
- Modify: `src/flap-core/timing.ts` (add function)
- Test: `src/flap-core/__tests__/timing-build.test.ts`

- [ ] **Step 1: Write the failing test**

Create `src/flap-core/__tests__/timing-build.test.ts`:

```ts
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
    timing: { rapidMs: 30, landingMs: 300, entryMs: 350, stagger: 0 },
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
    const tl = buildTimeline(spec({ timing: { rapidMs: 30, landingMs: 300, entryMs: 350, stagger: 0 } }));
    expect(tl.tiles[0]!.startMs).toBe(350);
    expect(tl.tiles[1]!.startMs).toBe(350);
  });

  it('staggers tile starts by `stagger` ms when stagger > 0', () => {
    const tl = buildTimeline(spec({ text: 'ABC', length: 3, timing: { rapidMs: 30, landingMs: 300, entryMs: 350, stagger: 40 } }));
    expect(tl.tiles[0]!.startMs).toBe(350);
    expect(tl.tiles[1]!.startMs).toBe(390);
    expect(tl.tiles[2]!.startMs).toBe(430);
  });

  it('doneMs = startMs + (path.length-1)*rapidMs + landingMs', () => {
    const tl = buildTimeline(spec({ text: 'A' /* from ' ' to 'A' is distance 1, direct flip */, length: 1 }));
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
```

- [ ] **Step 2: Run the test to verify it fails**

```bash
npx vitest run src/flap-core/__tests__/timing-build.test.ts
```

Expected: FAIL — `buildTimeline is not a function`.

- [ ] **Step 3: Add buildTimeline to timing.ts**

Append to `src/flap-core/timing.ts`:

```ts
import type { MarqueeSpec, Timeline, TileTimeline } from '../types';
import { CHARS, normalizeText } from './charset';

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
  const { rapidMs, landingMs, entryMs, stagger } = spec.timing;

  const tiles: TileTimeline[] = targets.map((target, i) => {
    const path = getCharacterPath(CHARS, ' ', target);
    const startMs = entryMs + i * stagger;
    const steps = path.length;
    const doneMs = steps === 0
      ? startMs
      : startMs + (steps - 1) * rapidMs + landingMs;
    return { startMs, path, doneMs };
  });

  const totalMs = tiles.reduce((m, t) => Math.max(m, t.doneMs), 0) + TAIL_MS;
  return { tiles, totalMs };
}
```

- [ ] **Step 4: Run the test to verify it passes**

```bash
npx vitest run src/flap-core/__tests__/timing-build.test.ts
```

Expected: all tests PASS (9 of 9).

- [ ] **Step 5: Commit**

```bash
git add src/flap-core/timing.ts src/flap-core/__tests__/timing-build.test.ts
git commit -m "flap-core/timing: buildTimeline turns spec into per-tile schedules"
```

### Task B5: state.ts — tileVisualAt (the state machine)

Given a `TileTimeline` and a time `tMs`, return what to draw.

**Files:**
- Create: `src/flap-core/state.ts`
- Test: `src/flap-core/__tests__/state.test.ts`

- [ ] **Step 1: Write the failing test**

Create `src/flap-core/__tests__/state.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { tileVisualAt } from '../state';
import type { TileTimeline } from '../types';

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
```

- [ ] **Step 2: Run the test to verify it fails**

```bash
npx vitest run src/flap-core/__tests__/state.test.ts
```

Expected: FAIL — `Cannot find module '../state'`.

- [ ] **Step 3: Implement state.ts**

Create `src/flap-core/state.ts`:

```ts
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
    // No animation; the tile shows `initial` forever and is "settled" from t=0.
    return { state: 'settled', char: initial };
  }

  if (tMs < tl.startMs) {
    return { state: 'idle', char: initial };
  }

  if (tMs >= tl.doneMs) {
    return { state: 'settled', char: tl.path[n - 1]! };
  }

  // Find which step we're in.
  const localMs = tMs - tl.startMs;
  const lastStepStart = (n - 1) * rapidMs;

  if (localMs < lastStepStart) {
    // We're in a rapid step.
    const stepIdx = Math.floor(localMs / rapidMs);
    const stepLocalMs = localMs - stepIdx * rapidMs;
    const from = stepIdx === 0 ? initial : tl.path[stepIdx - 1]!;
    const to = tl.path[stepIdx]!;
    return { state: 'rapid', from, to, progress: stepLocalMs / rapidMs };
  }

  // Landing step (the last one).
  const landingLocalMs = localMs - lastStepStart;
  const from = n === 1 ? initial : tl.path[n - 2]!;
  const to = tl.path[n - 1]!;
  return { state: 'landing', from, to, progress: landingLocalMs / landingMs };
}
```

- [ ] **Step 4: Run the test to verify it passes**

```bash
npx vitest run src/flap-core/__tests__/state.test.ts
```

Expected: all tests PASS (9 of 9).

- [ ] **Step 5: Run the full test suite**

```bash
npm test
```

Expected: all charset/timing-path/timing-build/state tests pass.

- [ ] **Step 6: Commit**

```bash
git add src/flap-core/state.ts src/flap-core/__tests__/state.test.ts
git commit -m "flap-core/state: tileVisualAt resolves time -> visual state"
```

---

## Phase C — DOM renderer + builder UI shell

End state: dev server shows a working marquee in the center stage, and changing controls in the left rail updates it live. No export yet.

### Task C1: useFlapAnimation hook (RAF clock)

Returns the current `TileVisual[]` for a spec at the wall-clock time since the last replay.

**Files:**
- Create: `src/flap-render-dom/useFlapAnimation.ts`

- [ ] **Step 1: Implement the hook**

Create `src/flap-render-dom/useFlapAnimation.ts`:

```ts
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
  replay: () => void;
  playing: boolean;
} {
  const timeline = useMemo(() => buildTimeline(spec), [spec]);
  const initial = ' '; // every tile begins blank
  const startRef = useRef<number | null>(null);

  // The visual array is stored in state so React renders on each RAF tick.
  const [visuals, setVisuals] = useState<TileVisual[]>(
    () => timeline.tiles.map((t) => tileVisualAt(t, 0, initial, spec.timing.rapidMs, spec.timing.landingMs))
  );
  const [playing, setPlaying] = useState(false);

  // When the spec changes, we settle to the new state's final view immediately,
  // unless we're already mid-animation (then we let it complete).
  useEffect(() => {
    if (startRef.current === null) {
      setVisuals(timeline.tiles.map((t) => ({
        state: 'settled' as const,
        char: t.path.length === 0 ? initial : t.path[t.path.length - 1]!,
      })));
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

  return { visuals, replay, playing };
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: zero errors.

- [ ] **Step 3: Commit**

```bash
git add src/flap-render-dom/useFlapAnimation.ts
git commit -m "flap-render-dom: useFlapAnimation drives RAF clock per spec"
```

### Task C2: FlapMarquee component

Renders the bezel + dot + N tiles, each tile being the four-half DOM. Reads `visuals` from the hook.

**Files:**
- Create: `src/flap-render-dom/FlapMarquee.tsx`

- [ ] **Step 1: Implement FlapMarquee**

Create `src/flap-render-dom/FlapMarquee.tsx`:

```tsx
import { useEffect, useRef } from 'react';
import type { MarqueeSpec, TileVisual } from '../types';
import { accentColor } from '../flap-core/charset';
import { useFlapAnimation } from './useFlapAnimation';

interface Props {
  spec: MarqueeSpec;
  /** Forwarded so a parent can request a replay. */
  onReplayRef?: (replay: () => void) => void;
}

const SIZE_PX: Record<MarqueeSpec['size'], number> = {
  sm: 22, md: 30, lg: 42, xl: 60,
};

/** A single tile rendered as the four-half DOM the flap.css expects. */
function Flap({ visual }: { visual: TileVisual }) {
  // What goes on each half is determined by which transition this tile is in.
  //   back-top    ← TO     (revealed when front-top falls away)
  //   back-bottom ← FROM   (covered when front-bottom rises in)
  //   front-top   ← FROM
  //   front-bottom ← TO
  // For idle/settled, all four halves show the same char and no animation runs.
  let from: string;
  let to: string;
  let flipping = false;

  if (visual.state === 'idle' || visual.state === 'settled') {
    from = to = visual.char;
  } else {
    from = visual.from;
    to = visual.to;
    flipping = true;
  }

  const ref = useRef<HTMLSpanElement>(null);
  // Restart the CSS animation by toggling .is-flipping on each new (from, to) pair.
  useEffect(() => {
    if (!ref.current) return;
    if (flipping) {
      ref.current.classList.remove('is-flipping');
      // Force reflow so the animation restarts.
      void ref.current.offsetWidth;
      ref.current.classList.add('is-flipping');
    } else {
      ref.current.classList.remove('is-flipping');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, to, flipping]);

  return (
    <span className="lab-flap" ref={ref}>
      <span className="lab-flap-half lab-flap-back-top"><span>{to}</span></span>
      <span className="lab-flap-half lab-flap-back-bottom"><span>{from}</span></span>
      <span className="lab-flap-half lab-flap-front-top"><span>{from}</span></span>
      <span className="lab-flap-half lab-flap-front-bottom"><span>{to}</span></span>
      <span className="lab-flap-hinge" />
    </span>
  );
}

export function FlapMarquee({ spec, onReplayRef }: Props) {
  const { visuals, replay } = useFlapAnimation(spec);

  // Expose replay() to the parent.
  useEffect(() => { onReplayRef?.(replay); }, [onReplayRef, replay]);

  const tileSize = SIZE_PX[spec.size];

  // Set per-instance CSS vars driving labs.css / flap.css.
  const style: React.CSSProperties = {
    ['--mq-tile' as never]: `${tileSize}px`,
    ['--mq-pad' as never]: `${tileSize <= 22 ? 2 : tileSize <= 30 ? 3 : tileSize <= 42 ? 4 : 5}px`,
    ['--app-accent' as never]: accentColor(spec.accent),
  };

  // Class list mirrors the reference HTML's lab-mq + size class.
  const sizeClass = spec.size === 'md' ? '' : ` ${spec.size}`;

  const dot = spec.dot !== 'none' ? (
    <span
      className={
        'lab-mq-dot' +
        (spec.dot === 'gold' ? ' gold' : '') +
        (spec.dot === 'chev' ? ' chev' : '')
      }
    />
  ) : null;

  return (
    <div
      className={'lab-mq is-animated' + sizeClass}
      style={style}
      data-app={typeof spec.accent === 'string' ? spec.accent : undefined}
    >
      {dot}
      <span className="lab-mq-text">
        {visuals.map((v, i) => <Flap key={i} visual={v} />)}
      </span>
    </div>
  );
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: zero errors. (Some `as never` casts on CSS vars are intentional.)

- [ ] **Step 3: Smoke-test in App.tsx**

Temporarily replace the center `<main>` block in `src/App.tsx` with:

```tsx
import { FlapMarquee } from './flap-render-dom/FlapMarquee';
// ... inside App return, replace the center <main>:
<main className="stage" style={{ alignItems: 'center', justifyContent: 'center', padding: '48px' }}>
  <FlapMarquee
    spec={{
      text: 'BEACON',
      length: 6,
      size: 'xl',
      accent: 'beacon',
      dot: 'plain',
      timing: { rapidMs: 30, landingMs: 300, entryMs: 350, stagger: 0 },
      trigger: 'onLoad',
      background: { kind: 'canvas' },
    }}
  />
</main>
```

Run `npm run dev`, open the page. Expected: page header, three rails, and the center stage shows a 6-tile marquee flipping into "BEACON" once on load, with a teal dot tile at the left. Kill server.

- [ ] **Step 4: Commit**

```bash
git add src/flap-render-dom/FlapMarquee.tsx src/App.tsx
git commit -m "flap-render-dom: FlapMarquee renders 4-half DOM driven by hook"
```

### Task C3: builder/store.ts — useReducer + URL sync

**Files:**
- Create: `src/builder/store.ts`

- [ ] **Step 1: Implement the store hook**

Create `src/builder/store.ts`:

```ts
import { useEffect, useReducer } from 'react';
import type { MarqueeSpec, Accent, DotVariant, Size, Trigger, Background, Timing } from '../types';

export const DEFAULT_SPEC: MarqueeSpec = {
  text: 'BEACON',
  length: 6,
  size: 'xl',
  accent: 'beacon',
  dot: 'plain',
  timing: { rapidMs: 30, landingMs: 300, entryMs: 350, stagger: 0 },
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
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: zero errors.

- [ ] **Step 3: Commit**

```bash
git add src/builder/store.ts
git commit -m "builder/store: useReducer + URL query-param sync"
```

### Task C4: builder/ControlPanel — the three control sections

**Files:**
- Create: `src/builder/ControlPanel.tsx`
- Create: `src/builder/controls/Segmented.tsx`
- Create: `src/builder/controls/Slider.tsx`
- Create: `src/builder/controls/AccentPicker.tsx`

- [ ] **Step 1: Create the segmented control primitive**

Create `src/builder/controls/Segmented.tsx`:

```tsx
interface Props<T extends string> {
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (v: T) => void;
}
export function Segmented<T extends string>({ value, options, onChange }: Props<T>) {
  return (
    <div className="lab-segments">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className={'lab-seg' + (o.value === value ? ' active' : '')}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
```

- [ ] **Step 2: Create the slider primitive**

Create `src/builder/controls/Slider.tsx`:

```tsx
import './slider.css';

interface Props {
  label: string;
  unit?: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
}
export function Slider({ label, unit = 'ms', min, max, step, value, onChange }: Props) {
  return (
    <div className="field">
      <div className="field-row">
        <label className="lab-label">{label}</label>
        <span className="lab-num">{value} {unit}</span>
      </div>
      <input
        type="range"
        className="lab-slider"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ ['--slider-fill' as never]: `${((value - min) / (max - min)) * 100}%` }}
      />
    </div>
  );
}
```

Create `src/builder/controls/slider.css`:

```css
.lab-slider {
  -webkit-appearance: none;
  appearance: none;
  width: 100%;
  height: 8px;
  background: var(--lab-canvas-soft);
  border-radius: 999px;
  outline: none;
  cursor: pointer;
  background-image: linear-gradient(to right, var(--app-accent) 0 var(--slider-fill, 0%), transparent var(--slider-fill, 0%));
  background-repeat: no-repeat;
}
.lab-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 14px;
  height: 14px;
  background: var(--lab-ink);
  border: none;
  border-radius: 2px;
  cursor: pointer;
}
.lab-slider::-moz-range-thumb {
  width: 14px;
  height: 14px;
  background: var(--lab-ink);
  border: none;
  border-radius: 2px;
  cursor: pointer;
}
.lab-slider:focus-visible {
  outline: 2px solid var(--lab-gold);
  outline-offset: 2px;
}
```

- [ ] **Step 3: Create the accent picker primitive**

Create `src/builder/controls/AccentPicker.tsx`:

```tsx
import type { Accent } from '../../types';
import { APP_COLORS } from '../../flap-core/charset';
import { APP_KEYS } from '../../types';

interface Props {
  value: Accent;
  onChange: (a: Accent) => void;
}

export function AccentPicker({ value, onChange }: Props) {
  const isCustom = typeof value === 'object';
  const currentHex = isCustom ? value.custom : APP_COLORS[value as keyof typeof APP_COLORS];

  return (
    <div className="field">
      <label className="lab-label">Accent</label>
      <div className="row tight" style={{ gap: 8 }}>
        {[...APP_KEYS, 'gold' as const].map((k) => {
          const active = value === k;
          return (
            <button
              key={k}
              type="button"
              aria-label={k}
              className={'lab-bullet lg' + (active ? '' : ' outline')}
              onClick={() => onChange(k)}
              style={{ background: APP_COLORS[k], color: '#fff', cursor: 'pointer', border: 0 }}
              title={k}
            >
              {k.charAt(0).toUpperCase()}
            </button>
          );
        })}
      </div>
      <div className="field-row" style={{ marginTop: 8 }}>
        <label className="lab-label">Custom hex</label>
        <input
          className="lab-input"
          style={{ width: 110 }}
          type="text"
          maxLength={7}
          value={isCustom ? value.custom : ''}
          placeholder={currentHex}
          onChange={(e) => {
            const v = e.target.value.trim();
            if (/^#[0-9A-Fa-f]{6}$/.test(v)) onChange({ custom: v });
          }}
        />
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Create the ControlPanel composing the three sections**

Create `src/builder/ControlPanel.tsx`:

```tsx
import type { MarqueeSpec, Size, DotVariant, Trigger, BackgroundKind } from '../types';
import { Segmented } from './controls/Segmented';
import { Slider } from './controls/Slider';
import { AccentPicker } from './controls/AccentPicker';
import { normalizeText } from '../flap-core/charset';

interface Props {
  spec: MarqueeSpec;
  set: (patch: Partial<MarqueeSpec>) => void;
  setTiming: (patch: Partial<MarqueeSpec['timing']>) => void;
}

const SIZE_OPTS: { value: Size; label: string }[] = [
  { value: 'sm', label: 'SM' },
  { value: 'md', label: 'MD' },
  { value: 'lg', label: 'LG' },
  { value: 'xl', label: 'XL' },
];
const DOT_OPTS: { value: DotVariant; label: string }[] = [
  { value: 'plain', label: 'PLAIN' },
  { value: 'chev',  label: 'CHEV' },
  { value: 'gold',  label: 'GOLD' },
  { value: 'none',  label: 'NONE' },
];
const TRIGGER_OPTS: { value: Trigger; label: string }[] = [
  { value: 'onLoad', label: 'ON LOAD' },
  { value: 'onHover', label: 'ON HOVER' },
  { value: 'manual', label: 'MANUAL' },
];
const BG_OPTS: { value: BackgroundKind; label: string }[] = [
  { value: 'canvas', label: 'PAPER' },
  { value: 'card',   label: 'CARD' },
  { value: 'dark',   label: 'DARK' },
  { value: 'custom', label: 'CUSTOM' },
];

export function ControlPanel({ spec, set, setTiming }: Props) {
  const { rejected } = normalizeText(spec.text);

  return (
    <aside className="builder-stack">
      {/* 01 · MESSAGE */}
      <div className="stage stage-section">
        <span className="stage-num">01 · MESSAGE</span>
        <h3>Text</h3>
        <div className="field">
          <div className="field-row">
            <label className="lab-label" htmlFor="msg">String</label>
            <span className="lab-meta">{spec.text.length} chars</span>
          </div>
          <input
            id="msg"
            className="lab-input"
            type="text"
            value={spec.text}
            maxLength={24}
            onChange={(e) => set({ text: e.target.value, length: Math.max(e.target.value.length, spec.length) })}
          />
        </div>
        {rejected.length > 0 && (
          <span className="lab-chip bad">
            <span className="dot" />
            Unsupported: {[...new Set(rejected)].join(' ')}
          </span>
        )}
        <Slider
          label="Length (tiles)"
          unit=""
          min={1}
          max={24}
          step={1}
          value={spec.length}
          onChange={(v) => set({ length: v })}
        />
      </div>

      {/* 02 · TILE */}
      <div className="stage stage-section">
        <span className="stage-num">02 · TILE</span>
        <h3>Look</h3>
        <div className="field">
          <label className="lab-label">Size</label>
          <Segmented value={spec.size} options={SIZE_OPTS} onChange={(v) => set({ size: v })} />
        </div>
        <div className="field">
          <label className="lab-label">Dot</label>
          <Segmented value={spec.dot} options={DOT_OPTS} onChange={(v) => set({ dot: v })} />
        </div>
        <AccentPicker value={spec.accent} onChange={(a) => set({ accent: a })} />
      </div>

      {/* 03 · MOTION */}
      <div className="stage stage-section">
        <span className="stage-num">03 · MOTION</span>
        <h3>Timing</h3>
        <Slider label="Rapid cycle"  unit="ms" min={10}  max={120} step={5}  value={spec.timing.rapidMs}   onChange={(v) => setTiming({ rapidMs: v })} />
        <Slider label="Landing flip" unit="ms" min={120} max={900} step={20} value={spec.timing.landingMs} onChange={(v) => setTiming({ landingMs: v })} />
        <Slider label="Entry delay"  unit="ms" min={0}   max={1200} step={50} value={spec.timing.entryMs}   onChange={(v) => setTiming({ entryMs: v })} />
        <Slider label="Stagger"      unit="ms" min={0}   max={80}  step={5}  value={spec.timing.stagger}   onChange={(v) => setTiming({ stagger: v })} />
        <div className="ctrl">
          <button className="lab-btn ghost sm" onClick={() => setTiming({ rapidMs: 20, landingMs: 200, entryMs: 0 })}>Snappy</button>
          <button className="lab-btn ghost sm" onClick={() => setTiming({ rapidMs: 30, landingMs: 300, entryMs: 350 })}>Default</button>
          <button className="lab-btn ghost sm" onClick={() => setTiming({ rapidMs: 60, landingMs: 600, entryMs: 600 })}>Languid</button>
        </div>
        <div className="field">
          <label className="lab-label">Trigger</label>
          <Segmented value={spec.trigger} options={TRIGGER_OPTS} onChange={(v) => set({ trigger: v })} />
        </div>
      </div>

      {/* 04 · STAGE BACKGROUND (the panel's "Stage" section) */}
      <div className="stage stage-section">
        <span className="stage-num">04 · STAGE</span>
        <h3>Background</h3>
        <Segmented value={spec.background.kind} options={BG_OPTS} onChange={(v) => set({ background: { ...spec.background, kind: v } })} />
        {spec.background.kind === 'custom' && (
          <div className="field-row">
            <label className="lab-label">Hex</label>
            <input
              className="lab-input"
              type="text"
              maxLength={7}
              value={spec.background.color ?? '#F4F2EC'}
              onChange={(e) => {
                if (/^#[0-9A-Fa-f]{6}$/.test(e.target.value)) {
                  set({ background: { kind: 'custom', color: e.target.value } });
                }
              }}
            />
          </div>
        )}
      </div>
    </aside>
  );
}
```

- [ ] **Step 5: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: zero errors.

- [ ] **Step 6: Commit**

```bash
git add src/builder/ControlPanel.tsx src/builder/controls/
git commit -m "builder: ControlPanel + segmented/slider/accent primitives"
```

### Task C5: builder/Stage — the preview area

**Files:**
- Create: `src/builder/Stage.tsx`

- [ ] **Step 1: Implement Stage**

Create `src/builder/Stage.tsx`:

```tsx
import { useRef } from 'react';
import type { MarqueeSpec } from '../types';
import { FlapMarquee } from '../flap-render-dom/FlapMarquee';

interface Props { spec: MarqueeSpec }

function backgroundStyle(spec: MarqueeSpec): React.CSSProperties {
  switch (spec.background.kind) {
    case 'canvas': return { background: 'var(--lab-canvas)' };
    case 'card':   return { background: 'var(--lab-card)' };
    case 'dark':   return { background: '#0A0A0A' };
    case 'custom': return { background: spec.background.color ?? '#F4F2EC' };
  }
}

export function Stage({ spec }: Props) {
  const replayRef = useRef<() => void>(() => {});

  return (
    <main className={'stage' + (spec.background.kind === 'dark' ? ' dark' : '')} style={{ ...backgroundStyle(spec), minHeight: 320, alignItems: 'center', justifyContent: 'center', gap: 28 }}>
      <FlapMarquee spec={spec} onReplayRef={(fn) => { replayRef.current = fn; }} />
      <button className="lab-btn accent" onClick={() => replayRef.current()}>▶ Replay</button>
    </main>
  );
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: zero errors.

- [ ] **Step 3: Commit**

```bash
git add src/builder/Stage.tsx
git commit -m "builder/Stage: preview surface with replay button"
```

### Task C6: Wire ControlPanel + Stage into App.tsx

**Files:**
- Modify: `src/App.tsx`

- [ ] **Step 1: Rewrite App.tsx**

Replace `src/App.tsx`:

```tsx
import { useBuilderStore } from './builder/store';
import { ControlPanel } from './builder/ControlPanel';
import { Stage } from './builder/Stage';

export default function App() {
  const { spec, set, setTiming, reset } = useBuilderStore();

  return (
    <div className="lab page">
      <header className="hdr">
        <div>
          <span className="lab-eyebrow">Motion · Marquee</span>
          <h1>Flap<br />builder.</h1>
        </div>
        <p className="lede">
          Design a <strong>Gate52</strong> split-flap marquee and export it as
          a GIF or MP4. The look is locked to the 52 Labs system; the motion
          is the same four-half, two-phase flip the rest of the suite uses.
        </p>
      </header>

      <div className="builder-grid">
        <ControlPanel spec={spec} set={set} setTiming={setTiming} />
        <Stage spec={spec} />
        <aside className="builder-stack">
          <div className="stage stage-section">
            <span className="stage-num">05 · EXPORT</span>
            <h3>Render</h3>
            <p className="stage-note">Coming in Phase E.</p>
            <div className="ctrl">
              <button className="lab-btn ghost sm" onClick={reset}>Reset spec</button>
            </div>
          </div>
        </aside>
      </div>

      <footer className="footnote">
        <div>
          <div className="stage-label" style={{ marginBottom: 6 }}>52 Labs · Split-Flap Builder</div>
          <span>v0.1</span>
        </div>
        <div className="lab-mq sm">
          <span className="lab-mq-dot gold"></span>
          <span className="lab-mq-text">52 LABS</span>
        </div>
      </footer>
    </div>
  );
}
```

- [ ] **Step 2: Verify the full builder works**

```bash
npm run dev
```

Open `http://localhost:5173/`. Verify by hand:
- Type "HELLO" into the text input — preview reflows to 5 tiles (+ existing length if larger) and animates "HELLO".
- Click size segments (SM/MD/LG/XL) — tile size changes immediately.
- Click an accent bullet — dot color updates immediately.
- Drag the Rapid slider — next replay uses the new rapid duration.
- Click Snappy/Default/Languid — sliders move to the preset values.
- Click the ▶ Replay button — the marquee re-animates.
- Refresh the page — the URL has `?s=…` and the spec is preserved.

Kill the dev server.

- [ ] **Step 3: Commit**

```bash
git add src/App.tsx
git commit -m "Wire ControlPanel + Stage + URL-synced store into App"
```

---

## Phase D — Canvas renderer

End state: a JS function `renderFrame(canvas, spec, tMs)` paints one frame of the animation onto an offscreen canvas, indistinguishable from the DOM preview at the same `tMs`. A second function `recordAnimation(spec, fps, sink)` walks the timeline and pushes frames into a `FrameSink`. Verified by a snapshot test on a handful of timestamps.

### Task D1: flip math — computeHalfTransform (pure)

This is the math that turns a `landing.progress: 0..1` into the vertical scale-factor for each of the two animated halves.

**Files:**
- Create: `src/flap-render-canvas/flipMath.ts`
- Test: `src/flap-render-canvas/__tests__/flipMath.test.ts`

- [ ] **Step 1: Write the failing test**

Create `src/flap-render-canvas/__tests__/flipMath.test.ts`:

```ts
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
```

- [ ] **Step 2: Run the test to verify it fails**

```bash
npx vitest run src/flap-render-canvas/__tests__/flipMath.test.ts
```

Expected: FAIL — `Cannot find module '../flipMath'`.

- [ ] **Step 3: Implement flipMath.ts**

Create `src/flap-render-canvas/flipMath.ts`:

```ts
/**
 * Project the CSS keyframes onto 2D scale-Y values.
 *
 * Original CSS:
 *   .lab-flap-front-top    { transform-origin: 50% 100%; }   /* rotates 0 -> -90deg in first half *\/
 *   .lab-flap-front-bottom { transform-origin: 50%   0%;
 *                            transform: rotateX(90deg); }    /* rotates 90deg -> 0 in second half *\/
 *
 * Translating rotateX(θ) into the apparent vertical foreshortening seen by a
 * top-down 2D renderer: scaleY = |cos(θ)|. Anchoring at the hinge means the
 * top/bottom halves are drawn at the same y-coordinate they normally occupy,
 * just compressed.
 *
 * Phase 1 (progress 0..0.5): front-top rotates 0 -> -90 (out of view).
 *   θ_top = -pi/2 * (progress / 0.5)
 *   topScaleY = cos(pi/2 * progress / 0.5) = cos(pi * progress)
 *   bottomScaleY = 0 (still edge-on)
 *
 * Phase 2 (progress 0.5..1): front-bottom rotates 90 -> 0 (into view).
 *   θ_bot = pi/2 * (1 - (progress - 0.5)/0.5) = pi/2 - pi*(progress - 0.5)
 *   bottomScaleY = cos(θ_bot) = sin(pi * (progress - 0.5))
 *   topScaleY = 0 (already vanished)
 */
export function computeHalfTransform(progress: number): { topScaleY: number; bottomScaleY: number } {
  const p = Math.max(0, Math.min(1, progress));
  if (p <= 0.5) {
    return { topScaleY: Math.cos(Math.PI * p), bottomScaleY: 0 };
  }
  return { topScaleY: 0, bottomScaleY: Math.sin(Math.PI * (p - 0.5)) };
}
```

- [ ] **Step 4: Run the test to verify it passes**

```bash
npx vitest run src/flap-render-canvas/__tests__/flipMath.test.ts
```

Expected: all tests PASS (5 of 5).

- [ ] **Step 5: Commit**

```bash
git add src/flap-render-canvas/flipMath.ts src/flap-render-canvas/__tests__/flipMath.test.ts
git commit -m "flap-render-canvas: flip math (CSS keyframes -> 2D scaleY)"
```

### Task D2: renderFrame.ts — paint one frame

**Files:**
- Create: `src/flap-render-canvas/renderFrame.ts`
- Create: `src/flap-render-canvas/fontReady.ts` (a tiny utility to wait for the Gate52Tile font)

- [ ] **Step 1: Implement fontReady utility**

Create `src/flap-render-canvas/fontReady.ts`:

```ts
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
```

- [ ] **Step 2: Implement renderFrame**

Create `src/flap-render-canvas/renderFrame.ts`:

```ts
import type { MarqueeSpec, TileVisual } from '../types';
import { accentColor, APP_GLYPHS } from '../flap-core/charset';
import { buildTimeline } from '../flap-core/timing';
import { tileVisualAt } from '../flap-core/state';
import { computeHalfTransform } from './flipMath';

const SIZE_PX: Record<MarqueeSpec['size'], number> = {
  sm: 22, md: 30, lg: 42, xl: 60,
};
const PAD_PX: Record<MarqueeSpec['size'], number> = {
  sm: 2, md: 3, lg: 4, xl: 5,
};

const BG: Record<MarqueeSpec['background']['kind'], string> = {
  canvas: '#F4F2EC',
  card:   '#FFFFFF',
  dark:   '#0A0A0A',
  custom: '#F4F2EC', // overridden when kind === 'custom'
};

export interface RenderDims {
  /** Total canvas width/height at scale=1. */
  width: number;
  height: number;
  /** Bezel rect for hit-testing / debugging. */
  bezel: { x: number; y: number; w: number; h: number };
}

/** Compute canvas dimensions for a spec (at scale=1). */
export function computeDims(spec: MarqueeSpec): RenderDims {
  const tile = SIZE_PX[spec.size];
  const pad = PAD_PX[spec.size];
  // Inter-tile gap matches CSS: var(--mq-tile-gap, -0.28em) is a negative em
  // that pulls tiles flush. Net positive width per tile: tile + (-0.28*tile)?
  // Actually no — the negative margin closes the font's sidebearings; the
  // visible tile glyph is `tile` px wide. We render with NO inter-tile gap
  // here because each glyph already has its plate edges at the em-box edges.
  const tilesWidth = spec.length * tile;
  const dotWidth = spec.dot === 'none' ? 0 : tile + 2; // 2 px right margin from CSS
  const margin = 24; // outer canvas margin so the stage background shows
  const width  = margin * 2 + dotWidth + tilesWidth + pad * 2;
  const height = margin * 2 + tile + pad * 2;
  const bezel  = {
    x: margin,
    y: margin,
    w: dotWidth + tilesWidth + pad * 2,
    h: tile + pad * 2,
  };
  return { width, height, bezel };
}

/** Pick the colour for the dot tile. */
function dotFill(spec: MarqueeSpec): string {
  if (spec.dot === 'gold') return '#FFE000';
  if (spec.dot === 'none') return 'transparent';
  return accentColor(spec.accent);
}

/** Paint the bezel (black plate) and the dot (if any). */
function paintBezelAndDot(ctx: CanvasRenderingContext2D, spec: MarqueeSpec, dims: RenderDims) {
  const { bezel } = dims;
  const tile = SIZE_PX[spec.size];
  const pad = PAD_PX[spec.size];
  ctx.fillStyle = '#0A0A0A';
  ctx.beginPath();
  ctx.roundRect(bezel.x, bezel.y, bezel.w, bezel.h, 4);
  ctx.fill();

  if (spec.dot !== 'none') {
    ctx.fillStyle = dotFill(spec);
    ctx.fillRect(bezel.x + pad, bezel.y + pad, tile, tile);
    // hinge line on the dot
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(bezel.x + pad, bezel.y + pad + tile / 2 - 0.5, tile, 1);
    if (spec.dot === 'chev') {
      ctx.fillStyle = '#0A0A0A';
      ctx.font = `700 ${Math.round(tile * 0.7)}px "52 Labs Display", Arial Narrow, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('›', bezel.x + pad + tile / 2, bezel.y + pad + tile / 2);
    }
  }
}

/**
 * Paint one tile's glyph using a (top, bottom) half clip and the flip
 * transform. We avoid the per-half DOM apparatus by painting the WHOLE
 * glyph into a scratch path and clipping in two passes.
 */
function paintTile(
  ctx: CanvasRenderingContext2D,
  visual: TileVisual,
  x: number,
  y: number,
  tile: number,
) {
  const drawGlyph = (ch: string, scaleY: number, anchor: 'top' | 'bottom') => {
    if (scaleY <= 0) return;
    ctx.save();
    if (anchor === 'top') {
      // Clip to the top half.
      ctx.beginPath();
      ctx.rect(x, y, tile, tile / 2);
      ctx.clip();
      // Anchor scale at the hinge (the bottom of the top half = y + tile/2).
      ctx.translate(x + tile / 2, y + tile / 2);
      ctx.scale(1, scaleY);
      ctx.translate(-(x + tile / 2), -(y + tile / 2));
    } else {
      ctx.beginPath();
      ctx.rect(x, y + tile / 2, tile, tile / 2);
      ctx.clip();
      // Anchor scale at the hinge (the top of the bottom half = y + tile/2).
      ctx.translate(x + tile / 2, y + tile / 2);
      ctx.scale(1, scaleY);
      ctx.translate(-(x + tile / 2), -(y + tile / 2));
    }
    ctx.fillStyle = '#F5F3EE';
    ctx.font = `${tile}px "52 Labs Tile", "Courier New", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // The 52 Labs Tile glyph is biased ~4% high inside its em-box.
    // The CSS preview corrects this with translateY(0.04em).
    ctx.fillText(ch, x + tile / 2, y + tile / 2 + tile * 0.04);
    ctx.restore();
  };

  switch (visual.state) {
    case 'idle':
    case 'settled':
      // No flip — draw both halves fully, both showing the same char.
      drawGlyph(visual.char, 1, 'top');
      drawGlyph(visual.char, 1, 'bottom');
      return;
    case 'rapid':
    case 'landing': {
      const { topScaleY, bottomScaleY } = computeHalfTransform(visual.progress);
      // BACK-TOP: the TO char (revealed when front-top falls away).
      drawGlyph(visual.to, 1, 'top');
      // BACK-BOTTOM: the FROM char (covered when front-bottom rises in).
      drawGlyph(visual.from, 1, 'bottom');
      // FRONT-TOP: the FROM char, scaled to topScaleY.
      drawGlyph(visual.from, topScaleY, 'top');
      // FRONT-BOTTOM: the TO char, scaled to bottomScaleY.
      drawGlyph(visual.to, bottomScaleY, 'bottom');
    }
  }
}

/**
 * Paint one frame of the spec's animation onto `canvas`. Sizes the canvas
 * to fit; clears with the stage background; draws bezel, dot, and tiles.
 *
 * `scale` is the resolution multiplier (1 / 2 / 3).
 */
export function renderFrame(
  canvas: HTMLCanvasElement,
  spec: MarqueeSpec,
  tMs: number,
  scale: number,
): void {
  const dims = computeDims(spec);
  const w = Math.round(dims.width * scale);
  const h = Math.round(dims.height * scale);
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2d context unavailable');
  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  // Stage background.
  const bg = spec.background.kind === 'custom' ? (spec.background.color ?? '#F4F2EC') : BG[spec.background.kind];
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, dims.width, dims.height);

  paintBezelAndDot(ctx, spec, dims);

  // Compute the visuals for this t.
  const timeline = buildTimeline(spec);
  const tile = SIZE_PX[spec.size];
  const pad = PAD_PX[spec.size];
  const dotWidth = spec.dot === 'none' ? 0 : tile + 2;
  const startX = dims.bezel.x + pad + dotWidth;
  const tileY = dims.bezel.y + pad;
  for (let i = 0; i < timeline.tiles.length; i++) {
    const v = tileVisualAt(timeline.tiles[i]!, tMs, ' ', spec.timing.rapidMs, spec.timing.landingMs);
    paintTile(ctx, v, startX + i * tile, tileY, tile);
  }
}
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: zero errors.

- [ ] **Step 4: Commit**

```bash
git add src/flap-render-canvas/fontReady.ts src/flap-render-canvas/renderFrame.ts
git commit -m "flap-render-canvas: renderFrame paints one offscreen frame"
```

### Task D3: recordAnimation.ts — walk frames and feed a sink

**Files:**
- Create: `src/flap-render-canvas/recordAnimation.ts`

- [ ] **Step 1: Implement recordAnimation**

Create `src/flap-render-canvas/recordAnimation.ts`:

```ts
import type { MarqueeSpec, FrameSink } from '../types';
import { buildTimeline } from '../flap-core/timing';
import { renderFrame } from './renderFrame';
import { ensureTileFont } from './fontReady';

export interface RecordOptions {
  fps: number;
  scale: number;
  /** Optional: cap total duration. Defaults to timeline.totalMs. */
  durationMs?: number;
}

/**
 * Walk the animation from t=0 to durationMs at 1/fps steps, painting each
 * frame to a single reusable canvas and handing it to `sink`. Returns the
 * sink's final blob.
 *
 * The same canvas is reused (its bits are copied/encoded by the sink before
 * the next frame paints over it).
 */
export async function recordAnimation(
  spec: MarqueeSpec,
  sink: FrameSink,
  opts: RecordOptions,
): Promise<Blob> {
  await ensureTileFont();

  const timeline = buildTimeline(spec);
  const totalMs = opts.durationMs ?? timeline.totalMs;
  const frameMs = 1000 / opts.fps;
  const frameCount = Math.max(1, Math.ceil(totalMs / frameMs));

  const canvas = document.createElement('canvas');

  for (let i = 0; i < frameCount; i++) {
    const t = i * frameMs;
    renderFrame(canvas, spec, t, opts.scale);
    await sink.add(canvas, frameMs);
    sink.onProgress?.((i + 1) / frameCount);
  }

  return sink.finish();
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: zero errors.

- [ ] **Step 3: Commit**

```bash
git add src/flap-render-canvas/recordAnimation.ts
git commit -m "flap-render-canvas: recordAnimation walks frames -> FrameSink"
```

---

## Phase E — Encoders + Export panel

End state: clicking "Render" in the right rail produces a downloadable GIF / MP4 / WebM / PNG that plays / displays the same animation as the preview.

### Task E1: PNG sink — the still-image path

We do PNG first because it's the simplest end-to-end exercise of `renderFrame`. No encoder library involved.

**Files:**
- Create: `src/encoders/png.ts`

- [ ] **Step 1: Implement PNG export**

Create `src/encoders/png.ts`:

```ts
import type { MarqueeSpec } from '../types';
import { buildTimeline } from '../flap-core/timing';
import { renderFrame } from '../flap-render-canvas/renderFrame';
import { ensureTileFont } from '../flap-render-canvas/fontReady';

/**
 * Render the spec at its settled time (timeline.totalMs) and return a PNG Blob.
 */
export async function exportPng(spec: MarqueeSpec, scale: number): Promise<Blob> {
  await ensureTileFont();
  const tl = buildTimeline(spec);
  const canvas = document.createElement('canvas');
  renderFrame(canvas, spec, tl.totalMs, scale);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => b ? resolve(b) : reject(new Error('toBlob failed')), 'image/png');
  });
}
```

- [ ] **Step 2: Commit**

```bash
git add src/encoders/png.ts
git commit -m "encoders/png: single-frame still export"
```

### Task E2: GIF sink — gif.js in a Worker

**Files:**
- Create: `src/encoders/gif.ts`
- Create: `src/encoders/gif.worker-url.ts` (resolves the gif.worker.js asset URL)

- [ ] **Step 1: Set up the worker URL**

`gif.js` ships with a separate `gif.worker.js`. Vite supports `?url` imports to get a hashed asset URL.

Create `src/encoders/gif.worker-url.ts`:

```ts
// gif.js ships its worker as a separate file; we hand Vite the URL via ?url
// so it gets fingerprinted and served correctly in dev and build.
import workerUrl from 'gif.js/dist/gif.worker.js?url';
export default workerUrl;
```

If the import path doesn't resolve, fallback: copy `node_modules/gif.js/dist/gif.worker.js` to `public/gif.worker.js` and replace this file's body with `export default '/gif.worker.js';`.

- [ ] **Step 2: Implement the GIF sink**

Create `src/encoders/gif.ts`:

```ts
import type { FrameSink } from '../types';
import GIF from 'gif.js';
import workerUrl from './gif.worker-url';

export interface GifOptions {
  /** Loop the GIF? Default true (loop forever); false = play once. */
  loop?: boolean;
  /** Quality. 1 = best, 10 = fastest. Default 5. */
  quality?: number;
  /** Width/height inferred from first added canvas. */
}

/**
 * gif.js-backed FrameSink. Frames are added with explicit per-frame delay.
 */
export function createGifSink(opts: GifOptions = {}): FrameSink {
  const gif = new GIF({
    workers: 2,
    quality: opts.quality ?? 5,
    workerScript: workerUrl,
    repeat: opts.loop === false ? -1 : 0, // 0 = loop forever; -1 = once
  });

  let onProgress: ((p: number) => void) | undefined;
  let cancelled = false;
  let frameCount = 0;

  const sink: FrameSink = {
    async add(canvas, durationMs) {
      if (cancelled) return;
      frameCount++;
      gif.addFrame(canvas, { delay: durationMs, copy: true });
      // gif.js progress is render-time; emit a coarse add-time progress too.
      onProgress?.(Math.min(0.5, frameCount / 1000));
    },
    finish(): Promise<Blob> {
      return new Promise((resolve, reject) => {
        if (cancelled) return reject(new Error('cancelled'));
        gif.on('progress', (p) => onProgress?.(0.5 + p * 0.5));
        gif.on('finished', (blob: Blob) => resolve(blob));
        gif.on('abort', () => reject(new Error('aborted')));
        gif.render();
      });
    },
    cancel() {
      cancelled = true;
      try { gif.abort(); } catch { /* no-op */ }
    },
    set onProgress(p) { onProgress = p; },
    get onProgress() { return onProgress; },
  } as FrameSink;

  return sink;
}
```

- [ ] **Step 3: Add the gif.js types shim (if @types/gif.js is missing or incomplete)**

Create `src/encoders/gif.d.ts` (only if `npm install` complained about `@types/gif.js`):

```ts
declare module 'gif.js' {
  interface Options { workers?: number; quality?: number; workerScript?: string; repeat?: number; width?: number; height?: number; }
  interface FrameOptions { delay?: number; copy?: boolean; }
  class GIF {
    constructor(opts: Options);
    addFrame(canvas: HTMLCanvasElement | CanvasRenderingContext2D, opts?: FrameOptions): void;
    on(event: 'progress', cb: (p: number) => void): void;
    on(event: 'finished', cb: (blob: Blob) => void): void;
    on(event: 'abort', cb: () => void): void;
    render(): void;
    abort(): void;
  }
  export default GIF;
}
declare module 'gif.js/dist/gif.worker.js?url' { const url: string; export default url; }
```

- [ ] **Step 4: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: zero errors.

- [ ] **Step 5: Commit**

```bash
git add src/encoders/gif.ts src/encoders/gif.worker-url.ts src/encoders/gif.d.ts 2>/dev/null || true
git add src/encoders/gif.ts src/encoders/gif.worker-url.ts
git commit -m "encoders/gif: gif.js-backed FrameSink with worker"
```

### Task E3: MP4 sink — WebCodecs + mp4-muxer

**Files:**
- Create: `src/encoders/mp4.ts`

- [ ] **Step 1: Implement the MP4 sink**

Create `src/encoders/mp4.ts`:

```ts
import type { FrameSink } from '../types';
import { Muxer, ArrayBufferTarget } from 'mp4-muxer';

export interface Mp4Options { fps: number; bitrate?: number; }

/** Returns true if the browser can do H.264 via WebCodecs. */
export function canEncodeMp4(): boolean {
  return typeof VideoEncoder !== 'undefined';
}

export function createMp4Sink(opts: Mp4Options): FrameSink {
  if (!canEncodeMp4()) throw new Error('WebCodecs VideoEncoder not available');

  const target = new ArrayBufferTarget();
  let muxer: Muxer<ArrayBufferTarget> | null = null;
  let encoder: VideoEncoder | null = null;
  let onProgress: ((p: number) => void) | undefined;
  let cancelled = false;
  let frameIdx = 0;
  let initialized = false;

  function init(width: number, height: number) {
    muxer = new Muxer<ArrayBufferTarget>({
      target,
      video: {
        codec: 'avc',
        width,
        height,
        frameRate: opts.fps,
      },
      fastStart: 'in-memory',
      firstTimestampBehavior: 'offset',
    });

    encoder = new VideoEncoder({
      output: (chunk, meta) => muxer!.addVideoChunk(chunk, meta),
      error: (e) => { throw e; },
    });

    encoder.configure({
      codec: 'avc1.42001f',     // H.264 baseline 3.1
      width,
      height,
      bitrate: opts.bitrate ?? 4_000_000,
      framerate: opts.fps,
    });
    initialized = true;
  }

  const sink: FrameSink = {
    async add(canvas, _durationMs) {
      if (cancelled) return;
      if (!initialized) init(canvas.width, canvas.height);
      const ts = (frameIdx * 1_000_000) / opts.fps; // microseconds
      const dur = 1_000_000 / opts.fps;
      const frame = new VideoFrame(canvas, { timestamp: ts, duration: dur });
      const keyFrame = frameIdx % (opts.fps * 2) === 0;
      encoder!.encode(frame, { keyFrame });
      frame.close();
      frameIdx++;
    },
    async finish(): Promise<Blob> {
      if (!encoder || !muxer) throw new Error('no frames added');
      await encoder.flush();
      muxer.finalize();
      const blob = new Blob([target.buffer], { type: 'video/mp4' });
      onProgress?.(1);
      return blob;
    },
    cancel() {
      cancelled = true;
      try { encoder?.close(); } catch { /* no-op */ }
    },
    set onProgress(p) { onProgress = p; },
    get onProgress() { return onProgress; },
  } as FrameSink;

  return sink;
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: zero errors.

- [ ] **Step 3: Commit**

```bash
git add src/encoders/mp4.ts
git commit -m "encoders/mp4: WebCodecs + mp4-muxer FrameSink"
```

### Task E4: WebM sink — MediaRecorder on canvas stream

**Files:**
- Create: `src/encoders/webm.ts`

- [ ] **Step 1: Implement the WebM sink**

The pattern is different from GIF/MP4: MediaRecorder consumes a `MediaStream` continuously. We capture a stream from the canvas and pause rendering between frames to keep playback synced.

Create `src/encoders/webm.ts`:

```ts
import type { FrameSink } from '../types';

export interface WebMOptions { fps: number; bitrate?: number; }

export function canEncodeWebm(): boolean {
  return typeof MediaRecorder !== 'undefined' &&
         MediaRecorder.isTypeSupported('video/webm');
}

export function createWebmSink(opts: WebMOptions): FrameSink {
  if (!canEncodeWebm()) throw new Error('MediaRecorder/WebM not supported');

  let recorder: MediaRecorder | null = null;
  let stream: MediaStream | null = null;
  const chunks: BlobPart[] = [];
  let onProgress: ((p: number) => void) | undefined;
  let cancelled = false;
  let initialized = false;

  function init(canvas: HTMLCanvasElement) {
    stream = canvas.captureStream(opts.fps);
    const mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
      .find((m) => MediaRecorder.isTypeSupported(m)) ?? 'video/webm';
    recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: opts.bitrate ?? 4_000_000 });
    recorder.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    recorder.start();
    initialized = true;
  }

  function frameDelay(): Promise<void> {
    return new Promise((r) => setTimeout(r, 1000 / opts.fps));
  }

  const sink: FrameSink = {
    async add(canvas, _durationMs) {
      if (cancelled) return;
      if (!initialized) init(canvas);
      // captureStream() samples the canvas continuously; pause one frame's
      // worth of wall-clock time so MediaRecorder picks up this paint.
      await frameDelay();
    },
    async finish(): Promise<Blob> {
      if (!recorder || !stream) throw new Error('no frames added');
      // Total frames is set by the caller via onProgress; here we just stop.
      const done = new Promise<void>((resolve) => {
        recorder!.onstop = () => resolve();
      });
      recorder.stop();
      stream.getTracks().forEach((t) => t.stop());
      await done;
      onProgress?.(1);
      return new Blob(chunks, { type: recorder.mimeType });
    },
    cancel() {
      cancelled = true;
      try { recorder?.stop(); } catch { /* no-op */ }
    },
    set onProgress(p) { onProgress = p; },
    get onProgress() { return onProgress; },
  } as FrameSink;

  return sink;
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: zero errors.

- [ ] **Step 3: Commit**

```bash
git add src/encoders/webm.ts
git commit -m "encoders/webm: MediaRecorder fallback FrameSink"
```

### Task E5: encoders/index.ts — facade

**Files:**
- Create: `src/encoders/index.ts`

- [ ] **Step 1: Implement the facade**

Create `src/encoders/index.ts`:

```ts
import type { FrameSink, MarqueeSpec } from '../types';
import { createGifSink } from './gif';
import { canEncodeMp4, createMp4Sink } from './mp4';
import { canEncodeWebm, createWebmSink } from './webm';
import { exportPng } from './png';

export type Format = 'gif' | 'mp4' | 'webm' | 'png';

export interface ExportOptions {
  format: Format;
  fps: number;     // ignored for PNG
  scale: number;
  loop: boolean;   // GIF only
}

/** Returns the effective format the browser can use, or the requested one. */
export function resolveFormat(req: Format): { effective: Format; warning: string | null } {
  if (req === 'mp4' && !canEncodeMp4()) {
    return { effective: 'webm', warning: 'MP4 not supported in this browser. Falling back to WebM.' };
  }
  if (req === 'webm' && !canEncodeWebm()) {
    return { effective: 'gif', warning: 'WebM not supported in this browser. Falling back to GIF.' };
  }
  return { effective: req, warning: null };
}

export function createSink(format: Format, opts: ExportOptions): FrameSink | null {
  switch (format) {
    case 'gif':  return createGifSink({ loop: opts.loop });
    case 'mp4':  return createMp4Sink({ fps: opts.fps });
    case 'webm': return createWebmSink({ fps: opts.fps });
    case 'png':  return null; // PNG is handled by exportPng directly
  }
}

export { exportPng };
export type { FrameSink, MarqueeSpec };
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: zero errors.

- [ ] **Step 3: Commit**

```bash
git add src/encoders/index.ts
git commit -m "encoders: facade with format resolution + sink factory"
```

### Task E6: builder/ExportPanel — the UI

**Files:**
- Create: `src/builder/ExportPanel.tsx`

- [ ] **Step 1: Implement ExportPanel**

Create `src/builder/ExportPanel.tsx`:

```tsx
import { useState } from 'react';
import type { MarqueeSpec } from '../types';
import { Segmented } from './controls/Segmented';
import { createSink, resolveFormat, exportPng } from '../encoders';
import type { Format } from '../encoders';
import { recordAnimation } from '../flap-render-canvas/recordAnimation';
import { buildTimeline } from '../flap-core/timing';

interface Props { spec: MarqueeSpec }

const FORMAT_OPTS: { value: Format; label: string }[] = [
  { value: 'gif',  label: 'GIF' },
  { value: 'mp4',  label: 'MP4' },
  { value: 'webm', label: 'WEBM' },
  { value: 'png',  label: 'PNG' },
];
const FPS_OPTS = [
  { value: '24', label: '24' },
  { value: '30', label: '30' },
  { value: '60', label: '60' },
] as const;
const SCALE_OPTS = [
  { value: '1', label: '1×' },
  { value: '2', label: '2×' },
  { value: '3', label: '3×' },
] as const;
const LOOP_OPTS = [
  { value: 'once', label: 'ONCE' },
  { value: 'loop', label: 'LOOP' },
] as const;

function filename(spec: MarqueeSpec, ext: string): string {
  const text = spec.text.replace(/[^A-Z0-9]/gi, '').slice(0, 12) || 'flap';
  const accent = typeof spec.accent === 'string' ? spec.accent : 'custom';
  return `split-flap-${text}-${accent}.${ext}`;
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ExportPanel({ spec }: Props) {
  const [format, setFormat] = useState<Format>('gif');
  const [fps, setFps]       = useState<'24'|'30'|'60'>('30');
  const [scale, setScale]   = useState<'1'|'2'|'3'>('2');
  const [loop, setLoop]     = useState<'once'|'loop'>('loop');
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError]   = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  const totalFrames = (() => {
    const ms = buildTimeline(spec).totalMs;
    return Math.ceil((ms / 1000) * Number(fps));
  })();

  const onRender = async () => {
    setError(null);
    const { effective, warning: w } = resolveFormat(format);
    setWarning(w);
    setProgress(0);
    try {
      let blob: Blob;
      let ext = effective;

      if (effective === 'png') {
        blob = await exportPng(spec, Number(scale));
        ext = 'png';
      } else {
        const sink = createSink(effective, {
          format: effective,
          fps: Number(fps),
          scale: Number(scale),
          loop: loop === 'loop',
        })!;
        sink.onProgress = setProgress;
        blob = await recordAnimation(spec, sink, { fps: Number(fps), scale: Number(scale) });
      }
      download(blob, filename(spec, ext));
      setProgress(1);
    } catch (e) {
      setError((e as Error).message);
      setProgress(null);
    }
  };

  return (
    <aside className="builder-stack">
      <div className="stage stage-section">
        <span className="stage-num">05 · EXPORT</span>
        <h3>Render</h3>

        <div className="field">
          <label className="lab-label">Format</label>
          <Segmented value={format} options={FORMAT_OPTS} onChange={setFormat} />
        </div>

        {format !== 'png' && (
          <div className="field">
            <label className="lab-label">FPS</label>
            <Segmented value={fps} options={FPS_OPTS} onChange={setFps} />
          </div>
        )}

        <div className="field">
          <label className="lab-label">Scale</label>
          <Segmented value={scale} options={SCALE_OPTS} onChange={setScale} />
        </div>

        {format === 'gif' && (
          <div className="field">
            <label className="lab-label">Loop</label>
            <Segmented value={loop} options={LOOP_OPTS} onChange={setLoop} />
          </div>
        )}

        {warning && <span className="lab-chip warn"><span className="dot" />{warning}</span>}
        {error && <span className="lab-chip bad"><span className="dot" />{error}</span>}

        <div className="ctrl">
          <button className="lab-btn primary" disabled={progress !== null && progress < 1} onClick={onRender}>
            {progress === null ? 'Render →' : progress < 1 ? 'Rendering…' : 'Done · Render again'}
          </button>
        </div>

        {progress !== null && format !== 'png' && (
          <div className="lab-progress">
            <div className="track"><div className="fill" style={{ width: `${Math.round(progress * 100)}%` }} /></div>
            <span className="val">{Math.round(progress * totalFrames)} / {totalFrames}</span>
          </div>
        )}
      </div>
    </aside>
  );
}
```

- [ ] **Step 2: Wire ExportPanel into App.tsx**

Modify `src/App.tsx` — replace the placeholder right-rail aside with:

```tsx
import { ExportPanel } from './builder/ExportPanel';
// ... and in the JSX:
<ExportPanel spec={spec} />
```

Full new App.tsx body inside the `<div className="builder-grid">`:

```tsx
<ControlPanel spec={spec} set={set} setTiming={setTiming} />
<Stage spec={spec} />
<ExportPanel spec={spec} />
```

- [ ] **Step 3: End-to-end manual test**

```bash
npm run dev
```

In Chrome:
1. Verify the preview animates.
2. Set Format=PNG, click Render. Expected: a `.png` downloads showing the settled marquee.
3. Set Format=GIF, click Render. Expected: progress bar fills, a `.gif` downloads, opens to a looping animation in any viewer.
4. Set Format=MP4, click Render. Expected: an `.mp4` downloads and plays in any player.
5. Set Format=WebM, click Render. Expected: a `.webm` downloads.

If any format fails, the error chip shows the message. Kill the dev server.

- [ ] **Step 4: Commit**

```bash
git add src/builder/ExportPanel.tsx src/App.tsx
git commit -m "builder/ExportPanel: format + fps + scale + loop -> download"
```

---

## Phase F — Polish

End state: README is project-specific, browser-support warnings show up when relevant, the app is ready to deploy.

### Task F1: Reset spec retains existing data; add "Copy URL" affordance

**Files:**
- Modify: `src/App.tsx` (the right rail or footer)

- [ ] **Step 1: Add the Copy URL button**

Modify `src/builder/ExportPanel.tsx` — append inside the same `.stage`, after the `.ctrl` row:

```tsx
<div className="ctrl">
  <button
    className="lab-btn quiet"
    onClick={() => { navigator.clipboard?.writeText(window.location.href); }}
  >
    Copy share URL
  </button>
  <span className="lab-mono lab-meta" style={{ alignSelf: 'center' }}>
    {window.location.pathname}?s=…
  </span>
</div>
```

- [ ] **Step 2: Verify the URL copies**

```bash
npm run dev
```

Tweak the spec, click "Copy share URL", paste into a new tab. Expected: the same spec loads. Kill server.

- [ ] **Step 3: Commit**

```bash
git add src/builder/ExportPanel.tsx
git commit -m "builder/ExportPanel: copy-share-URL affordance"
```

### Task F2: README

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Replace README content**

Overwrite `README.md`:

```markdown
# Split-Flap Builder

A web app for designing Gate52-style split-flap marquee animations and exporting them as GIF, MP4, WebM, or PNG. The builder UI follows the 52 Labs Platform Design System.

## Run locally

```bash
npm install
npm run dev
```

Open <http://localhost:5173>.

## Build for production

```bash
npm run build
npm run preview   # serves the built bundle
```

## Test

```bash
npm test          # one shot
npm run test:watch
```

## Design

- Spec:  `docs/superpowers/specs/2026-05-14-split-flap-builder-design.md`
- Plan:  `docs/superpowers/plans/2026-05-14-split-flap-builder.md`
- Design system: `docs/52 Labs — Platform Design System.pdf`

## Architecture

```
src/
├── flap-core/        # pure timing model — no DOM, no React
├── flap-render-dom/  # live preview component (React + flap.css)
├── flap-render-canvas/ # offscreen renderer for export
├── encoders/         # GIF / MP4 / WebM / PNG sinks
├── builder/          # the React app: store, ControlPanel, Stage, ExportPanel
├── styles/           # labs.css (design system), flap.css, app.css (shell)
└── types.ts
```

One timing model drives both renderers, so the preview and the export can't drift.

## Browser support

- **GIF / PNG** — all modern browsers, including Safari.
- **MP4** — Chrome, Edge, Safari 16.4+, Firefox 130+. Older browsers fall back to WebM.
- **WebM** — everywhere except old Safari.

## License

MIT — see [LICENSE](LICENSE).
```

- [ ] **Step 2: Commit**

```bash
git add README.md
git commit -m "Rewrite README for the split-flap builder"
```

### Task F3: Final verification & cleanup

- [ ] **Step 1: Run the full test suite**

```bash
npm test
```

Expected: all charset / timing-path / timing-build / state / flipMath tests pass.

- [ ] **Step 2: Build for production**

```bash
npm run build
```

Expected: `dist/` is created, no TS errors, no Vite warnings beyond standard ones.

- [ ] **Step 3: Smoke-test the production build**

```bash
npm run preview
```

Open the printed URL. Run through the manual tests from Task E6 Step 3 against the production bundle.

- [ ] **Step 4: Commit any lockfile / asset changes**

```bash
git status
# If anything is dirty (e.g. package-lock churn), commit:
git add -A && git commit -m "Production build verification" || true
```

---

## Done

The builder is feature-complete per the spec. Out-of-scope items (multi-line marquees, animation sequences, custom fonts in the rendered tile, dark-mode chrome, mobile-first layout, deep a11y) remain explicitly out of scope; revisit only on user request.
