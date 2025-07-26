import React from 'react';
import './styles.css';
import "react-split-flap-effect/extras/themes.css";
import { BuilderProvider } from './context/BuilderContext';
import { ControlPanel } from './components/ControlPanel';
import { PreviewContainer } from './components/Preview/PreviewContainer';
import { ExportPanel, VideoExportPanel } from './components/Export';

function App() {
  return (
    <BuilderProvider>
      <div className="app" style={{ background: "black" }}>
        <header className="app-header">
          <h1>Split Flap Display Builder</h1>
          <p>Create custom split-flap displays with real-time preview, image export, and video recording</p>
        </header>
        
        <main className="app-main">
          <div className="builder-layout">
            <aside className="control-panel-sidebar">
              <ControlPanel />
            </aside>
            
            <section className="preview-section">
              <PreviewContainer />
              <ExportPanel />
              <VideoExportPanel />
            </section>
          </div>
        </main>
      </div>
    </BuilderProvider>
  );
}

export default App;
