import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useBuilder } from '../../context/BuilderContext';
import { VideoExportConfig, VideoFormat } from '../../types';
import { 
  DEFAULT_VIDEO_EXPORT_CONFIG, 
  VIDEO_FORMATS, 
  VIDEO_FRAMERATES, 
  VIDEO_PRESETS 
} from '../../constants';
import { 
  startVideoRecording, 
  createLoopVideo,
  validateVideoExportConfig, 
  checkVideoRecordingSupport,
  formatDuration,
  VideoRecorder
} from '../../utils/videoExportUtils';

export function VideoExportPanel() {
  const { 
    state, 
    updateConfig,
    setVideoRecording,
    setVideoPaused,
    setVideoProgress, 
    setVideoTimeRemaining,
    setVideoCurrentCycle,
    setVideoRecordedFrames,
    addVideoExportResult, 
    clearVideoExportHistory,
    resetVideoState
  } = useBuilder();

  const [videoConfig, setVideoConfig] = useState<VideoExportConfig>(DEFAULT_VIDEO_EXPORT_CONFIG);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [selectedPreset, setSelectedPreset] = useState<string>('');
  const [supportInfo, setSupportInfo] = useState({ supported: true, message: '' });
  const recorderRef = useRef<VideoRecorder | null>(null);

  // Check browser support on mount
  useEffect(() => {
    const support = checkVideoRecordingSupport();
    setSupportInfo(support);
  }, []);

  // Update video configuration
  const updateVideoConfig = useCallback((updates: Partial<VideoExportConfig>) => {
    const newConfig = { ...videoConfig, ...updates };
    setVideoConfig(newConfig);
    
    // Validate configuration
    const errors = validateVideoExportConfig(newConfig);
    setValidationErrors(errors);
  }, [videoConfig]);

  // Apply video preset
  const applyPreset = useCallback((presetKey: string) => {
    if (presetKey && VIDEO_PRESETS[presetKey as keyof typeof VIDEO_PRESETS]) {
      const preset = VIDEO_PRESETS[presetKey as keyof typeof VIDEO_PRESETS];
      updateVideoConfig(preset);
      setSelectedPreset(presetKey);
    }
  }, [updateVideoConfig]);

  // Start recording
  const handleStartRecording = useCallback(async () => {
    if (validationErrors.length > 0 || !supportInfo.supported) return;
    
    // Target the FlapDisplay component specifically, or fallback to preview-display
    const flapDisplayElement = document.querySelector('.preview-display .FlapDisplay') as HTMLElement;
    const previewElement = document.querySelector('.preview-display') as HTMLElement;
    const elementToCapture = flapDisplayElement || previewElement;
    
    if (!elementToCapture) {
      alert('Preview element not found. Please ensure the display is visible.');
      return;
    }

    console.log('Video recording will capture element:', elementToCapture.className);

    try {
      resetVideoState();
      setVideoRecording(true);

      const callbacks = {
        onProgress: setVideoProgress,
        onTimeUpdate: setVideoTimeRemaining,
        onCycleUpdate: setVideoCurrentCycle,
        onFrameUpdate: setVideoRecordedFrames
      };

      // Create text update callback to trigger animations during recording
      const updateTextCallback = (newText: string) => {
        // Update the builder context to trigger React re-render with new text
        // This will cause the FlapDisplay to animate to the new text
        updateConfig({ text: newText });
      };

      if (videoConfig.loop) {
        const result = await createLoopVideo(
          elementToCapture,
          videoConfig,
          state.config,
          state.theme,
          callbacks,
          updateTextCallback
        );
        addVideoExportResult(result);
      } else {
        recorderRef.current = await startVideoRecording(
          elementToCapture,
          videoConfig,
          state.config,
          state.theme,
          callbacks,
          updateTextCallback
        );
      }

    } catch (error) {
      console.error('Video recording failed:', error);
      
      // Provide more specific error messages based on the error type
      let errorMessage = 'Video recording failed. ';
      if (error instanceof Error) {
        if (error.message.includes('MediaRecorder')) {
          errorMessage += 'Your browser may not support video recording. Please try a different browser.';
        } else if (error.message.includes('captureStream')) {
          errorMessage += 'Canvas video capture is not supported in your browser.';
        } else if (error.message.includes('html-to-image')) {
          errorMessage += 'Failed to capture the display. Please try again or try a different theme.';
        } else {
          errorMessage += error.message;
        }
      } else {
        errorMessage += 'Please try again.';
      }
      
      alert(errorMessage);
      setVideoRecording(false);
    }
  }, [videoConfig, validationErrors, supportInfo, state, setVideoRecording, setVideoProgress, setVideoTimeRemaining, setVideoCurrentCycle, setVideoRecordedFrames, addVideoExportResult, resetVideoState]);

  // Pause recording
  const handlePauseRecording = useCallback(() => {
    if (recorderRef.current) {
      recorderRef.current.pauseRecording();
      setVideoPaused(true);
    }
  }, [setVideoPaused]);

  // Resume recording
  const handleResumeRecording = useCallback(() => {
    if (recorderRef.current) {
      recorderRef.current.resumeRecording();
      setVideoPaused(false);
    }
  }, [setVideoPaused]);

  // Stop recording
  const handleStopRecording = useCallback(() => {
    if (recorderRef.current) {
      recorderRef.current.stopRecording();
      recorderRef.current = null;
    }
    setVideoRecording(false);
    setVideoPaused(false);
  }, [setVideoRecording, setVideoPaused]);

  // Calculate estimated file size
  const getEstimatedFileSize = useCallback(() => {
    const pixels = 800 * 600; // Approximate display size
    const bytesPerSecond = pixels * 0.1 * videoConfig.quality; // Rough estimate
    const totalBytes = bytesPerSecond * videoConfig.duration;
    const mb = totalBytes / (1024 * 1024);
    return mb < 1 ? `${Math.round(mb * 1024)}KB` : `${Math.round(mb * 10) / 10}MB`;
  }, [videoConfig]);

  return (
    <div className="video-export-panel">
      <div className="export-header">
        <h2>Video Recording</h2>
        <div className="export-status">
          {state.video.isRecording && (
            <div className="recording-status">
              <div className="recording-indicator">
                <div className="recording-dot"></div>
                <span>RECORDING</span>
              </div>
              <div className="recording-info">
                <span>{formatDuration(state.video.timeRemaining)}</span>
                <span>Cycle {state.video.currentCycle}/{videoConfig.cycles}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Browser Support Check */}
      {!supportInfo.supported && (
        <div className="support-warning">
          <h4>⚠️ Video Recording Not Supported</h4>
          <p>{supportInfo.message}</p>
          <small>Please try a different browser or update your current browser.</small>
        </div>
      )}

      {/* Video Presets */}
      <div className="export-section">
        <h3>Recording Presets</h3>
        <div className="video-presets">
          {Object.entries(VIDEO_PRESETS).map(([key, preset]) => (
            <button
              key={key}
              className={`preset-button ${selectedPreset === key ? 'active' : ''}`}
              onClick={() => applyPreset(key)}
              disabled={state.video.isRecording || !supportInfo.supported}
            >
              <span className="preset-name">{key}</span>
              <span className="preset-details">
                {preset.framerate}fps • {preset.duration}s • {preset.cycles} cycles
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Recording Settings */}
      <div className="export-section">
        <h3>Recording Settings</h3>
        
        <div className="export-controls">
          <div className="control-row">
            <div className="control-group">
              <label>Format</label>
              <select
                value={videoConfig.format}
                onChange={(e) => updateVideoConfig({ format: e.target.value as VideoFormat })}
                disabled={state.video.isRecording}
              >
                {VIDEO_FORMATS.map(format => (
                  <option key={format.value} value={format.value}>
                    {format.label}
                  </option>
                ))}
              </select>
              <small>{VIDEO_FORMATS.find(f => f.value === videoConfig.format)?.description}</small>
            </div>

            <div className="control-group">
              <label>Frame Rate</label>
              <select
                value={videoConfig.framerate}
                onChange={(e) => updateVideoConfig({ framerate: Number(e.target.value) })}
                disabled={state.video.isRecording}
              >
                {VIDEO_FRAMERATES.map(rate => (
                  <option key={rate.value} value={rate.value}>
                    {rate.label}
                  </option>
                ))}
              </select>
              <small>{VIDEO_FRAMERATES.find(r => r.value === videoConfig.framerate)?.description}</small>
            </div>
          </div>

          <div className="control-row">
            <div className="control-group">
              <label>Duration: {videoConfig.duration}s</label>
              <input
                type="range"
                min="1"
                max="60"
                step="1"
                value={videoConfig.duration}
                onChange={(e) => updateVideoConfig({ duration: Number(e.target.value) })}
                disabled={state.video.isRecording}
              />
              <small>Total recording time</small>
            </div>

            <div className="control-group">
              <label>Animation Cycles: {videoConfig.cycles}</label>
              <input
                type="range"
                min="1"
                max="10"
                step="1"
                value={videoConfig.cycles}
                onChange={(e) => updateVideoConfig({ cycles: Number(e.target.value) })}
                disabled={state.video.isRecording}
              />
              <small>Number of animation repeats</small>
            </div>
          </div>

          <div className="control-row">
            <div className="control-group">
              <label>Quality: {Math.round(videoConfig.quality * 100)}%</label>
              <input
                type="range"
                min="0.3"
                max="1.0"
                step="0.1"
                value={videoConfig.quality}
                onChange={(e) => updateVideoConfig({ quality: Number(e.target.value) })}
                disabled={state.video.isRecording}
              />
              <small>Higher quality = larger file size</small>
            </div>

            <div className="control-group">
              <label>Cycle Delay: {videoConfig.delay}ms</label>
              <input
                type="range"
                min="0"
                max="3000"
                step="100"
                value={videoConfig.delay}
                onChange={(e) => updateVideoConfig({ delay: Number(e.target.value) })}
                disabled={state.video.isRecording}
              />
              <small>Pause between animation cycles</small>
            </div>
          </div>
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
              value={videoConfig.filename}
              onChange={(e) => updateVideoConfig({ filename: e.target.value })}
              disabled={state.video.isRecording}
              placeholder="Enter filename"
            />
            <small>Timestamp will be added automatically</small>
          </div>

          <div className="control-group">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={videoConfig.loop}
                onChange={(e) => updateVideoConfig({ loop: e.target.checked })}
                disabled={state.video.isRecording}
              />
              Create seamless loop video
            </label>
            <small>Doubles cycles for smooth transitions</small>
          </div>

          <div className="video-info">
            <span>Estimated file size: {getEstimatedFileSize()}</span>
            <span>Total frames: ~{Math.round(videoConfig.duration * videoConfig.framerate)}</span>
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

      {/* Recording Progress */}
      {state.video.isRecording && (
        <div className="recording-progress">
          <div className="progress-bar">
            <div 
              className="progress-fill recording" 
              style={{ width: `${state.video.progress}%` }}
            />
          </div>
          <div className="progress-details">
            <span>Progress: {Math.round(state.video.progress)}%</span>
            <span>Frames: {state.video.recordedFrames}</span>
          </div>
        </div>
      )}

      {/* Recording Controls */}
      <div className="recording-controls">
        {!state.video.isRecording ? (
          <button
            className="record-button start"
            onClick={handleStartRecording}
            disabled={validationErrors.length > 0 || !supportInfo.supported}
          >
            <span className="record-icon">●</span>
            Start Recording
          </button>
        ) : (
          <div className="recording-actions">
            {!state.video.isPaused ? (
              <button
                className="record-button pause"
                onClick={handlePauseRecording}
              >
                <span className="record-icon">⏸</span>
                Pause
              </button>
            ) : (
              <button
                className="record-button resume"
                onClick={handleResumeRecording}
              >
                <span className="record-icon">▶</span>
                Resume
              </button>
            )}
            
            <button
              className="record-button stop"
              onClick={handleStopRecording}
            >
              <span className="record-icon">⏹</span>
              Stop & Download
            </button>
          </div>
        )}
      </div>

      {/* Video Export History */}
      {state.video.videoExportHistory.length > 0 && (
        <div className="export-section">
          <div className="export-history-header">
            <h3>Recent Video Exports</h3>
            <button
              className="clear-history-button"
              onClick={clearVideoExportHistory}
              disabled={state.video.isRecording}
            >
              Clear History
            </button>
          </div>
          
          <div className="video-export-history">
            {state.video.videoExportHistory.slice(0, 5).map((result) => (
              <div key={result.id} className="video-export-result">
                <div className="result-info">
                  <span className="result-filename">{result.filename}</span>
                  <span className="result-details">
                    {result.format.toUpperCase()} • {result.dimensions.width}×{result.dimensions.height} 
                    • {result.framerate}fps • {formatDuration(result.duration)}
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