import React, { memo, useEffect } from 'react';
import { FlapDisplay } from "react-split-flap-effect";
import { useBuilder } from '../../context/BuilderContext';

// Memoized preview component for performance
const SplitFlapPreview = memo(function SplitFlapPreview() {
  const { state } = useBuilder();
  const { config, theme } = state;

  // Apply custom image styles after component mounts
  useEffect(() => {
    if (theme.customSplitFlapImage) {
      // Apply custom styles to split flap elements after they render
      const timer = setTimeout(() => {
        const splitFlapElements = document.querySelectorAll('.split-flap-display .flap, .split-flap-display [class*="flap"]');
        splitFlapElements.forEach((element) => {
          const htmlElement = element as HTMLElement;
          htmlElement.style.backgroundImage = `url(${theme.customSplitFlapImage})`;
          htmlElement.style.backgroundSize = 'cover';
          htmlElement.style.backgroundPosition = 'center';
          htmlElement.style.backgroundRepeat = 'no-repeat';
        });
      }, 100);

      return () => clearTimeout(timer);
    }
  }, [theme.customSplitFlapImage, state.previewKey]);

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
  const hasCustomImage = !!state.theme.customSplitFlapImage;

  return (
    <div className="preview-container">
      <div className="preview-header">
        <h2>Live Preview</h2>
        <div className="preview-info">
          <span>Theme: {state.theme.name}</span>
          <span>Length: {state.config.length}</span>
          <span>Characters: {state.config.characterSet.length}</span>
          <span>Font Size: {state.theme.fontSize}</span>
          {hasCustomImage && (
            <span className="custom-image-indicator">
              🖼️ Custom Image Applied
            </span>
          )}
        </div>
      </div>

      <div 
        className={`preview-display ${hasCustomImage ? 'has-custom-image' : ''}`}
        style={{
          backgroundColor: state.theme.background,
          ...(state.theme.customSplitFlapImage && {
            '--custom-split-flap-image': `url(${state.theme.customSplitFlapImage})`
          } as React.CSSProperties)
        } as React.CSSProperties}
        data-custom-image={hasCustomImage ? 'true' : undefined}
      >
        <div className="split-flap-display">
          <div 
            className="split-flap-wrapper"
            style={{
              fontSize: state.theme.fontSize,
              fontFamily: state.theme.fontFamily
            }}
          >
            <SplitFlapPreview />
          </div>
        </div>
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
        {hasCustomImage && (
          <div className="detail-row">
            <span className="label">Custom Image:</span>
            <span className="value custom-image-status">
              ✅ Applied to split flap tiles
            </span>
          </div>
        )}
      </div>
    </div>
  );
} 