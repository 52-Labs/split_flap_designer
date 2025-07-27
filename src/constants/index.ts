import { CharacterSetOption, ThemeConfig, SplitFlapConfig } from '../types';
import realisticFlapImage from '../assets/split-flap.png';

export const CHARACTER_SETS: CharacterSetOption[] = [
  {
    type: 'NUMERIC',
    label: 'Numbers (0-9)',
    value: ' 0123456789'
  },
  {
    type: 'ALPHANUM',
    label: 'Letters & Numbers',
    value: ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  },
  {
    type: 'CUSTOM',
    label: 'Custom Characters',
    value: ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789,.!?'
  }
];

export const PRESET_THEMES: ThemeConfig[] = [
  {
    name: 'Classic Dark',
    className: 'XL darkBordered',
    background: '#000000',
    fontFamily: 'Share, monospace',
    fontSize: '78px',
    characterSpacing: '0.1em'
  },
  {
    name: 'Classic Light',
    className: 'XL lightBordered',
    background: '#f5f5f5',
    fontFamily: 'Share, monospace',
    fontSize: '78px',
    characterSpacing: '0.1em'
  },
  {
    name: 'Modern Dark',
    className: 'L dark',
    background: '#1a1a1a',
    fontFamily: 'Arial, sans-serif',
    fontSize: '48px',
    characterSpacing: '0.05em'
  },
  {
    name: 'Vintage',
    className: 'XL darkBordered vintage',
    background: '#2d1810',
    fontFamily: 'Courier New, monospace',
    fontSize: '78px',
    characterSpacing: '0.2em'
  },
  {
    name: 'Neon',
    className: 'XL dark neon',
    background: '#0a0a0a',
    fontFamily: 'Share, monospace',
    fontSize: '78px',
    characterSpacing: '0.1em'
  },
  {
    name: 'Realistic',
    className: 'XL dark',
    background: '#111111',
    fontFamily: 'Share, monospace',
    fontSize: '68px',
    characterSpacing: '0.05em',
    customSplitFlapImage: realisticFlapImage
  }
];

export const DEFAULT_CONFIG: SplitFlapConfig = {
  text: 'HELLO WORLD',
  characterSet: CHARACTER_SETS[1].value, // ALPHANUM
  length: 12,
  padChar: ' ',
  padMode: 'auto',
  timing: 30,
  hinge: true
};

export const DEFAULT_THEME: ThemeConfig = PRESET_THEMES[0]; // Classic Dark 

// Export System Constants - Task 2.1
export const DEFAULT_EXPORT_CONFIG = {
  format: 'png-transparent' as const,
  quality: 0.9,
  scale: 1,
  filename: 'split-flap-display',
  includeMetadata: true
};

export const EXPORT_FORMATS = [
  { value: 'png', label: 'PNG (With Background)', description: 'PNG with theme background color' },
  { value: 'png-transparent', label: 'PNG (Transparent)', description: 'PNG with transparent background' },
  { value: 'jpeg', label: 'JPEG (Compressed)', description: 'Smaller file size, no transparency' },
  { value: 'svg', label: 'SVG (Vector)', description: 'Scalable vector format' }
] as const;

export const EXPORT_SCALES = [
  { value: 1, label: '1x (Standard)', description: 'Original size' },
  { value: 2, label: '2x (High-DPI)', description: 'Retina/HiDPI displays' },
  { value: 3, label: '3x (Ultra High-DPI)', description: 'Maximum quality' }
] as const;

export const EXPORT_PRESETS = {
  web: { format: 'png', quality: 0.9, scale: 1, filename: 'split-flap-web' },
  print: { format: 'png', quality: 1.0, scale: 3, filename: 'split-flap-print' },
  social: { format: 'jpeg', quality: 0.85, scale: 2, filename: 'split-flap-social' },
  vector: { format: 'svg', quality: 1.0, scale: 1, filename: 'split-flap-vector' }
} as const;

export const DEFAULT_EXPORT_STATE = {
  isExporting: false,
  progress: 0,
  exportHistory: []
};

// Video Export Constants - Task 2.2
export const DEFAULT_VIDEO_EXPORT_CONFIG = {
  format: 'webm' as const,
  quality: 0.8,
  framerate: 30,
  duration: 10,
  cycles: 2,
  delay: 1000,
  loop: false,
  filename: 'split-flap-animation',
  includeAudio: false
};

export const DEFAULT_VIDEO_EXPORT_STATE = {
  isRecording: false,
  isPaused: false,
  progress: 0,
  timeRemaining: 0,
  currentCycle: 0,
  recordedFrames: 0,
  videoExportHistory: []
};

export const VIDEO_FORMATS = [
  { value: 'webm', label: 'WebM (VP8/VP9)', description: 'Best browser compatibility, smaller files' },
  { value: 'mp4', label: 'MP4 (H.264)', description: 'Universal compatibility, larger files' }
] as const;

export const VIDEO_FRAMERATES = [
  { value: 15, label: '15 FPS', description: 'Smooth, efficient' },
  { value: 30, label: '30 FPS', description: 'Standard quality' },
  { value: 60, label: '60 FPS', description: 'High quality, large files' }
] as const;

export const VIDEO_PRESETS = {
  quick: { format: 'webm', quality: 0.7, framerate: 15, duration: 5, cycles: 1, filename: 'split-flap-quick' },
  standard: { format: 'webm', quality: 0.8, framerate: 30, duration: 10, cycles: 2, filename: 'split-flap-standard' },
  highQuality: { format: 'webm', quality: 0.9, framerate: 60, duration: 15, cycles: 3, filename: 'split-flap-hq' },
  loop: { format: 'webm', quality: 0.8, framerate: 30, duration: 8, cycles: 4, loop: true, filename: 'split-flap-loop' }
} as const; 