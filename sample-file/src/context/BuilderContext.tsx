import React, { createContext, useContext, useReducer, ReactNode } from 'react';
import { BuilderState, SplitFlapConfig, ThemeConfig, ExportConfig, ExportState, ExportResult, VideoExportState, VideoExportResult } from '../types';
import { DEFAULT_CONFIG, DEFAULT_THEME, DEFAULT_EXPORT_STATE, DEFAULT_VIDEO_EXPORT_STATE } from '../constants';

type BuilderAction =
  | { type: 'UPDATE_CONFIG'; payload: Partial<SplitFlapConfig> }
  | { type: 'UPDATE_THEME'; payload: ThemeConfig }
  | { type: 'FORCE_PREVIEW_UPDATE' }
  | { type: 'RESET_TO_DEFAULTS' }
  | { type: 'SET_EXPORT_PROGRESS'; payload: number }
  | { type: 'SET_EXPORTING'; payload: boolean }
  | { type: 'ADD_EXPORT_RESULT'; payload: ExportResult }
  | { type: 'CLEAR_EXPORT_HISTORY' }
  | { type: 'SET_VIDEO_RECORDING'; payload: boolean }
  | { type: 'SET_VIDEO_PAUSED'; payload: boolean }
  | { type: 'SET_VIDEO_PROGRESS'; payload: number }
  | { type: 'SET_VIDEO_TIME_REMAINING'; payload: number }
  | { type: 'SET_VIDEO_CURRENT_CYCLE'; payload: number }
  | { type: 'SET_VIDEO_RECORDED_FRAMES'; payload: number }
  | { type: 'ADD_VIDEO_EXPORT_RESULT'; payload: VideoExportResult }
  | { type: 'CLEAR_VIDEO_EXPORT_HISTORY' }
  | { type: 'RESET_VIDEO_STATE' };

const initialState: BuilderState = {
  config: DEFAULT_CONFIG,
  theme: DEFAULT_THEME,
  previewKey: 0,
  export: DEFAULT_EXPORT_STATE,
  video: DEFAULT_VIDEO_EXPORT_STATE
};

function builderReducer(state: BuilderState, action: BuilderAction): BuilderState {
  switch (action.type) {
    case 'UPDATE_CONFIG':
      return {
        ...state,
        config: { ...state.config, ...action.payload },
        previewKey: state.previewKey + 1
      };
    case 'UPDATE_THEME':
      return {
        ...state,
        theme: action.payload,
        previewKey: state.previewKey + 1
      };
    case 'FORCE_PREVIEW_UPDATE':
      return {
        ...state,
        previewKey: state.previewKey + 1
      };
    case 'RESET_TO_DEFAULTS':
      return {
        ...initialState,
        previewKey: state.previewKey + 1
      };
    case 'SET_EXPORT_PROGRESS':
      return {
        ...state,
        export: { ...state.export, progress: action.payload }
      };
    case 'SET_EXPORTING':
      return {
        ...state,
        export: { 
          ...state.export, 
          isExporting: action.payload,
          progress: action.payload ? 0 : state.export.progress
        }
      };
    case 'ADD_EXPORT_RESULT':
      return {
        ...state,
        export: {
          ...state.export,
          isExporting: false,
          progress: 100,
          lastExport: action.payload,
          exportHistory: [action.payload, ...state.export.exportHistory.slice(0, 9)] // Keep last 10
        }
      };
    case 'CLEAR_EXPORT_HISTORY':
      return {
        ...state,
        export: { ...state.export, exportHistory: [] }
      };
    case 'SET_VIDEO_RECORDING':
      return {
        ...state,
        video: { 
          ...state.video, 
          isRecording: action.payload,
          progress: action.payload ? 0 : state.video.progress
        }
      };
    case 'SET_VIDEO_PAUSED':
      return {
        ...state,
        video: { ...state.video, isPaused: action.payload }
      };
    case 'SET_VIDEO_PROGRESS':
      return {
        ...state,
        video: { ...state.video, progress: action.payload }
      };
    case 'SET_VIDEO_TIME_REMAINING':
      return {
        ...state,
        video: { ...state.video, timeRemaining: action.payload }
      };
    case 'SET_VIDEO_CURRENT_CYCLE':
      return {
        ...state,
        video: { ...state.video, currentCycle: action.payload }
      };
    case 'SET_VIDEO_RECORDED_FRAMES':
      return {
        ...state,
        video: { ...state.video, recordedFrames: action.payload }
      };
    case 'ADD_VIDEO_EXPORT_RESULT':
      return {
        ...state,
        video: {
          ...state.video,
          isRecording: false,
          isPaused: false,
          progress: 100,
          lastVideoExport: action.payload,
          videoExportHistory: [action.payload, ...state.video.videoExportHistory.slice(0, 9)] // Keep last 10
        }
      };
    case 'CLEAR_VIDEO_EXPORT_HISTORY':
      return {
        ...state,
        video: { ...state.video, videoExportHistory: [] }
      };
    case 'RESET_VIDEO_STATE':
      return {
        ...state,
        video: DEFAULT_VIDEO_EXPORT_STATE
      };
    default:
      return state;
  }
}

interface BuilderContextType {
  state: BuilderState;
  updateConfig: (config: Partial<SplitFlapConfig>) => void;
  updateTheme: (theme: ThemeConfig) => void;
  forcePreviewUpdate: () => void;
  resetToDefaults: () => void;
  setExportProgress: (progress: number) => void;
  setExporting: (isExporting: boolean) => void;
  addExportResult: (result: ExportResult) => void;
  clearExportHistory: () => void;
  setVideoRecording: (isRecording: boolean) => void;
  setVideoPaused: (isPaused: boolean) => void;
  setVideoProgress: (progress: number) => void;
  setVideoTimeRemaining: (time: number) => void;
  setVideoCurrentCycle: (cycle: number) => void;
  setVideoRecordedFrames: (frames: number) => void;
  addVideoExportResult: (result: VideoExportResult) => void;
  clearVideoExportHistory: () => void;
  resetVideoState: () => void;
}

const BuilderContext = createContext<BuilderContextType | undefined>(undefined);

export function BuilderProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(builderReducer, initialState);

  const updateConfig = (config: Partial<SplitFlapConfig>) => {
    dispatch({ type: 'UPDATE_CONFIG', payload: config });
  };

  const updateTheme = (theme: ThemeConfig) => {
    dispatch({ type: 'UPDATE_THEME', payload: theme });
  };

  const forcePreviewUpdate = () => {
    dispatch({ type: 'FORCE_PREVIEW_UPDATE' });
  };

  const resetToDefaults = () => {
    dispatch({ type: 'RESET_TO_DEFAULTS' });
  };

  const setExportProgress = (progress: number) => {
    dispatch({ type: 'SET_EXPORT_PROGRESS', payload: progress });
  };

  const setExporting = (isExporting: boolean) => {
    dispatch({ type: 'SET_EXPORTING', payload: isExporting });
  };

  const addExportResult = (result: ExportResult) => {
    dispatch({ type: 'ADD_EXPORT_RESULT', payload: result });
  };

  const clearExportHistory = () => {
    dispatch({ type: 'CLEAR_EXPORT_HISTORY' });
  };

  const setVideoRecording = (isRecording: boolean) => {
    dispatch({ type: 'SET_VIDEO_RECORDING', payload: isRecording });
  };

  const setVideoPaused = (isPaused: boolean) => {
    dispatch({ type: 'SET_VIDEO_PAUSED', payload: isPaused });
  };

  const setVideoProgress = (progress: number) => {
    dispatch({ type: 'SET_VIDEO_PROGRESS', payload: progress });
  };

  const setVideoTimeRemaining = (time: number) => {
    dispatch({ type: 'SET_VIDEO_TIME_REMAINING', payload: time });
  };

  const setVideoCurrentCycle = (cycle: number) => {
    dispatch({ type: 'SET_VIDEO_CURRENT_CYCLE', payload: cycle });
  };

  const setVideoRecordedFrames = (frames: number) => {
    dispatch({ type: 'SET_VIDEO_RECORDED_FRAMES', payload: frames });
  };

  const addVideoExportResult = (result: VideoExportResult) => {
    dispatch({ type: 'ADD_VIDEO_EXPORT_RESULT', payload: result });
  };

  const clearVideoExportHistory = () => {
    dispatch({ type: 'CLEAR_VIDEO_EXPORT_HISTORY' });
  };

  const resetVideoState = () => {
    dispatch({ type: 'RESET_VIDEO_STATE' });
  };

  return (
    <BuilderContext.Provider value={{
      state,
      updateConfig,
      updateTheme,
      forcePreviewUpdate,
      resetToDefaults,
      setExportProgress,
      setExporting,
      addExportResult,
      clearExportHistory,
      setVideoRecording,
      setVideoPaused,
      setVideoProgress,
      setVideoTimeRemaining,
      setVideoCurrentCycle,
      setVideoRecordedFrames,
      addVideoExportResult,
      clearVideoExportHistory,
      resetVideoState
    }}>
      {children}
    </BuilderContext.Provider>
  );
}

export function useBuilder() {
  const context = useContext(BuilderContext);
  if (context === undefined) {
    throw new Error('useBuilder must be used within a BuilderProvider');
  }
  return context;
} 