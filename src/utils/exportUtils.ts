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
  splitFlapConfig: SplitFlapConfig,
  theme: ThemeConfig,
  onProgress?: (current: number, total: number) => void
): Promise<ExportResult[]> {
  const results: ExportResult[] = [];
  
  for (let i = 0; i < configs.length; i++) {
    const config = configs[i];
    const result = await captureDisplayAsImage(element, config, splitFlapConfig, theme);
    results.push(result);
    
    if (onProgress) {
      onProgress(i + 1, configs.length);
    }
  }
  
  return results;
}

// Generate embed code with all settings
export function generateEmbedCode(
  config: SplitFlapConfig, 
  theme: ThemeConfig,
  options?: {
    width?: string;
    height?: string;
    containerId?: string;
    embedType?: 'cdn' | 'hosted' | 'iframe';
    hostUrl?: string;
  }
): string {
  const defaultOptions = {
    width: 'auto',
    height: 'auto',
    containerId: `split-flap-${Date.now()}`,
    embedType: 'iframe' as const,
    hostUrl: 'https://your-domain.com'
  };
  
  const mergedOptions = { ...defaultOptions, ...options };
  
  // For iframe embed (recommended)
  if (mergedOptions.embedType === 'iframe') {
    const htmlContent = generateStandaloneHTML(config, theme);
    const encodedHtml = encodeURIComponent(htmlContent);
    
    return `<!-- Split Flap Display Embed -->
<iframe 
  src="data:text/html;charset=utf-8,${encodedHtml}"
  width="${mergedOptions.width === 'auto' ? '100%' : mergedOptions.width}"
  height="${mergedOptions.height === 'auto' ? '300' : mergedOptions.height}"
  frameborder="0"
  style="border: none; overflow: hidden; border-radius: 8px;"
  title="Split Flap Display - ${config.text}">
</iframe>
<!-- End Split Flap Display Embed -->`;
  }
  
  // For hosted version
  if (mergedOptions.embedType === 'hosted') {
    return `<!-- Split Flap Display Embed (hosted) -->
<iframe 
  src="${mergedOptions.hostUrl}/split-flap-display.html?text=${encodeURIComponent(config.text)}&theme=${encodeURIComponent(theme.name)}"
  width="${mergedOptions.width === 'auto' ? '100%' : mergedOptions.width}"
  height="${mergedOptions.height === 'auto' ? '300' : mergedOptions.height}"
  frameborder="0"
  style="border: none; overflow: hidden; border-radius: 8px;"
  title="Split Flap Display">
</iframe>
<!-- End Split Flap Display Embed -->`;
  }
  
  // Simplified CDN version without React
  const chars = config.text.padEnd(config.length, config.padChar).split('');
  
  return `<!-- Split Flap Display Embed -->
<div id="${mergedOptions.containerId}" style="width: ${mergedOptions.width}; height: ${mergedOptions.height};">
  <link href="https://fonts.googleapis.com/css2?family=Share:wght@700&display=swap" rel="stylesheet">
  <style>
    #${mergedOptions.containerId} {
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 20px;
      background: ${theme.background};
      font-family: ${theme.fontFamily};
      border-radius: 8px;
    }
    
    #${mergedOptions.containerId} .split-flap-char {
      position: relative;
      width: 1em;
      height: 1.5em;
      margin: 0 0.1em;
      font-size: ${theme.fontSize};
      perspective: 500px;
    }
    
    #${mergedOptions.containerId} .flap {
      position: absolute;
      width: 100%;
      height: 50%;
      background: ${theme.background === '#000000' ? '#1a1a1a' : '#333'};
      color: ${theme.background === '#000000' ? '#e0e0e0' : '#fff'};
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: bold;
      overflow: hidden;
      border: 1px solid ${theme.background === '#000000' ? '#444' : '#555'};
    }
    
    #${mergedOptions.containerId} .flap.top {
      top: 0;
      border-bottom: none;
      border-radius: 4px 4px 0 0;
    }
    
    #${mergedOptions.containerId} .flap.bottom {
      bottom: 0;
      border-top: none;
      border-radius: 0 0 4px 4px;
    }
    
    #${mergedOptions.containerId} .flap-char.animate .flap.top {
      animation: flipTop ${config.timing}ms ease-in-out;
    }
    
    @keyframes flipTop {
      0% { transform: rotateX(0deg); }
      100% { transform: rotateX(-90deg); }
    }
  </style>
  
  <div style="display: flex; gap: 0.1em;">
    ${chars.map((char, i) => `
    <div class="split-flap-char" id="${mergedOptions.containerId}-char-${i}">
      <div class="flap top">${char === ' ' ? '&nbsp;' : char}</div>
      <div class="flap bottom">${char === ' ' ? '&nbsp;' : char}</div>
    </div>`).join('')}
  </div>
</div>
<script>
  // Optional: Add animation on load
  (function() {
    const container = document.getElementById('${mergedOptions.containerId}');
    const chars = container.querySelectorAll('.split-flap-char');
    
    // Animate each character on load
    chars.forEach((char, i) => {
      setTimeout(() => {
        char.classList.add('animate');
        setTimeout(() => {
          char.classList.remove('animate');
        }, ${config.timing});
      }, i * 100);
    });
  })();
</script>
<!-- End Split Flap Display Embed -->`;
}

// Generate a standalone HTML page with the display
export function generateStandaloneHTML(
  config: SplitFlapConfig, 
  theme: ThemeConfig
): string {
  // Create a self-contained split-flap display using vanilla JavaScript
  const chars = config.text.padEnd(config.length, config.padChar).split('');
  
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Split Flap Display - ${config.text}</title>
  <link href="https://fonts.googleapis.com/css2?family=Share:wght@700&display=swap" rel="stylesheet">
  <style>
    body {
      margin: 0;
      padding: 0;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      background: ${theme.background};
      font-family: ${theme.fontFamily};
    }
    
    .split-flap-container {
      display: flex;
      gap: ${theme.characterSpacing};
      padding: 40px;
      background: ${theme.background};
      border-radius: 12px;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
    }
    
    .flap-character {
      position: relative;
      width: ${theme.fontSize};
      height: calc(${theme.fontSize} * 1.5);
      perspective: 1000px;
    }
    
    .flap-card {
      position: absolute;
      width: 100%;
      height: 50%;
      background: ${theme.background === '#000000' ? '#1a1a1a' : '#333'};
      color: ${theme.background === '#000000' ? '#e0e0e0' : '#fff'};
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: ${theme.fontSize};
      font-weight: bold;
      overflow: hidden;
      border: 1px solid ${theme.background === '#000000' ? '#444' : '#555'};
    }
    
    .flap-card.top {
      top: 0;
      border-bottom: none;
      border-radius: 8px 8px 0 0;
      transform-origin: bottom;
    }
    
    .flap-card.bottom {
      bottom: 0;
      border-top: none;
      border-radius: 0 0 8px 8px;
      transform-origin: top;
      align-items: flex-start;
    }
    
    .flap-card .char {
      position: absolute;
      width: 100%;
      text-align: center;
    }
    
    .flap-card.top .char {
      bottom: 0;
      transform: translateY(50%);
    }
    
    .flap-card.bottom .char {
      top: 0;
      transform: translateY(-50%);
    }
    
    /* Hinge line */
    ${config.hinge ? `
    .flap-character::after {
      content: '';
      position: absolute;
      top: 50%;
      left: 0;
      right: 0;
      height: 2px;
      background: rgba(0, 0, 0, 0.5);
      transform: translateY(-50%);
      z-index: 10;
    }` : ''}
    
    /* Animation classes */
    .flap-card.animating {
      animation: flip ${config.timing}ms ease-in-out forwards;
    }
    
    .flap-card.top.animating {
      animation-name: flipTop;
    }
    
    .flap-card.bottom.animating {
      animation-name: flipBottom;
    }
    
    @keyframes flipTop {
      0% {
        transform: rotateX(0deg);
      }
      100% {
        transform: rotateX(-90deg);
      }
    }
    
    @keyframes flipBottom {
      0% {
        transform: rotateX(90deg);
      }
      100% {
        transform: rotateX(0deg);
      }
    }
    
    /* Theme classes */
    ${theme.className ? `
    .${theme.className.split(' ')[0]} .flap-card {
      ${theme.className.includes('light') ? `
        background: #f0f0f0;
        color: #333;
        border-color: #ccc;
      ` : ''}
      ${theme.className.includes('XL') ? `
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
      ` : ''}
    }` : ''}
    
    /* Info section */
    .info {
      position: fixed;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%);
      text-align: center;
      color: ${theme.background === '#000000' ? '#888' : '#666'};
      font-size: 14px;
    }
    
    .info h3 {
      margin: 0 0 10px 0;
      color: ${theme.background === '#000000' ? '#ccc' : '#333'};
    }
  </style>
</head>
<body>
  <div class="split-flap-container ${theme.className || ''}">
    ${chars.map((char, index) => `
      <div class="flap-character" data-char="${char}">
        <div class="flap-card top">
          <span class="char">${char === ' ' ? '&nbsp;' : char}</span>
        </div>
        <div class="flap-card bottom">
          <span class="char">${char === ' ' ? '&nbsp;' : char}</span>
        </div>
      </div>
    `).join('')}
  </div>
  
  <div class="info">
    <h3>Split Flap Display</h3>
    <p>Text: "${config.text}" | Theme: ${theme.name} | Characters: ${config.characterSet.length}</p>
    <p>Created with Split Flap Display Builder</p>
  </div>

  <script>
    // Animate the display on load
    document.addEventListener('DOMContentLoaded', function() {
      const characters = document.querySelectorAll('.flap-character');
      const targetText = "${config.text}".padEnd(${config.length}, "${config.padChar}");
      const characterSet = "${config.characterSet}";
      
      // Initial animation
      characters.forEach((charEl, index) => {
        const targetChar = targetText[index];
        const currentChar = charEl.dataset.char;
        
        if (currentChar !== targetChar) {
          setTimeout(() => {
            animateCharacter(charEl, currentChar, targetChar, characterSet);
          }, index * 100); // Stagger the animations
        }
      });
      
      // Function to animate a single character
      function animateCharacter(element, fromChar, toChar, chars) {
        const topCard = element.querySelector('.flap-card.top');
        const bottomCard = element.querySelector('.flap-card.bottom');
        
        // Start animation
        topCard.classList.add('animating');
        
        setTimeout(() => {
          // Update the character
          topCard.querySelector('.char').textContent = toChar === ' ' ? '' : toChar;
          bottomCard.querySelector('.char').textContent = toChar === ' ' ? '' : toChar;
          element.dataset.char = toChar;
          
          // Reset animation
          topCard.classList.remove('animating');
          bottomCard.classList.add('animating');
          
          setTimeout(() => {
            bottomCard.classList.remove('animating');
          }, ${config.timing});
        }, ${config.timing / 2});
      }
      
      // Optional: Add continuous animation
      let animationIndex = 0;
      const messages = ["${config.text}", "SPLIT FLAP", "DISPLAY", "${config.text}"];
      
      setInterval(() => {
        animationIndex = (animationIndex + 1) % messages.length;
        const newText = messages[animationIndex].padEnd(${config.length}, "${config.padChar}");
        
        characters.forEach((charEl, index) => {
          const currentChar = charEl.dataset.char;
          const targetChar = newText[index];
          
          if (currentChar !== targetChar) {
            setTimeout(() => {
              animateCharacter(charEl, currentChar, targetChar, characterSet);
            }, index * 50);
          }
        });
      }, 5000); // Change text every 5 seconds
    });
  </script>
</body>
</html>`;
}

// Generate embed.js file content for self-hosted solution
export function generateEmbedScript(): string {
  return `// Split Flap Display Embed Script
window.SplitFlapEmbed = (function() {
  'use strict';
  
  const loadScript = (src) => {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  };
  
  const init = async (options) => {
    const { containerId, settings } = options;
    
    try {
      // Load dependencies
      await loadScript('https://unpkg.com/react@18/umd/react.production.min.js');
      await loadScript('https://unpkg.com/react-dom@18/umd/react-dom.production.min.js');
      await loadScript('https://unpkg.com/react-split-flap-effect@latest/dist/index.js');
      
      const container = document.getElementById(containerId);
      if (!container) {
        console.error('Container not found:', containerId);
        return;
      }
      
      // Apply styles
      container.style.cssText = \`
        background: \${settings.theme.background};
        font-family: \${settings.theme.fontFamily};
        font-size: \${settings.theme.fontSize};
        padding: 20px;
        display: inline-block;
        width: \${settings.container.width};
        height: \${settings.container.height};
      \`;
      
      // Create and render component
      const e = React.createElement;
      const FlapDisplay = window.FlapDisplay || window.ReactSplitFlapEffect?.FlapDisplay;
      
      if (!FlapDisplay) {
        console.error('FlapDisplay component not found');
        return;
      }
      
      const displayElement = e(FlapDisplay, {
        chars: settings.config.characterSet,
        length: settings.config.length,
        value: settings.config.text,
        padMode: settings.config.padMode,
        padChar: settings.config.padChar,
        timing: settings.config.timing,
        hinge: settings.config.hinge
      });
      
      ReactDOM.render(displayElement, container);
      
    } catch (error) {
      console.error('Failed to initialize Split Flap Display:', error);
    }
  };
  
  return { init };
})();`;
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