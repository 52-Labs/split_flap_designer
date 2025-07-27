export interface SplitFlapConfig {
  text: string;
  characterSet: string;
  length: number;
  padChar: string;
  padMode: 'auto' | 'start' | 'end';
  timing: number;
  hinge: boolean;
}

export interface ThemeConfig {
  name: string;
  className: string;
  background: string;
  fontFamily: string;
  fontSize: string;
  characterSpacing: string;
  customSplitFlapImage?: string; // Base64 data URL for custom split flap background image
}

// Export System Types - Task 2.1
export interface ExportConfig {
  format: ImageFormat;
  quality: number; // 0.1 to 1.0 for JPEG, ignored for PNG/SVG
  scale: number; // 1x, 2x, 3x for resolution
  width?: number; // Custom width override
  height?: number; // Custom height override
  filename: string;
  includeMetadata: boolean;
}

export interface ExportState {
  isExporting: boolean;
  progress: number; // 0 to 100
  lastExport?: ExportResult;
  exportHistory: ExportResult[];
}

export interface ExportResult {
  id: string;
  filename: string;
  format: ImageFormat;
  size: number; // File size in bytes
  dimensions: { width: number; height: number };
  timestamp: Date;
  config: SplitFlapConfig;
  theme: ThemeConfig;
}

export type ImageFormat = 'png' | 'png-transparent' | 'jpeg' | 'svg';

// Video Export Types - Task 2.2
export interface VideoExportConfig {
  format: VideoFormat;
  quality: number; // 0.1 to 1.0
  framerate: number; // 15, 30, 60 fps
  duration: number; // Recording duration in seconds
  cycles: number; // Number of animation cycles
  delay: number; // Delay between cycles in milliseconds
  loop: boolean; // Whether to create seamless loop
  filename: string;
  includeAudio: boolean; // Future feature
}

export interface VideoExportState {
  isRecording: boolean;
  isPaused: boolean;
  progress: number; // 0 to 100
  timeRemaining: number; // seconds
  currentCycle: number;
  recordedFrames: number;
  lastVideoExport?: VideoExportResult;
  videoExportHistory: VideoExportResult[];
}

export interface VideoExportResult {
  id: string;
  filename: string;
  format: VideoFormat;
  size: number; // File size in bytes
  duration: number; // Video duration in seconds
  framerate: number;
  dimensions: { width: number; height: number };
  timestamp: Date;
  config: SplitFlapConfig;
  theme: ThemeConfig;
  exportConfig: VideoExportConfig;
}

export type VideoFormat = 'webm' | 'mp4';

export interface BuilderState {
  config: SplitFlapConfig;
  theme: ThemeConfig;
  previewKey: number; // For forcing re-renders
  export: ExportState; // Export state management
  video: VideoExportState; // Video export state management
}

export type CharacterSetType = 'NUMERIC' | 'ALPHANUM' | 'CUSTOM';

export interface CharacterSetOption {
  type: CharacterSetType;
  label: string;
  value: string;
} 