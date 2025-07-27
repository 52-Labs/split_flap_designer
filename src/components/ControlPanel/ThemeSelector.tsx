import React, { useState, useRef } from 'react';
import { useBuilder } from '../../context/BuilderContext';
import { PRESET_THEMES } from '../../constants';
import { ThemeConfig } from '../../types';
import { validateSplitFlapImage, createImageThumbnail, ImageValidationResult } from '../../utils/exportUtils';

export function ThemeSelector() {
  const { state, updateTheme } = useBuilder();
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [customTheme, setCustomTheme] = useState<ThemeConfig>(state.theme);
  const [imageError, setImageError] = useState<string>('');
  const [imageUploading, setImageUploading] = useState(false);
  const [imageThumbnail, setImageThumbnail] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImageError('');
    setImageUploading(true);

    try {
      const validation: ImageValidationResult = await validateSplitFlapImage(file);
      
      if (!validation.isValid) {
        setImageError(validation.error || 'Invalid image');
        setImageUploading(false);
        return;
      }

      // Create thumbnail for preview
      const thumbnail = await createImageThumbnail(validation.dataUrl!, 80);
      setImageThumbnail(thumbnail);

      // Update theme with custom image
      const newTheme = { 
        ...customTheme, 
        customSplitFlapImage: validation.dataUrl,
        name: 'Custom with Image'
      };
      setCustomTheme(newTheme);
      
      if (isCustomMode) {
        updateTheme(newTheme);
      }

    } catch (error) {
      setImageError('Failed to process image. Please try again.');
    } finally {
      setImageUploading(false);
    }
  };

  const removeCustomImage = () => {
    const newTheme = { ...customTheme };
    delete newTheme.customSplitFlapImage;
    setCustomTheme(newTheme);
    setImageThumbnail('');
    setImageError('');
    
    if (isCustomMode) {
      updateTheme(newTheme);
    }

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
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
                    fontSize: '16px', // Fixed size for preview cards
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
                <label>Font Size</label>
                <select
                  value={customTheme.fontSize}
                  onChange={(e) => handleCustomThemeChange('fontSize', e.target.value)}
                >
                  <option value="12px">Extra Small (12px)</option>
                  <option value="16px">Small (16px)</option>
                  <option value="20px">Medium (20px)</option>
                  <option value="24px">Large (24px)</option>
                  <option value="32px">Extra Large (32px)</option>
                  <option value="40px">XX Large (40px)</option>
                  <option value="48px">XXX Large (48px)</option>
                  <option value="56px">Huge (56px)</option>
                  <option value="64px">Massive (64px)</option>
                  <option value="78px">Giant (78px)</option>
                </select>
              </div>

              <div className="control-row">
                <label>Display Size</label>
                <select
                  value={customTheme.className.includes('XL') ? 'XL' : customTheme.className.includes('L') ? 'L' : 'M'}
                  onChange={(e) => {
                    const size = e.target.value;
                    const baseClass = customTheme.className.replace(/\b[SML]|XL\b/g, '').trim();
                    handleCustomThemeChange('className', `${size} ${baseClass}`);
                  }}
                >
                  <option value="M">Medium Container</option>
                  <option value="L">Large Container</option>
                  <option value="XL">Extra Large Container</option>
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

              <div className="control-section">
                <label className="section-label">Custom Split Flap Image</label>
                <div className="image-upload-info">
                  <p className="upload-hint">
                    Upload a custom split flap tile image for realistic appearance.
                    <br />
                    <strong>Recommended:</strong> 400×300px minimum, rectangular format (similar to attached example)
                  </p>
                </div>

                <div className="control-row image-upload-row">
                  <div className="image-upload-controls">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="image-input"
                      disabled={imageUploading}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="upload-button"
                      disabled={imageUploading}
                    >
                      {imageUploading ? 'Processing...' : 'Choose Image'}
                    </button>
                    
                    {customTheme.customSplitFlapImage && (
                      <button
                        type="button"
                        onClick={removeCustomImage}
                        className="remove-image-button"
                        disabled={imageUploading}
                      >
                        Remove Image
                      </button>
                    )}
                  </div>

                  {imageThumbnail && (
                    <div className="image-preview">
                      <img 
                        src={imageThumbnail} 
                        alt="Split flap preview" 
                        className="image-thumbnail"
                      />
                      <span className="preview-label">Preview</span>
                    </div>
                  )}
                </div>

                {imageError && (
                  <div className="error-message">
                    {imageError}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
} 