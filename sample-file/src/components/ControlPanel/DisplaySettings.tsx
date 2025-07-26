import React from 'react';
import { useBuilder } from '../../context/BuilderContext';

export function DisplaySettings() {
  const { state, updateConfig } = useBuilder();

  const handleLengthChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const length = parseInt(e.target.value, 10);
    updateConfig({ length });
  };

  const handleTimingChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const timing = parseInt(e.target.value, 10);
    updateConfig({ timing });
  };

  const handlePadModeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const padMode = e.target.value as 'auto' | 'start' | 'end';
    updateConfig({ padMode });
  };

  const handlePadCharChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const padChar = e.target.value.slice(0, 1); // Only first character
    updateConfig({ padChar });
  };

  const handleHingeToggle = (e: React.ChangeEvent<HTMLInputElement>) => {
    updateConfig({ hinge: e.target.checked });
  };

  return (
    <div className="display-settings">
      <h3 className="section-title">Display Settings</h3>
      
      <div className="settings-grid">
        <div className="setting-item">
          <label htmlFor="length-input" className="control-label">
            Display Length
          </label>
          <input
            id="length-input"
            type="range"
            min="1"
            max="50"
            value={state.config.length}
            onChange={handleLengthChange}
            className="range-input"
          />
          <div className="range-value">{state.config.length} characters</div>
        </div>

        <div className="setting-item">
          <label htmlFor="timing-input" className="control-label">
            Animation Speed
          </label>
          <input
            id="timing-input"
            type="range"
            min="10"
            max="100"
            value={state.config.timing}
            onChange={handleTimingChange}
            className="range-input"
          />
          <div className="range-value">{state.config.timing}ms (faster ← → slower)</div>
        </div>

        <div className="setting-item">
          <label htmlFor="pad-mode-select" className="control-label">
            Text Alignment
          </label>
          <select
            id="pad-mode-select"
            value={state.config.padMode}
            onChange={handlePadModeChange}
            className="select-input"
          >
            <option value="auto">Auto (Smart alignment)</option>
            <option value="start">Left aligned</option>
            <option value="end">Right aligned</option>
          </select>
        </div>

        <div className="setting-item">
          <label htmlFor="pad-char-input" className="control-label">
            Fill Character
          </label>
          <input
            id="pad-char-input"
            type="text"
            value={state.config.padChar}
            onChange={handlePadCharChange}
            className="char-input"
            maxLength={1}
            placeholder="Space"
          />
        </div>

        <div className="setting-item checkbox-item">
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={state.config.hinge}
              onChange={handleHingeToggle}
              className="checkbox-input"
            />
            <span className="checkbox-text">Show center hinge line</span>
          </label>
        </div>
      </div>
    </div>
  );
} 