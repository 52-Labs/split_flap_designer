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
