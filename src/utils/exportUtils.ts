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
  console.log('Element dimensions:', element.offsetWidth, 'x', element.offsetHeight);
  console.log('Element computed style:', window.getComputedStyle(element));

  // Pre-load and embed the Google Font data
  const fontUrl = 'https://fonts.googleapis.com/css2?family=Share:wght@400;700&display=swap';
  let fontEmbedCSS = '';
  
  try {
    const fontResponse = await fetch(fontUrl);
    const fontCSS = await fontResponse.text();
    console.log('Loaded font CSS:', fontCSS);
    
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
          console.log('Embedded font from:', url);
        } catch (fontError) {
          console.warn('Failed to embed font:', url, fontError);
        }
      }
    }
    
    fontEmbedCSS = embeddedFontCSS;
  } catch (error) {
    console.warn('Failed to load font CSS:', error);
  }

  // Wait for fonts to fully load before capture
  await document.fonts.ready;
  await new Promise(resolve => setTimeout(resolve, 200));

  try {
    const options = {
      backgroundColor: theme.background,
      quality: config.quality,
      pixelRatio: config.scale,
      // Ensure exact dimensions match the source element
      width: element.offsetWidth,
      height: element.offsetHeight,
      // Preserve layout and spacing exactly
      style: {
        transform: 'none',
        'transform-origin': 'unset'
      },
      // Embed the font data directly
      fontEmbedCSS: fontEmbedCSS,
      skipFonts: false,
      // Filter out any non-essential nodes to prevent capture errors
      filter: (node: HTMLElement) => (node.tagName !== 'i' && node.tagName !== 'script'),
      // Preserve all CSS properties exactly as they appear
      cacheBust: true,
      // Include all computed styles
      includeQueryParams: true
    };
    
    let dataUrl: string;
    const format = config.format;

    switch (format) {
      case 'png':
        // For PNG with background, use exact pixel matching without scaling artifacts
        const pngOptions = {
          ...options,
          pixelRatio: 1, // Force 1:1 pixel ratio to prevent scaling issues
          skipFonts: false, // Ensure fonts are properly embedded
          preferredFontFormat: 'woff2'
        };
        dataUrl = await toPng(element, pngOptions);
        break;
      case 'png-transparent':
        // For transparent PNG, remove the background color
        const transparentPngOptions = {
          ...options,
          backgroundColor: 'transparent', // Make background transparent
          pixelRatio: 1, // Force 1:1 pixel ratio to prevent scaling issues
          skipFonts: false, // Ensure fonts are properly embedded
          preferredFontFormat: 'woff2'
        };
        dataUrl = await toPng(element, transparentPngOptions);
        break;
      case 'jpeg':
        // For JPEG, use exact pixel matching
        const jpegOptions = {
          ...options,
          pixelRatio: 1, // Force 1:1 pixel ratio to prevent scaling issues
          skipFonts: false,
          preferredFontFormat: 'woff2'
        };
        dataUrl = await toJpeg(element, jpegOptions);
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
    
    // Use proper file extension - transparent PNG should still use .png
    const fileExtension = format === 'png-transparent' ? 'png' : format;
    const filename = `${config.filename}-${timestamp}.${fileExtension}`;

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

/**
 * Image Upload Utilities for Custom Split Flap Images
 */

export interface ImageValidationResult {
  isValid: boolean;
  error?: string;
  dataUrl?: string;
  dimensions?: { width: number; height: number };
}

/**
 * Validates and processes uploaded split flap image
 * Recommended dimensions: 400x300px minimum, 1:0.75 aspect ratio
 */
export const validateSplitFlapImage = (file: File): Promise<ImageValidationResult> => {
  return new Promise((resolve) => {
    // Check file type
    if (!file.type.startsWith('image/')) {
      resolve({ isValid: false, error: 'Please select a valid image file (PNG, JPEG, WebP)' });
      return;
    }

    // Check file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      resolve({ isValid: false, error: 'Image file must be smaller than 10MB' });
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      
      // Create image to validate dimensions
      const img = new Image();
      img.onload = () => {
        const { width, height } = img;
        
        // Check minimum dimensions
        if (width < 200 || height < 150) {
          resolve({ 
            isValid: false, 
            error: 'Image too small. Minimum dimensions: 200x150px. Recommended: 400x300px or larger for best quality.' 
          });
          return;
        }

        // Check aspect ratio (should be roughly rectangular, like a split flap)
        const aspectRatio = width / height;
        if (aspectRatio < 0.5 || aspectRatio > 3.0) {
          resolve({ 
            isValid: false, 
            error: 'Image aspect ratio should be between 1:2 and 3:1 (width:height) for optimal split flap appearance.' 
          });
          return;
        }

        resolve({
          isValid: true,
          dataUrl,
          dimensions: { width, height }
        });
      };

      img.onerror = () => {
        resolve({ isValid: false, error: 'Unable to process image. Please try a different file.' });
      };

      img.src = dataUrl;
    };

    reader.onerror = () => {
      resolve({ isValid: false, error: 'Unable to read image file.' });
    };

    reader.readAsDataURL(file);
  });
};

/**
 * Creates a preview thumbnail from the uploaded image
 */
export const createImageThumbnail = (dataUrl: string, maxSize: number = 100): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d')!;
      
      // Calculate thumbnail dimensions
      let { width, height } = img;
      if (width > height) {
        if (width > maxSize) {
          height = (height * maxSize) / width;
          width = maxSize;
        }
      } else {
        if (height > maxSize) {
          width = (width * maxSize) / height;
          height = maxSize;
        }
      }
      
      canvas.width = width;
      canvas.height = height;
      
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', 0.8));
    };
    img.src = dataUrl;
  });
}; 