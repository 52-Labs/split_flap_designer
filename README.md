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
