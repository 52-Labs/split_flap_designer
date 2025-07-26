import React, { useState, useRef, useCallback } from 'react';
import { useBuilder } from '../../context/BuilderContext';
import { ExportConfig, ImageFormat } from '../../types';
import { 
  DEFAULT_EXPORT_CONFIG, 
  EXPORT_FORMATS, 
  EXPORT_SCALES, 
  EXPORT_PRESETS 
} from '../../constants';
import { 
  captureDisplayAsImage, 
  batchExport, 
  validateExportConfig, 
  formatFileSize,
  getOptimalDimensions 
} from '../../utils/exportUtils';

export function ExportPanel() {
  const { 
    state, 
    setExporting, 
    setExportProgress, 
    addExportResult, 
    clearExportHistory 
  } = useBuilder();

  const [exportConfig, setExportConfig] = useState<ExportConfig>(DEFAULT_EXPORT_CONFIG);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [selectedPreset, setSelectedPreset] = useState<string>('');
  const previewRef = useRef<HTMLElement | null>(null);

  // Update export configuration
  const updateExportConfig = useCallback((updates: Partial<ExportConfig>) => {
    const newConfig = { ...exportConfig, ...updates };
    setExportConfig(newConfig);
    
    // Validate configuration
    const errors = validateExportConfig(newConfig);
    setValidationErrors(errors);
  }, [exportConfig]);

  // Apply export preset
  const applyPreset = useCallback((presetKey: string) => {
    if (presetKey && EXPORT_PRESETS[presetKey as keyof typeof EXPORT_PRESETS]) {
      const preset = EXPORT_PRESETS[presetKey as keyof typeof EXPORT_PRESETS];
      updateExportConfig(preset);
      setSelectedPreset(presetKey);
    }
  }, [updateExportConfig]);

  // Handle single export
  const handleExport = useCallback(async () => {
    if (validationErrors.length > 0) return;
    
    // Find the preview element - be more specific about what we want to capture
    const previewElement = document.querySelector('.preview-display') as HTMLElement;
    if (!previewElement) {
      alert('Preview element not found. Please ensure the display is visible.');
      return;
    }

    // Debug: Check what's in the preview element
    console.log('Preview element found:', previewElement);
    console.log('Preview element dimensions:', previewElement.offsetWidth, 'x', previewElement.offsetHeight);
    console.log('Preview element children:', previewElement.children.length);
    console.log('Split flap elements in preview:', previewElement.querySelectorAll('[data-kind]').length);
    
    // Find the actual FlapDisplay component - this should be what we capture
    const flapDisplayElement = previewElement.querySelector('[class*="split-flap"], .FlapDisplay, [data-testid]') as HTMLElement;
    if (flapDisplayElement) {
      console.log('Found FlapDisplay element:', flapDisplayElement);
      console.log('FlapDisplay dimensions:', flapDisplayElement.offsetWidth, 'x', flapDisplayElement.offsetHeight);
      console.log('FlapDisplay className:', flapDisplayElement.className);
    }

    // Let's try to capture just the FlapDisplay if it exists, otherwise the preview-display
    const elementToCapture = flapDisplayElement || previewElement;
    console.log('Element to capture:', elementToCapture.className, elementToCapture.offsetWidth, 'x', elementToCapture.offsetHeight);

    try {
      setExporting(true);
      setExportProgress(10);

      // Wait a moment for any animations to complete
      await new Promise(resolve => setTimeout(resolve, 200));
      setExportProgress(25);

      const result = await captureDisplayAsImage(
        elementToCapture,
        exportConfig,
        state.config,
        state.theme
      );

      setExportProgress(100);
      addExportResult(result);
      
      // Reset progress after a delay
      setTimeout(() => setExportProgress(0), 2000);

    } catch (error) {
      console.error('Export failed:', error);
      alert(`Export failed: ${error instanceof Error ? error.message : 'Unknown error'}. Please try again.`);
      setExportProgress(0);
    } finally {
      setExporting(false);
    }
  }, [exportConfig, validationErrors, state, setExporting, setExportProgress, addExportResult]);

  // Handle batch export (all presets)
  const handleBatchExport = useCallback(async () => {
    const previewElement = document.querySelector('.preview-display') as HTMLElement;
    if (!previewElement) {
      alert('Preview element not found. Please ensure the display is visible.');
      return;
    }

    try {
      setExporting(true);
      
      const configs = Object.entries(EXPORT_PRESETS).map(([key, preset]) => ({
        ...DEFAULT_EXPORT_CONFIG,
        ...preset,
        filename: `${preset.filename}-batch`
      }));

      const results = await batchExport(
        previewElement,
        configs,
        state.config,
        state.theme,
        (current, total) => {
          setExportProgress(Math.round((current / total) * 100));
        }
      );

      results.forEach(result => addExportResult(result));
      
      // Reset progress after a delay
      setTimeout(() => setExportProgress(0), 2000);

    } catch (error) {
      console.error('Batch export failed:', error);
      alert('Batch export failed. Please try again.');
    } finally {
      setExporting(false);
    }
  }, [state, setExporting, setExportProgress, addExportResult]);

  // Get preview dimensions for display
  const getPreviewDimensions = useCallback(() => {
    const previewElement = document.querySelector('.preview-display') as HTMLElement;
    if (previewElement) {
      return getOptimalDimensions(previewElement, exportConfig.scale);
    }
    return { width: 0, height: 0 };
  }, [exportConfig.scale]);

  const dimensions = getPreviewDimensions();

  return (
    <div className="export-panel">
      <div className="export-header">
        <h2>Export Settings</h2>
        <div className="export-status">
          {state.export.isExporting && (
            <div className="export-progress">
              <div className="progress-bar">
                <div 
                  className="progress-fill" 
                  style={{ width: `${state.export.progress}%` }}
                />
              </div>
              <span>{state.export.progress}%</span>
            </div>
          )}
        </div>
      </div>

      {/* Export Presets */}
      <div className="export-section">
        <h3>Quick Presets</h3>
        <div className="export-presets">
          {Object.entries(EXPORT_PRESETS).map(([key, preset]) => (
            <button
              key={key}
              className={`preset-button ${selectedPreset === key ? 'active' : ''}`}
              onClick={() => applyPreset(key)}
              disabled={state.export.isExporting}
            >
              <span className="preset-name">{key}</span>
              <span className="preset-details">
                {preset.format.toUpperCase()} • {preset.scale}x
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Format Settings */}
      <div className="export-section">
        <h3>Format & Quality</h3>
        
        <div className="export-controls">
          <div className="control-group">
            <label>Format</label>
            <select
              value={exportConfig.format}
              onChange={(e) => updateExportConfig({ format: e.target.value as ImageFormat })}
              disabled={state.export.isExporting}
            >
              {EXPORT_FORMATS.map(format => (
                <option key={format.value} value={format.value}>
                  {format.label}
                </option>
              ))}
            </select>
            <small>{EXPORT_FORMATS.find(f => f.value === exportConfig.format)?.description}</small>
          </div>

          <div className="control-group">
            <label>Resolution Scale</label>
            <select
              value={exportConfig.scale}
              onChange={(e) => updateExportConfig({ scale: Number(e.target.value) })}
              disabled={state.export.isExporting}
            >
              {EXPORT_SCALES.map(scale => (
                <option key={scale.value} value={scale.value}>
                  {scale.label}
                </option>
              ))}
            </select>
            <small>
              Output: {dimensions.width * exportConfig.scale} × {dimensions.height * exportConfig.scale}px
            </small>
          </div>

          {exportConfig.format === 'jpeg' && (
            <div className="control-group">
              <label>JPEG Quality: {Math.round(exportConfig.quality * 100)}%</label>
              <input
                type="range"
                min="0.1"
                max="1.0"
                step="0.05"
                value={exportConfig.quality}
                onChange={(e) => updateExportConfig({ quality: Number(e.target.value) })}
                disabled={state.export.isExporting}
              />
            </div>
          )}
        </div>
      </div>

      {/* File Settings */}
      <div className="export-section">
        <h3>File Settings</h3>
        
        <div className="export-controls">
          <div className="control-group">
            <label>Filename</label>
            <input
              type="text"
              value={exportConfig.filename}
              onChange={(e) => updateExportConfig({ filename: e.target.value })}
              disabled={state.export.isExporting}
              placeholder="Enter filename"
            />
            <small>Timestamp will be added automatically</small>
          </div>

          <div className="control-group">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={exportConfig.includeMetadata}
                onChange={(e) => updateExportConfig({ includeMetadata: e.target.checked })}
                disabled={state.export.isExporting}
              />
              Include metadata (settings, timestamp)
            </label>
          </div>
        </div>
      </div>

      {/* Validation Errors */}
      {validationErrors.length > 0 && (
        <div className="export-errors">
          <h4>Please fix the following issues:</h4>
          <ul>
            {validationErrors.map((error, index) => (
              <li key={index}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Export Actions */}
      <div className="export-actions">
        <button
          className="export-button primary"
          onClick={handleExport}
          disabled={state.export.isExporting || validationErrors.length > 0}
        >
          {state.export.isExporting ? 'Exporting...' : 'Export Image'}
        </button>

        <button
          className="export-button secondary"
          onClick={handleBatchExport}
          disabled={state.export.isExporting}
        >
          Export All Presets
        </button>
      </div>

      {/* Export History */}
      {state.export.exportHistory.length > 0 && (
        <div className="export-section">
          <div className="export-history-header">
            <h3>Recent Exports</h3>
            <button
              className="clear-history-button"
              onClick={clearExportHistory}
              disabled={state.export.isExporting}
            >
              Clear History
            </button>
          </div>
          
          <div className="export-history">
            {state.export.exportHistory.slice(0, 5).map((result) => (
              <div key={result.id} className="export-result">
                <div className="result-info">
                  <span className="result-filename">{result.filename}</span>
                  <span className="result-details">
                    {result.format.toUpperCase()} • {result.dimensions.width}×{result.dimensions.height} • {formatFileSize(result.size)}
                  </span>
                </div>
                <div className="result-timestamp">
                  {result.timestamp.toLocaleDateString()} {result.timestamp.toLocaleTimeString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
} 