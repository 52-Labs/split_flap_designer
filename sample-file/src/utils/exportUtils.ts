import { toPng, toJpeg, toSvg } from 'html-to-image';
import { saveAs } from 'file-saver';
import { ExportConfig, ExportResult, SplitFlapConfig, ThemeConfig } from '../types';

/**
 * --- FINAL METHOD: Image capture using 'html-to-image' ---
 * This library uses a more modern and robust rendering engine that is
 * better at capturing complex CSS, custom fonts, and component structures.
 * This replaces html2canvas entirely.
 */
export async function captureDisplayAsImage(
  element: HTMLElement,
  config: ExportConfig,
  displayConfig: SplitFlapConfig,
  theme: ThemeConfig
): Promise<ExportResult> {

  console.log(`Starting capture with 'html-to-image' on element: .${element.className}`);

  try {
    const options = {
      backgroundColor: theme.background,
      quality: config.quality,
      pixelRatio: config.scale,
      // Ensure the custom Google Font is embedded directly into the generated image
      fontEmbedCSS: `@import url('https://fonts.googleapis.com/css2?family=Share:wght@400;700&display=swap');`,
      // Filter out any non-essential nodes to prevent capture errors
      filter: (node: HTMLElement) => (node.tagName !== 'i' && node.tagName !== 'script')
    };
    
    let dataUrl: string;
    const format = config.format;

    switch (format) {
      case 'png':
        dataUrl = await toPng(element, options);
        break;
      case 'jpeg':
        dataUrl = await toJpeg(element, options);
        break;
      case 'svg':
        dataUrl = await toSvg(element, options);
        break;
      default:
        throw new Error(`Unsupported format: ${format}`);
    }

    // Log the raw dataUrl for immediate verification
    console.log('--- CAPTURE VERIFICATION ---');
    console.log('Copy and paste this link into a new tab to see the raw output:');
    console.log(dataUrl);
    console.log('--- END VERIFICATION ---');

    // Convert the generated data URL to a Blob for downloading
    const blob = await (await fetch(dataUrl)).blob();
    const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
    const filename = `${config.filename}-${timestamp}.${format}`;

    const result: ExportResult = {
      id: `export-${Date.now()}`,
      filename,
      format,
      size: blob.size,
      dimensions: {
        width: element.offsetWidth * config.scale,
        height: element.offsetHeight * config.scale
      },
      timestamp: new Date(),
      config: displayConfig,
      theme
    };

    saveAs(blob, filename);
    return result;

  } catch (error) {
    console.error("Error capturing image with 'html-to-image':", error);
    // Provide a more helpful error message to the user
    alert("Sorry, the image export failed. This can sometimes happen with complex displays. Please try again, or try a different theme.");
    throw error;
  }
}

// Keep supporting functions for blob creation and metadata (if needed later),
// but they are no longer used by the primary capture logic.

async function canvasToBlob(
  canvas: HTMLCanvasElement, 
  type: string, 
  quality?: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to create blob from canvas'));
      },
      type,
      quality
    );
  });
}

async function addMetadataToBlob(
  blob: Blob, 
  result: ExportResult, 
  mimeType: string
): Promise<Blob> {
  // Metadata embedding would need a different approach for blobs from data URLs
  return blob;
}

/**
 * Batch export functionality for multiple configurations
 */
export async function batchExport(
  element: HTMLElement,
  configs: ExportConfig[],
  displayConfig: SplitFlapConfig,
  theme: ThemeConfig,
  onProgress?: (current: number, total: number) => void
): Promise<ExportResult[]> {
  const results: ExportResult[] = [];
  
  for (let i = 0; i < configs.length; i++) {
    onProgress?.(i, configs.length);
    
    try {
      const result = await captureDisplayAsImage(element, configs[i], displayConfig, theme);
      results.push(result);
      
      // Small delay between exports to prevent browser overload
      await new Promise(resolve => setTimeout(resolve, 100));
    } catch (error) {
      console.error(`Failed to export configuration ${i + 1}:`, error);
    }
  }
  
  onProgress?.(configs.length, configs.length);
  return results;
}

/**
 * Get optimal canvas dimensions based on element size and scale
 */
export function getOptimalDimensions(
  element: HTMLElement, 
  scale: number = 1
): { width: number; height: number } {
  const rect = element.getBoundingClientRect();
  return {
    width: Math.floor(rect.width * scale),
    height: Math.floor(rect.height * scale)
  };
}

/**
 * Validate export configuration
 */
export function validateExportConfig(config: ExportConfig): string[] {
  const errors: string[] = [];
  
  if (!config.filename.trim()) {
    errors.push('Filename is required');
  }
  
  if (config.filename.length > 255) {
    errors.push('Filename is too long (max 255 characters)');
  }
  
  if (config.quality < 0.1 || config.quality > 1.0) {
    errors.push('Quality must be between 0.1 and 1.0');
  }
  
  if (config.scale < 1 || config.scale > 5) {
    errors.push('Scale must be between 1 and 5');
  }
  
  if (config.width && config.width < 100) {
    errors.push('Custom width must be at least 100px');
  }
  
  if (config.height && config.height < 50) {
    errors.push('Custom height must be at least 50px');
  }
  
  return errors;
}

/**
 * Format file size for display
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
} 