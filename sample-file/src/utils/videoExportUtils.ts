import { VideoExportConfig, VideoExportResult, SplitFlapConfig, ThemeConfig, VideoFormat } from '../types';
import { saveAs } from 'file-saver';

/**
 * Animation Recording Infrastructure for split flap displays
 * Implementation of Task 2.2 requirements using MediaRecorder API with Canvas streams
 */

interface RecordingCallbacks {
  onProgress?: (progress: number) => void;
  onTimeUpdate?: (timeRemaining: number) => void;
  onCycleUpdate?: (currentCycle: number) => void;
  onFrameUpdate?: (frameCount: number) => void;
}

export class VideoRecorder {
  private mediaRecorder: MediaRecorder | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private stream: MediaStream | null = null;
  private recordedChunks: Blob[] = [];
  private animationId: number | null = null;
  private startTime: number = 0;
  private pausedTime: number = 0;
  private isRecordingActive = false;
  private isPaused = false;

  constructor(
    private element: HTMLElement,
    private config: VideoExportConfig,
    private displayConfig: SplitFlapConfig,
    private theme: ThemeConfig,
    private callbacks: RecordingCallbacks = {}
  ) {}

  /**
   * Initialize recording infrastructure with Canvas stream
   */
  async initializeRecording(): Promise<void> {
    // Create canvas for recording
    const rect = this.element.getBoundingClientRect();
    this.canvas = document.createElement('canvas');
    this.canvas.width = rect.width;
    this.canvas.height = rect.height;
    this.ctx = this.canvas.getContext('2d');

    if (!this.ctx) {
      throw new Error('Failed to get canvas context');
    }

    // Create MediaStream from canvas (MediaRecorder API with Canvas stream per guidance)
    this.stream = this.canvas.captureStream(this.config.framerate);
    
    // Configure MediaRecorder with appropriate codec
    const mimeType = this.getSupportedMimeType();
    
    this.mediaRecorder = new MediaRecorder(this.stream, {
      mimeType,
      videoBitsPerSecond: this.calculateBitrate()
    });

    this.setupMediaRecorderEvents();
    this.recordedChunks = [];
  }

  /**
   * Get supported MIME type based on browser capabilities
   */
  private getSupportedMimeType(): string {
    const formats = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm'
    ];

    for (const format of formats) {
      if (MediaRecorder.isTypeSupported(format)) {
        return format;
      }
    }

    throw new Error('No supported video format found');
  }

  /**
   * Calculate optimal bitrate based on resolution and quality
   */
  private calculateBitrate(): number {
    const pixels = this.canvas!.width * this.canvas!.height;
    const baseRate = Math.max(1000000, pixels * 0.1); // Minimum 1Mbps
    return Math.floor(baseRate * this.config.quality);
  }

  /**
   * Setup MediaRecorder event handlers
   */
  private setupMediaRecorderEvents(): void {
    if (!this.mediaRecorder) return;

    this.mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        this.recordedChunks.push(event.data);
      }
    };

    this.mediaRecorder.onstop = () => {
      this.finalizeRecording();
    };

    this.mediaRecorder.onerror = (event) => {
      console.error('MediaRecorder error:', event);
    };
  }

  /**
   * Start recording with precise timing control
   */
  async startRecording(): Promise<void> {
    if (!this.mediaRecorder || !this.canvas || !this.ctx) {
      throw new Error('Recording not initialized');
    }

    this.isRecordingActive = true;
    this.isPaused = false;
    this.startTime = performance.now();
    this.pausedTime = 0;

    // Start MediaRecorder
    this.mediaRecorder.start(100); // Collect data every 100ms

    // Start frame capture loop
    this.startFrameCapture();
  }

  /**
   * Pause recording
   */
  pauseRecording(): void {
    if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
      this.isPaused = true;
      this.mediaRecorder.pause();
      if (this.animationId) {
        cancelAnimationFrame(this.animationId);
      }
    }
  }

  /**
   * Resume recording
   */
  resumeRecording(): void {
    if (this.mediaRecorder && this.mediaRecorder.state === 'paused') {
      this.isPaused = false;
      this.pausedTime += performance.now() - this.startTime;
      this.mediaRecorder.resume();
      this.startFrameCapture();
    }
  }

  /**
   * Stop recording
   */
  stopRecording(): void {
    this.isRecordingActive = false;
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.stop();
    }
  }

  /**
   * Frame capture loop with animation cycle management
   */
  private startFrameCapture(): void {
    if (!this.isRecordingActive || this.isPaused) return;

    const currentTime = performance.now() - this.startTime - this.pausedTime;
    const progress = Math.min(currentTime / (this.config.duration * 1000), 1);
    
    // Update progress callback
    this.callbacks.onProgress?.(progress * 100);
    
    // Update time remaining
    const timeRemaining = Math.max(0, this.config.duration - (currentTime / 1000));
    this.callbacks.onTimeUpdate?.(timeRemaining);

    // Calculate current animation cycle
    const cycleTime = this.config.duration / this.config.cycles;
    const currentCycle = Math.floor((currentTime / 1000) / cycleTime) + 1;
    this.callbacks.onCycleUpdate?.(Math.min(currentCycle, this.config.cycles));

    // Capture frame
    this.captureFrame();

    // Continue loop if recording
    if (currentTime < this.config.duration * 1000) {
      this.animationId = requestAnimationFrame(() => this.startFrameCapture());
    } else {
      this.stopRecording();
    }
  }

  /**
   * Capture current frame to canvas
   */
  private captureFrame(): void {
    if (!this.ctx || !this.canvas) return;

    // Clear canvas
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // Set background
    this.ctx.fillStyle = this.theme.background;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Get element bounds for scaling
    const rect = this.element.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;

    // Apply scaling
    this.ctx.save();
    this.ctx.scale(scaleX, scaleY);

    // Use html2canvas-like approach for rendering
    this.renderElementToCanvas();

    this.ctx.restore();

    // Update frame count
    const frameCount = Math.floor((performance.now() - this.startTime) / (1000 / this.config.framerate));
    this.callbacks.onFrameUpdate?.(frameCount);
  }

  /**
   * Render DOM element to canvas (simplified version)
   */
  private renderElementToCanvas(): void {
    if (!this.ctx) return;

    // This is a simplified rendering approach
    // In production, you might want to use html2canvas for each frame
    // or implement more sophisticated DOM-to-canvas rendering

    // For now, we'll create a basic representation
    const splitFlapElements = this.element.querySelectorAll('[data-kind="digit"]');
    
    splitFlapElements.forEach((element, index) => {
      const rect = element.getBoundingClientRect();
      const elementRect = this.element.getBoundingClientRect();
      
      const x = rect.left - elementRect.left;
      const y = rect.top - elementRect.top;
      
      // Render split flap character
      if (this.ctx) {
        this.ctx.fillStyle = this.theme.background;
        this.ctx.fillRect(x, y, rect.width, rect.height);
        
        this.ctx.fillStyle = '#ffffff'; // Text color
        this.ctx.font = `${this.theme.fontSize} ${this.theme.fontFamily}`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        
        const text = element.textContent || '';
        this.ctx.fillText(text, x + rect.width / 2, y + rect.height / 2);
      }
    });
  }

  /**
   * Finalize recording and create download
   */
  private async finalizeRecording(): Promise<VideoExportResult> {
    const blob = new Blob(this.recordedChunks, { type: 'video/webm' });
    
    // Generate filename with timestamp
    const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
    const filename = `${this.config.filename}-${timestamp}.${this.config.format}`;

    // Create export result
    const result: VideoExportResult = {
      id: `video-export-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      filename,
      format: this.config.format,
      size: blob.size,
      duration: this.config.duration,
      framerate: this.config.framerate,
      dimensions: {
        width: this.canvas?.width || 0,
        height: this.canvas?.height || 0
      },
      timestamp: new Date(),
      config: this.displayConfig,
      theme: this.theme,
      exportConfig: this.config
    };

    // Trigger download
    saveAs(blob, filename);

    // Cleanup
    this.cleanup();

    return result;
  }

  /**
   * Cleanup recording resources
   */
  cleanup(): void {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
    }
    this.canvas = null;
    this.ctx = null;
    this.stream = null;
    this.mediaRecorder = null;
  }
}

/**
 * Main function to start video recording
 */
export async function startVideoRecording(
  element: HTMLElement,
  config: VideoExportConfig,
  displayConfig: SplitFlapConfig,
  theme: ThemeConfig,
  callbacks: RecordingCallbacks = {}
): Promise<VideoRecorder> {
  const recorder = new VideoRecorder(element, config, displayConfig, theme, callbacks);
  await recorder.initializeRecording();
  await recorder.startRecording();
  return recorder;
}

/**
 * Create seamless loop video
 */
export async function createLoopVideo(
  element: HTMLElement,
  config: VideoExportConfig,
  displayConfig: SplitFlapConfig,
  theme: ThemeConfig,
  callbacks: RecordingCallbacks = {}
): Promise<VideoExportResult> {
  // Modify config for loop creation
  const loopConfig = {
    ...config,
    cycles: config.cycles * 2, // Double cycles for seamless transition
    loop: true
  };

  const recorder = new VideoRecorder(element, loopConfig, displayConfig, theme, callbacks);
  await recorder.initializeRecording();
  
  // Start recording and return promise that resolves when complete
  return new Promise((resolve, reject) => {
    // Override the finalize method to resolve our promise
    const originalFinalize = (recorder as any).finalizeRecording.bind(recorder);
    (recorder as any).finalizeRecording = async () => {
      try {
        const result = await originalFinalize();
        resolve(result);
      } catch (error) {
        reject(error);
      }
    };
    
    recorder.startRecording().catch(reject);
  });
}

/**
 * Validate video export configuration
 */
export function validateVideoExportConfig(config: VideoExportConfig): string[] {
  const errors: string[] = [];

  if (!config.filename.trim()) {
    errors.push('Filename is required');
  }

  if (config.duration < 1 || config.duration > 300) {
    errors.push('Duration must be between 1 and 300 seconds');
  }

  if (config.cycles < 1 || config.cycles > 20) {
    errors.push('Cycles must be between 1 and 20');
  }

  if (config.quality < 0.1 || config.quality > 1.0) {
    errors.push('Quality must be between 0.1 and 1.0');
  }

  if (![15, 30, 60].includes(config.framerate)) {
    errors.push('Framerate must be 15, 30, or 60 FPS');
  }

  if (config.delay < 0 || config.delay > 10000) {
    errors.push('Delay must be between 0 and 10000 milliseconds');
  }

  return errors;
}

/**
 * Check MediaRecorder support
 */
export function checkVideoRecordingSupport(): { supported: boolean; message: string } {
  if (!window.MediaRecorder) {
    return {
      supported: false,
      message: 'MediaRecorder API not supported in this browser'
    };
  }

  if (!HTMLCanvasElement.prototype.captureStream) {
    return {
      supported: false,
      message: 'Canvas captureStream not supported in this browser'
    };
  }

  const testFormats = ['video/webm', 'video/mp4'];
  const supportedFormats = testFormats.filter(format => MediaRecorder.isTypeSupported(format));

  if (supportedFormats.length === 0) {
    return {
      supported: false,
      message: 'No supported video formats available'
    };
  }

  return {
    supported: true,
    message: `Video recording supported with formats: ${supportedFormats.join(', ')}`
  };
}

/**
 * Format duration for display
 */
export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
} 