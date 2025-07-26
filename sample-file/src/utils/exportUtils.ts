import html2canvas from 'html2canvas';
import { saveAs } from 'file-saver';
import { ExportConfig, ExportResult, SplitFlapConfig, ThemeConfig, ImageFormat } from '../types';

/**
 * Wait for split flap elements to be fully rendered
 */
async function waitForSplitFlapRendering(element: HTMLElement): Promise<void> {
  return new Promise((resolve) => {
    // Wait for the next animation frame to ensure elements are rendered
    requestAnimationFrame(() => {
      // Wait an additional short time for any CSS transitions
      setTimeout(() => {
        resolve();
      }, 100);
    });
  });
}

/**
 * Alternative capture method using a different approach
 */
async function captureWithAlternativeMethod(
  element: HTMLElement,
  config: ExportConfig,
  theme: ThemeConfig
): Promise<HTMLCanvasElement> {
  // Wait for rendering to complete
  await waitForSplitFlapRendering(element);
  
  const options = {
    backgroundColor: theme.background,
    scale: config.scale,
    useCORS: true,
    allowTaint: false,
    width: config.width,
    height: config.height,
    logging: false,
    // Preserve the original layout structure
    onclone: (clonedDoc: Document, clonedElement: HTMLElement) => {
      // Ensure the cloned element preserves its original dimensions and layout
      const originalElement = element;
      const originalRect = originalElement.getBoundingClientRect();
      
      clonedElement.style.width = originalRect.width + 'px';
      clonedElement.style.height = originalRect.height + 'px';
      clonedElement.style.display = 'flex';
      clonedElement.style.flexDirection = 'column';
      clonedElement.style.alignItems = 'center';
      clonedElement.style.justifyContent = 'center';
      
      // Find the split flap container (the actual FlapDisplay component)
      const flapContainer = clonedElement.querySelector('[class*="split-flap"], .split-flap-display, [data-testid]');
      if (flapContainer) {
        const htmlContainer = flapContainer as HTMLElement;
        // Ensure the split flap container maintains horizontal layout
        htmlContainer.style.display = 'flex';
        htmlContainer.style.flexDirection = 'row';
        htmlContainer.style.flexWrap = 'nowrap';
        htmlContainer.style.alignItems = 'center';
        htmlContainer.style.justifyContent = 'center';
        htmlContainer.style.gap = '2px';
      }
      
      // Find all digit/character elements and ensure they display inline
      const splitFlapElements = clonedElement.querySelectorAll('[data-kind="digit"], [class*="flap"], [class*="digit"], [class*="character"]');
      console.log('Found split flap elements in clone:', splitFlapElements.length);
      
      splitFlapElements.forEach((el, index) => {
        const htmlEl = el as HTMLElement;
        const originalEl = element.querySelectorAll('[data-kind="digit"], [class*="flap"], [class*="digit"], [class*="character"]')[index] as HTMLElement;
        
        if (originalEl) {
          // Copy computed styles but maintain layout
          const computedStyle = window.getComputedStyle(originalEl);
          
          // Preserve essential layout properties
          htmlEl.style.display = 'inline-block'; // Force horizontal layout
          htmlEl.style.position = 'relative';
          htmlEl.style.verticalAlign = 'top';
          htmlEl.style.width = computedStyle.width;
          htmlEl.style.height = computedStyle.height;
          htmlEl.style.margin = computedStyle.margin;
          htmlEl.style.padding = computedStyle.padding;
          htmlEl.style.backgroundColor = computedStyle.backgroundColor;
          htmlEl.style.color = computedStyle.color;
          htmlEl.style.fontFamily = computedStyle.fontFamily;
          htmlEl.style.fontSize = computedStyle.fontSize;
          htmlEl.style.fontWeight = computedStyle.fontWeight;
          htmlEl.style.textAlign = computedStyle.textAlign;
          htmlEl.style.lineHeight = computedStyle.lineHeight;
          htmlEl.style.border = computedStyle.border;
          htmlEl.style.borderRadius = computedStyle.borderRadius;
          htmlEl.style.boxShadow = computedStyle.boxShadow;
          htmlEl.style.visibility = 'visible';
          htmlEl.style.opacity = '1';
          
          // Ensure content is preserved
          if (originalEl.textContent && originalEl.textContent.trim()) {
            htmlEl.textContent = originalEl.textContent;
          }
        }
      });
      
      return clonedDoc;
    }
  };
  
  return await html2canvas(element, options);
}

/**
 * Canvas-based image rendering system for split flap displays
 * Implementation of Task 2.1 requirements with high-resolution capture support
 */

export async function captureDisplayAsImage(
  element: HTMLElement,
  config: ExportConfig,
  displayConfig: SplitFlapConfig,
  theme: ThemeConfig
): Promise<ExportResult> {
  
  // Set exporting class to handle any export-specific styling
  element.classList.add('exporting');
  
  try {
    console.log('Starting capture process...');
    console.log('Element to capture:', element.className);
    console.log('Element dimensions:', element.offsetWidth, 'x', element.offsetHeight);
    console.log('Element position:', element.getBoundingClientRect());
    console.log('Split flap elements found:', element.querySelectorAll('[data-kind="digit"], .split-flap, [class*="flap"], [class*="digit"]').length);
    
    // Create a simple, exact capture of what's visible
    let canvas: HTMLCanvasElement;
    
    // Use a simplified approach that captures exactly what's on screen
    const options = {
      backgroundColor: theme.background,
      scale: config.scale,
      useCORS: true,
      allowTaint: false,
      width: config.width || element.offsetWidth * config.scale,
      height: config.height || element.offsetHeight * config.scale,
      x: 0,
      y: 0,
      logging: true,
      // Preserve exact layout and styling
      onclone: (clonedDoc: Document, clonedElement: HTMLElement) => {
        // Copy exact dimensions and styles
        const originalRect = element.getBoundingClientRect();
        clonedElement.style.width = originalRect.width + 'px';
        clonedElement.style.height = originalRect.height + 'px';
        
        // Preserve the original computed styles
        const originalComputedStyle = window.getComputedStyle(element);
        clonedElement.style.display = originalComputedStyle.display;
        clonedElement.style.flexDirection = originalComputedStyle.flexDirection;
        clonedElement.style.alignItems = originalComputedStyle.alignItems;
        clonedElement.style.justifyContent = originalComputedStyle.justifyContent;
        clonedElement.style.padding = originalComputedStyle.padding;
        clonedElement.style.margin = '0';
        clonedElement.style.backgroundColor = theme.background;
        
        // Make sure all content is visible
        clonedElement.style.overflow = 'visible';
        clonedElement.style.visibility = 'visible';
        
        // Find and preserve all children with their exact layout
        const allElements = clonedElement.querySelectorAll('*');
        allElements.forEach((el, index) => {
          const htmlEl = el as HTMLElement;
          const originalElements = element.querySelectorAll('*');
          const originalEl = originalElements[index] as HTMLElement;
          
          if (originalEl) {
            const computedStyle = window.getComputedStyle(originalEl);
            
            // Preserve critical layout styles
            htmlEl.style.display = computedStyle.display;
            htmlEl.style.position = computedStyle.position;
            htmlEl.style.width = computedStyle.width;
            htmlEl.style.height = computedStyle.height;
            htmlEl.style.margin = computedStyle.margin;
            htmlEl.style.padding = computedStyle.padding;
            htmlEl.style.float = computedStyle.float;
            htmlEl.style.clear = computedStyle.clear;
            htmlEl.style.visibility = 'visible';
            htmlEl.style.opacity = '1';
            
            // Preserve text and appearance
            htmlEl.style.fontFamily = computedStyle.fontFamily;
            htmlEl.style.fontSize = computedStyle.fontSize;
            htmlEl.style.fontWeight = computedStyle.fontWeight;
            htmlEl.style.color = computedStyle.color;
            htmlEl.style.backgroundColor = computedStyle.backgroundColor;
            htmlEl.style.border = computedStyle.border;
            htmlEl.style.borderRadius = computedStyle.borderRadius;
            htmlEl.style.textAlign = computedStyle.textAlign;
            htmlEl.style.lineHeight = computedStyle.lineHeight;
            
            // Preserve content
            if (originalEl.textContent && originalEl.textContent.trim()) {
              htmlEl.textContent = originalEl.textContent;
            }
          }
        });
        
        console.log('Cloned element prepared for capture');
        return clonedDoc;
      }
    };

    console.log('Using html2canvas with options:', options);
    canvas = await html2canvas(element, options);
    
    console.log('Canvas created with dimensions:', canvas.width, 'x', canvas.height);
    
    // Handle different export formats
    let blob: Blob;
    let mimeType: string;
    
    switch (config.format) {
      case 'png':
        blob = await canvasToBlob(canvas, 'image/png');
        mimeType = 'image/png';
        break;
      case 'jpeg':
        blob = await canvasToBlob(canvas, 'image/jpeg', config.quality);
        mimeType = 'image/jpeg';
        break;
      case 'svg':
        // For SVG, we'll convert the canvas to SVG
        blob = await canvasToSVGBlob(canvas, element);
        mimeType = 'image/svg+xml';
        break;
      default:
        throw new Error(`Unsupported format: ${config.format}`);
    }

    // Generate filename with timestamp if needed
    const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
    const filename = `${config.filename}-${timestamp}.${config.format}`;

    // Create export result with metadata
    const result: ExportResult = {
      id: `export-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      filename,
      format: config.format,
      size: blob.size,
      dimensions: {
        width: canvas.width,
        height: canvas.height
      },
      timestamp: new Date(),
      config: displayConfig,
      theme
    };

    // Include metadata in blob if requested
    if (config.includeMetadata) {
      blob = await addMetadataToBlob(blob, result, mimeType);
    }

    // Trigger download
    saveAs(blob, filename);

    return result;

  } finally {
    // Clean up export styling
    element.classList.remove('exporting');
  }
}

/**
 * Convert canvas to blob with error handling
 */
async function canvasToBlob(
  canvas: HTMLCanvasElement, 
  type: string, 
  quality?: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Failed to create blob from canvas'));
        }
      },
      type,
      quality
    );
  });
}

/**
 * Convert canvas to SVG blob for vector export
 */
async function canvasToSVGBlob(canvas: HTMLCanvasElement, element: HTMLElement): Promise<Blob> {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', canvas.width.toString());
  svg.setAttribute('height', canvas.height.toString());
  svg.setAttribute('viewBox', `0 0 ${canvas.width} ${canvas.height}`);

  // Create image element in SVG
  const image = document.createElementNS('http://www.w3.org/2000/svg', 'image');
  image.setAttribute('href', canvas.toDataURL());
  image.setAttribute('width', canvas.width.toString());
  image.setAttribute('height', canvas.height.toString());
  
  svg.appendChild(image);

  const svgString = new XMLSerializer().serializeToString(svg);
  return new Blob([svgString], { type: 'image/svg+xml' });
}

/**
 * Add metadata to blob (for PNG/JPEG files)
 */
async function addMetadataToBlob(
  blob: Blob, 
  result: ExportResult, 
  mimeType: string
): Promise<Blob> {
  // For now, return original blob
  // In future, could implement EXIF data injection for JPEG
  // or PNG metadata chunks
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