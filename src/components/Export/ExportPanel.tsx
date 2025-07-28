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
  getOptimalDimensions,
  generateEmbedCode,
  generateStandaloneHTML 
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
  const [embedOptions, setEmbedOptions] = useState({
    width: 'auto',
    height: 'auto',
    showCode: false,
    embedType: 'iframe' as 'cdn' | 'hosted' | 'iframe',
    hostUrl: 'https://your-domain.com'
  });
  const [copiedEmbed, setCopiedEmbed] = useState(false);
  const [downloadStatus, setDownloadStatus] = useState<'idle' | 'downloading' | 'success' | 'error'>('idle');
  const [downloadMessage, setDownloadMessage] = useState<string>('');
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

      {/* Embed Code Section */}
      <div className="export-section">
        <div className="embed-header">
          <h3>Embed Code</h3>
          <button
            className="toggle-embed-button"
            onClick={() => setEmbedOptions(prev => ({ ...prev, showCode: !prev.showCode }))}
          >
            {embedOptions.showCode ? 'Hide' : 'Show'} Embed Code
          </button>
        </div>

        {embedOptions.showCode && (
          <div className="embed-container">
            <div className="embed-info">
              <p>Copy this code to embed the split flap display on your website. All current settings are included.</p>
            </div>

            <div className="embed-controls">
              <div className="control-group">
                <label>Embed Type</label>
                <select
                  value={embedOptions.embedType}
                  onChange={(e) => setEmbedOptions(prev => ({ 
                    ...prev, 
                    embedType: e.target.value as 'cdn' | 'hosted' | 'iframe' 
                  }))}
                >
                  <option value="iframe">IFrame (Recommended)</option>
                  <option value="cdn">Simple Embed</option>
                  <option value="hosted">Self-Hosted</option>
                </select>
                <small>
                  {embedOptions.embedType === 'iframe' && 'Self-contained display in an iframe'}
                  {embedOptions.embedType === 'cdn' && 'Lightweight embed with inline styles'}
                  {embedOptions.embedType === 'hosted' && 'Host the display on your server'}
                </small>
              </div>
              
              {(embedOptions.embedType === 'hosted' || embedOptions.embedType === 'iframe') && (
                <div className="control-group">
                  <label>Host URL</label>
                  <input
                    type="text"
                    value={embedOptions.hostUrl}
                    onChange={(e) => setEmbedOptions(prev => ({ ...prev, hostUrl: e.target.value }))}
                    placeholder="https://your-domain.com"
                  />
                  <small>Your website URL where the embed will be hosted</small>
                </div>
              )}
              
              <div className="control-group">
                <label>Width</label>
                <input
                  type="text"
                  value={embedOptions.width}
                  onChange={(e) => setEmbedOptions(prev => ({ ...prev, width: e.target.value }))}
                  placeholder="auto, 100%, 500px"
                />
              </div>
              <div className="control-group">
                <label>Height</label>
                <input
                  type="text"
                  value={embedOptions.height}
                  onChange={(e) => setEmbedOptions(prev => ({ ...prev, height: e.target.value }))}
                  placeholder="auto, 100%, 200px"
                />
              </div>
            </div>

            <div className="embed-code-wrapper">
              <pre className="embed-code">
                <code>{generateEmbedCode(state.config, state.theme, {
                  width: embedOptions.width,
                  height: embedOptions.height,
                  embedType: embedOptions.embedType,
                  hostUrl: embedOptions.hostUrl
                })}</code>
              </pre>
              <div className="embed-actions">
                <button
                  className="copy-button"
                  onClick={() => {
                    const embedCode = generateEmbedCode(state.config, state.theme, {
                      width: embedOptions.width,
                      height: embedOptions.height,
                      embedType: embedOptions.embedType,
                      hostUrl: embedOptions.hostUrl
                    });
                    navigator.clipboard.writeText(embedCode).then(() => {
                      setCopiedEmbed(true);
                      setTimeout(() => setCopiedEmbed(false), 2000);
                    });
                  }}
                >
                  {copiedEmbed ? 'Copied!' : 'Copy Code'}
                </button>
                <button
                  className={`download-html-button ${downloadStatus !== 'idle' ? `download-${downloadStatus}` : ''}`}
                  onClick={async () => {
                    try {
                      setDownloadStatus('downloading');
                      setDownloadMessage('Preparing download...');
                      
                      // Check if we can create blobs and URLs
                      if (!window.Blob || !window.URL || !window.URL.createObjectURL) {
                        throw new Error('Browser does not support file downloads');
                      }
                      
                      const html = generateStandaloneHTML(state.config, state.theme);
                      const blob = new Blob([html], { type: 'text/html' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `split-flap-display-${Date.now()}.html`;
                      
                      // Add the link to the DOM temporarily
                      document.body.appendChild(a);
                      
                      // Trigger the download
                      a.click();
                      
                      // Clean up
                      document.body.removeChild(a);
                      URL.revokeObjectURL(url);
                      
                      // Show success feedback
                      setDownloadStatus('success');
                      setDownloadMessage('HTML file downloaded successfully! Check your Downloads folder.');
                      setTimeout(() => {
                        setDownloadStatus('idle');
                        setDownloadMessage('');
                      }, 5000);
                      
                    } catch (error) {
                      console.error('Download failed:', error);
                      setDownloadStatus('error');
                      
                      // Provide specific error messages
                      let errorMessage = 'Download failed. ';
                      if (error instanceof Error) {
                        if (error.message.includes('Browser does not support')) {
                          errorMessage += 'Your browser does not support automatic downloads. ';
                        } else {
                          errorMessage += error.message + ' ';
                        }
                      }
                      errorMessage += 'Trying alternative method...';
                      
                      setDownloadMessage(errorMessage);
                      setTimeout(() => {
                        setDownloadStatus('idle');
                        setDownloadMessage('');
                      }, 8000);
                      
                      // Fallback: try to open in new window/tab for manual save
                      try {
                        const html = generateStandaloneHTML(state.config, state.theme);
                        const newWindow = window.open('', '_blank');
                        if (newWindow) {
                          newWindow.document.write(html);
                          newWindow.document.close();
                          setDownloadMessage('Download failed, but HTML opened in new tab. Save manually (Ctrl+S or Cmd+S).');
                        } else {
                          setDownloadMessage('Download and popup blocked. Please allow popups and try again, or copy the embed code manually.');
                        }
                      } catch (fallbackError) {
                        setDownloadMessage('Download failed completely. Please copy the embed code above and create the HTML file manually.');
                      }
                    }
                  }}
                  disabled={downloadStatus === 'downloading'}
                >
                  {downloadStatus === 'downloading' && 'Downloading...'}
                  {downloadStatus === 'success' && 'Downloaded!'}
                  {downloadStatus === 'error' && 'Failed - Try Again'}
                  {downloadStatus === 'idle' && 'Download HTML'}
                </button>
              </div>
            </div>

            <div className="embed-preview-note">
              <h4>Preview</h4>
              <p>Save the HTML file and open it in a browser to see your embedded display in action.</p>
            </div>

            {/* Download status notification */}
            {downloadMessage && (
              <div className={`download-notification ${downloadStatus}`}>
                <span>{downloadMessage}</span>
                <button 
                  className="notification-close"
                  onClick={() => {
                    setDownloadMessage('');
                    setDownloadStatus('idle');
                  }}
                >
                  ×
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
} 