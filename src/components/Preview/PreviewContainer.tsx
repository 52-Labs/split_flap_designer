import React, { memo } from 'react';
import { FlapDisplay } from "react-split-flap-effect";
import { useBuilder } from '../../context/BuilderContext';

// Memoized preview component for performance
const SplitFlapPreview = memo(function SplitFlapPreview() {
  const { state } = useBuilder();
  const { config, theme } = state;

  return (
    <FlapDisplay
      key={state.previewKey} // Force re-mount for theme changes
      className={theme.className}
      chars={config.characterSet}
      length={config.length}
      value={config.text}
      padChar={config.padChar}
      padMode={config.padMode}
      timing={config.timing}
      hinge={config.hinge}
    />
  );
});

export function PreviewContainer() {
  const { state } = useBuilder();

  return (
    <div className="preview-container">
      <div className="preview-header">
        <h2>Live Preview</h2>
        <div className="preview-info">
          <span>Theme: {state.theme.name}</span>
          <span>Length: {state.config.length}</span>
          <span>Characters: {state.config.characterSet.length}</span>
        </div>
      </div>

      <div 
        className="preview-display"
        style={{
          backgroundColor: state.theme.background,
          fontFamily: state.theme.fontFamily
        }}
      >
        <SplitFlapPreview />
      </div>

      <div className="preview-details">
        <div className="detail-row">
          <span className="label">Current Text:</span>
          <span className="value">"{state.config.text}"</span>
        </div>
        <div className="detail-row">
          <span className="label">Character Set:</span>
          <span className="value character-set-display">
            {state.config.characterSet.split('').map((char, index) => (
              <span key={index} className="char-preview">
                {char === ' ' ? '⎵' : char}
              </span>
            ))}
          </span>
        </div>
        <div className="detail-row">
          <span className="label">Animation Speed:</span>
          <span className="value">{state.config.timing}ms</span>
        </div>
      </div>
    </div>
  );
} 