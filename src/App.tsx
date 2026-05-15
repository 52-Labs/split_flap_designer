import { useBuilderStore } from './builder/store';
import { ControlPanel } from './builder/ControlPanel';
import { Stage } from './builder/Stage';
import { ExportPanel } from './builder/ExportPanel';

export default function App() {
  const { spec, set, setTiming } = useBuilderStore();

  return (
    <div className="lab page">
      <header className="hdr">
        <div>
          <span className="lab-eyebrow">Motion · Marquee</span>
          <h1>Split-flap<br />builder.</h1>
        </div>
      </header>

      <div className="builder-grid">
        <ControlPanel spec={spec} set={set} setTiming={setTiming} />
        <Stage spec={spec} />
        <ExportPanel spec={spec} />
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
