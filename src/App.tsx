import { FlapMarquee } from './flap-render-dom/FlapMarquee';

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
