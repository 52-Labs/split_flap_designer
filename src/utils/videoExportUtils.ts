import { VideoExportConfig, VideoExportResult, SplitFlapConfig, ThemeConfig, VideoFormat } from '../types';
import { saveAs } from 'file-saver';
import { toPng } from 'html-to-image';

/**
 * Animation Recording Infrastructure for split flap displays
 * Implementation of Task 2.2 requirements using MediaRecorder API with Canvas streams
 * Fixed to use proper DOM capture similar to successful image export implementation
 * Enhanced to trigger actual split flap animations during recording
 */

interface RecordingCallbacks {
  onProgress?: (progress: number) => void;
  onTimeUpdate?: (timeRemaining: number) => void;
  onCycleUpdate?: (currentCycle: number) => void;
  onFrameUpdate?: (frameCount: number) => void;
}

interface AnimationSequence {
  texts: string[];
  currentIndex: number;
  lastChangeTime: number;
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
  private fontEmbedCSS: string = '';
  private animationSequence: AnimationSequence;
  private originalText: string;

  constructor(
    private element: HTMLElement,
    private config: VideoExportConfig,
    private displayConfig: SplitFlapConfig,
    private theme: ThemeConfig,
    private callbacks: RecordingCallbacks = {},
    private updateTextCallback?: (newText: string) => void
  ) {
    this.originalText = displayConfig.text;
    this.animationSequence = this.generateAnimationSequence();
  }

  /**
   * Generate a sequence of text values to create animations
   */
  private generateAnimationSequence(): AnimationSequence {
    const baseText = this.displayConfig.text;
    const characterSet = this.displayConfig.characterSet;
    const length = Math.min(baseText.length, this.displayConfig.length);
    
    // Create variations of the text to trigger animations
    const texts: string[] = [];
    
    // Start with random scramble
    let scrambleText = '';
    for (let i = 0; i < length; i++) {
      const randomChar = characterSet[Math.floor(Math.random() * characterSet.length)];
      scrambleText += randomChar;
    }
    texts.push(scrambleText);
    
    // Generate animation cycles
    for (let cycle = 0; cycle < this.config.cycles; cycle++) {
      // Progressive reveal of the target text
      let revealText = scrambleText;
      for (let i = 0; i < baseText.length; i++) {
        // Reveal one character at a time
        revealText = revealText.substring(0, i) + baseText[i] + revealText.substring(i + 1);
        texts.push(revealText);
        
        // Add some random flickers for dramatic effect
        if (Math.random() < 0.3) {
          let flickerText = revealText;
          const flickerPos = Math.floor(Math.random() * flickerText.length);
          const flickerChar = characterSet[Math.floor(Math.random() * characterSet.length)];
          flickerText = flickerText.substring(0, flickerPos) + flickerChar + flickerText.substring(flickerPos + 1);
          texts.push(flickerText);
          texts.push(revealText); // Back to the reveal state
        }
      }
      
      // Hold on final text for a moment
      texts.push(baseText);
      texts.push(baseText);
      
      // If not the last cycle, scramble again for next cycle
      if (cycle < this.config.cycles - 1) {
        for (let i = 0; i < 3; i++) {
          let newScramble = '';
          for (let j = 0; j < length; j++) {
            const randomChar = characterSet[Math.floor(Math.random() * characterSet.length)];
            newScramble += randomChar;
          }
          texts.push(newScramble);
          scrambleText = newScramble;
        }
      }
    }
    
    // End with the final text
    texts.push(baseText);
    
    console.log('Generated animation sequence:', texts);
    
    return {
      texts,
      currentIndex: 0,
      lastChangeTime: 0
    };
  }

  /**
   * Get the FlapDisplay React component instance to trigger animations
   */
  private getFlapDisplayComponent(): any {
    // Try to find the React fiber node for the FlapDisplay component
    const flapElement = this.element.querySelector('[class*="FlapDisplay"], [data-testid*="flap"]') || this.element;
    
    // Access React fiber (this is a bit hacky but necessary for triggering animations)
    const fiberKey = Object.keys(flapElement).find(key => key.startsWith('__reactInternalInstance') || key.startsWith('__reactFiber'));
    
    if (fiberKey) {
      return (flapElement as any)[fiberKey];
    }
    
    return null;
  }

  /**
   * Trigger animation by changing the text value
   */
  private triggerAnimation(newText: string): void {
    try {
      // Method 1: Use React callback if available (preferred method)
      if (this.updateTextCallback) {
        this.updateTextCallback(newText);
        return;
      }
      
      // Method 2: Try to update via custom event
      const event = new CustomEvent('updateSplitFlapText', { 
        detail: { text: newText },
        bubbles: true 
      });
      this.element.dispatchEvent(event);
      
      // Method 3: Direct DOM manipulation as fallback
      const flapElements = this.element.querySelectorAll('[data-kind="digit"]');
      flapElements.forEach((el, index) => {
        if (index < newText.length) {
          // Trigger animation by briefly changing content
          el.textContent = newText[index];
          
          // Force reflow to trigger animation
          el.getBoundingClientRect();
          
          // Add a temporary class to trigger CSS animations
          el.classList.add('animating');
          setTimeout(() => el.classList.remove('animating'), 100);
        }
      });
      
    } catch (error) {
      console.warn('Failed to trigger animation:', error);
    }
  }

  /**
   * Initialize recording infrastructure with Canvas stream
   */
  async initializeRecording(): Promise<void> {
    // Pre-load and embed Google Font data for consistent rendering
    await this.loadAndEmbedFonts();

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
   * Load and embed Google Fonts for consistent rendering across frames
   */
  private async loadAndEmbedFonts(): Promise<void> {
    const fontUrl = 'https://fonts.googleapis.com/css2?family=Share:wght@400;700&display=swap';
    
    try {
      const fontResponse = await fetch(fontUrl);
      const fontCSS = await fontResponse.text();
      
      // Extract font URLs and convert them to base64
      const fontUrls = fontCSS.match(/url\([^)]+\)/g) || [];
      let embeddedFontCSS = fontCSS;
      
      for (const urlMatch of fontUrls) {
        const url = urlMatch.replace(/url\(([^)]+)\)/, '$1').replace(/['"]/g, '');
        if (url.startsWith('http')) {
          try {
            const fontDataResponse = await fetch(url);
            const fontData = await fontDataResponse.arrayBuffer();
            const base64Font = btoa(String.fromCharCode(...new Uint8Array(fontData)));
            const mimeType = url.includes('.woff2') ? 'font/woff2' : 'font/woff';
            const dataUrl = `data:${mimeType};base64,${base64Font}`;
            embeddedFontCSS = embeddedFontCSS.replace(urlMatch, `url(${dataUrl})`);
          } catch (fontError) {
            console.warn('Failed to embed font:', url, fontError);
          }
        }
      }
      
      this.fontEmbedCSS = embeddedFontCSS;
    } catch (error) {
      console.warn('Failed to load font CSS:', error);
      this.fontEmbedCSS = '';
    }

    // Wait for fonts to fully load
    await document.fonts.ready;
    await new Promise(resolve => setTimeout(resolve, 200));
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

    // Start frame capture loop (now async)
    this.startFrameCapture().catch(error => {
      console.error('Frame capture failed:', error);
      this.stopRecording();
    });
  }

  /**
   * Pause recording
   */
  pauseRecording(): void {
    if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
      this.isPaused = true;
      this.mediaRecorder.pause();
      if (this.animationId) {
        // Handle both requestAnimationFrame and setTimeout
        if (typeof this.animationId === 'number') {
          clearTimeout(this.animationId);
        }
        this.animationId = null;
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
      this.startFrameCapture().catch(error => {
        console.error('Frame capture failed on resume:', error);
        this.stopRecording();
      });
    }
  }

  /**
   * Stop recording
   */
  stopRecording(): void {
    this.isRecordingActive = false;
    if (this.animationId) {
      // Handle both requestAnimationFrame and setTimeout
      if (typeof this.animationId === 'number') {
        clearTimeout(this.animationId);
      }
      this.animationId = null;
    }
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.stop();
    }
  }

  /**
   * Frame capture loop with animation cycle management
   */
  private async startFrameCapture(): Promise<void> {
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

         // Trigger animation if it's time for the next text in the sequence
     const changeInterval = (this.config.duration * 1000) / this.animationSequence.texts.length;
     const nextChangeTime = this.animationSequence.currentIndex * changeInterval;
     
     if (currentTime >= nextChangeTime && this.animationSequence.currentIndex < this.animationSequence.texts.length) {
       const nextText = this.animationSequence.texts[this.animationSequence.currentIndex];
       console.log(`Triggering animation ${this.animationSequence.currentIndex}: "${nextText}"`);
       this.triggerAnimation(nextText);
       this.animationSequence.currentIndex++;
       
       // Wait a bit for the animation to start before capturing
       await new Promise(resolve => setTimeout(resolve, 100));
     }

    // Capture frame (now async) with throttling based on framerate
    const frameInterval = 1000 / this.config.framerate;
    const frameTime = Math.floor(currentTime / frameInterval) * frameInterval;
    
    // Only capture frame if we're at the right time interval
    if (Math.abs(currentTime % frameInterval) < 16.67) { // ~60fps tolerance
      await this.captureFrame();
    }

    // Continue loop if recording
    if (currentTime < this.config.duration * 1000) {
      // Use setTimeout for more precise timing control
      const nextFrameTime = frameInterval / 4; // Quarter frame interval for smooth checks
      this.animationId = setTimeout(() => this.startFrameCapture(), nextFrameTime) as any;
    } else {
      this.stopRecording();
    }
  }

  /**
   * Capture current frame to canvas using proper DOM capture
   */
  private async captureFrame(): Promise<void> {
    if (!this.ctx || !this.canvas) return;

    try {
      // Use html-to-image to capture the current state of the DOM element
      // This ensures we get the actual rendered appearance with all styling and animations
      const options = {
        backgroundColor: this.theme.background,
        quality: this.config.quality,
        pixelRatio: 1, // Force 1:1 pixel ratio to prevent scaling issues
        width: this.element.offsetWidth,
        height: this.element.offsetHeight,
        fontEmbedCSS: this.fontEmbedCSS,
        skipFonts: false,
        filter: (node: HTMLElement) => (node.tagName !== 'i' && node.tagName !== 'script'),
        cacheBust: true,
        includeQueryParams: true
      };

      // Capture the DOM element as PNG data URL
      const dataUrl = await toPng(this.element, options);
      
      // Create image from data URL
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = reject;
        img.src = dataUrl;
      });

      // Clear canvas and draw the captured image
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this.ctx.drawImage(img, 0, 0, this.canvas.width, this.canvas.height);

      // Update frame count
      const frameCount = Math.floor((performance.now() - this.startTime) / (1000 / this.config.framerate));
      this.callbacks.onFrameUpdate?.(frameCount);

    } catch (error) {
      console.warn('Failed to capture frame:', error);
      // Fallback to background color if capture fails
      this.ctx.fillStyle = this.theme.background;
      this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }

  /**
   * Finalize recording and create download
   */
  private async finalizeRecording(): Promise<VideoExportResult> {
    // Use the detected MIME type for the blob
    const mimeType = this.getSupportedMimeType();
    const blob = new Blob(this.recordedChunks, { type: mimeType });
    
    // Generate filename with timestamp and correct extension
    const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
    const fileExtension = this.config.format === 'mp4' ? 'mp4' : 'webm';
    const filename = `${this.config.filename}-${timestamp}.${fileExtension}`;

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
   * Cleanup recording resources and restore original text
   */
  cleanup(): void {
    if (this.animationId) {
      // Handle both requestAnimationFrame and setTimeout
      if (typeof this.animationId === 'number') {
        clearTimeout(this.animationId);
      }
      this.animationId = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
    }
    
    // Restore original text
    if (this.updateTextCallback) {
      this.updateTextCallback(this.originalText);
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
  callbacks: RecordingCallbacks = {},
  updateTextCallback?: (newText: string) => void
): Promise<VideoRecorder> {
  const recorder = new VideoRecorder(element, config, displayConfig, theme, callbacks, updateTextCallback);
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
  callbacks: RecordingCallbacks = {},
  updateTextCallback?: (newText: string) => void
): Promise<VideoExportResult> {
  // Modify config for loop creation
  const loopConfig = {
    ...config,
    cycles: config.cycles * 2, // Double cycles for seamless transition
    loop: true
  };

  const recorder = new VideoRecorder(element, loopConfig, displayConfig, theme, callbacks, updateTextCallback);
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