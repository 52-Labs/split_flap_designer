import React, { useState } from 'react';
import { useBuilder } from '../../context/BuilderContext';
import { PRESET_THEMES } from '../../constants';
import { ThemeConfig } from '../../types';

export function ThemeSelector() {
  const { state, updateTheme } = useBuilder();
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [customTheme, setCustomTheme] = useState<ThemeConfig>(state.theme);

  const handlePresetChange = (theme: ThemeConfig) => {
    setIsCustomMode(false);
    updateTheme(theme);
  };

  const handleCustomThemeChange = (field: keyof ThemeConfig, value: string) => {
    const newTheme = { ...customTheme, [field]: value };
    setCustomTheme(newTheme);
    if (isCustomMode) {
      updateTheme(newTheme);
    }
  };

  const enableCustomMode = () => {
    setIsCustomMode(true);
    setCustomTheme(state.theme);
  };

  return (
    <div className="theme-selector">
      <h3 className="section-title">Theme & Styling</h3>
      
      <div className="theme-options">
        <div className="preset-themes">
          <h4>Preset Themes</h4>
          <div className="theme-grid">
            {PRESET_THEMES.map((theme) => (
              <button
                key={theme.name}
                onClick={() => handlePresetChange(theme)}
                className={`theme-card ${state.theme.name === theme.name ? 'active' : ''}`}
                type="button"
              >
                <div 
                  className="theme-preview"
                  style={{ backgroundColor: theme.background }}
                >
                  <span style={{ 
                    fontFamily: theme.fontFamily,
                    color: theme.background === '#f5f5f5' ? '#333' : '#fff'
                  }}>
                    ABC
                  </span>
                </div>
                <span className="theme-name">{theme.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="custom-theme-section">
          <div className="custom-theme-header">
            <h4>Custom Theme</h4>
            <button
              onClick={enableCustomMode}
              className={`custom-toggle ${isCustomMode ? 'active' : ''}`}
              type="button"
            >
              {isCustomMode ? 'Custom Active' : 'Enable Custom'}
            </button>
          </div>

          {isCustomMode && (
            <div className="custom-controls">
              <div className="control-row">
                <label>Background Color</label>
                <input
                  type="color"
                  value={customTheme.background}
                  onChange={(e) => handleCustomThemeChange('background', e.target.value)}
                />
              </div>

              <div className="control-row">
                <label>Font Family</label>
                <select
                  value={customTheme.fontFamily}
                  onChange={(e) => handleCustomThemeChange('fontFamily', e.target.value)}
                >
                  <option value="Share, monospace">Share (Classic)</option>
                  <option value="Arial, sans-serif">Arial</option>
                  <option value="Courier New, monospace">Courier New</option>
                  <option value="Georgia, serif">Georgia</option>
                  <option value="Times New Roman, serif">Times New Roman</option>
                </select>
              </div>

              <div className="control-row">
                <label>Size</label>
                <select
                  value={customTheme.className.includes('XL') ? 'XL' : customTheme.className.includes('L') ? 'L' : 'M'}
                  onChange={(e) => {
                    const size = e.target.value;
                    const baseClass = customTheme.className.replace(/\b[SML]|XL\b/g, '').trim();
                    handleCustomThemeChange('className', `${size} ${baseClass}`);
                  }}
                >
                  <option value="M">Medium (30px)</option>
                  <option value="L">Large (48px)</option>
                  <option value="XL">Extra Large (78px)</option>
                </select>
              </div>

              <div className="control-row">
                <label>Style</label>
                <select
                  value={customTheme.className.includes('darkBordered') ? 'darkBordered' : 
                         customTheme.className.includes('lightBordered') ? 'lightBordered' :
                         customTheme.className.includes('dark') ? 'dark' : 'light'}
                  onChange={(e) => {
                    const style = e.target.value;
                    const size = customTheme.className.includes('XL') ? 'XL' : customTheme.className.includes('L') ? 'L' : 'M';
                    handleCustomThemeChange('className', `${size} ${style}`);
                  }}
                >
                  <option value="light">Light</option>
                  <option value="lightBordered">Light with Border</option>
                  <option value="dark">Dark</option>
                  <option value="darkBordered">Dark with Border</option>
                </select>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
} 