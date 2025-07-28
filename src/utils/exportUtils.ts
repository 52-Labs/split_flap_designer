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
    embedType: 'cdn' as const,
    hostUrl: 'https://your-domain.com'
  };
  
  const mergedOptions = { ...defaultOptions, ...options };
  
  // Create a settings object that includes all configuration
  const settings = {
    config: {
      text: config.text,
      characterSet: config.characterSet,
      length: config.length,
      padChar: config.padChar,
      padMode: config.padMode,
      timing: config.timing,
      hinge: config.hinge
    },
    theme: {
      name: theme.name,
      className: theme.className,
      background: theme.background,
      fontFamily: theme.fontFamily,
      fontSize: theme.fontSize,
      characterSpacing: theme.characterSpacing,
      customSplitFlapImage: theme.customSplitFlapImage
    },
    container: {
      id: mergedOptions.containerId,
      width: mergedOptions.width,
      height: mergedOptions.height
    }
  };

  if (mergedOptions.embedType === 'iframe') {
    // Generate iframe embed code
    const params = new URLSearchParams({
      settings: JSON.stringify(settings),
      width: mergedOptions.width,
      height: mergedOptions.height
    });
    
    return `<!-- Split Flap Display Embed (iframe) -->
<iframe 
  src="${mergedOptions.hostUrl}/embed?${params.toString()}"
  width="${mergedOptions.width === 'auto' ? '100%' : mergedOptions.width}"
  height="${mergedOptions.height === 'auto' ? '200' : mergedOptions.height}"
  frameborder="0"
  style="border: none; overflow: hidden;"
  title="Split Flap Display">
</iframe>
<!-- End Split Flap Display Embed -->`;
  }

  if (mergedOptions.embedType === 'hosted') {
    // Generate hosted version embed code
    return `<!-- Split Flap Display Embed (hosted) -->
<div id="${mergedOptions.containerId}" style="width: ${mergedOptions.width}; height: ${mergedOptions.height};"></div>
<script src="${mergedOptions.hostUrl}/embed.js"></script>
<script>
  SplitFlapEmbed.init({
    containerId: '${mergedOptions.containerId}',
    settings: ${JSON.stringify(settings, null, 2)}
  });
</script>
<!-- End Split Flap Display Embed -->`;
  }

  // Default CDN version
  const embedCode = `<!-- Split Flap Display Embed -->
<div id="${mergedOptions.containerId}" style="width: ${mergedOptions.width}; height: ${mergedOptions.height};"></div>
<script>
(function() {
  // Split Flap Display Configuration
  const settings = ${JSON.stringify(settings, null, 2)};
  
  // Load required dependencies
  const loadScript = (src) => {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  };
  
  const loadScriptWithFallback = async (primarySrc, fallbackSrc) => {
    try {
      await loadScript(primarySrc);
      console.log('Loaded from primary source:', primarySrc);
    } catch (error) {
      console.warn('Primary source failed, trying fallback:', fallbackSrc);
      await loadScript(fallbackSrc);
      console.log('Loaded from fallback source:', fallbackSrc);
    }
  };
  
  const loadStyle = (href) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  };
  
  // Initialize the display
  const initDisplay = async () => {
    try {
      console.log('Loading Split Flap Display dependencies...');
      
      // Load React and dependencies with fallbacks
      await loadScriptWithFallback(
        'https://unpkg.com/react@18/umd/react.production.min.js',
        'https://cdn.jsdelivr.net/npm/react@18/umd/react.production.min.js'
      );
      console.log('React loaded');
      
      await loadScriptWithFallback(
        'https://unpkg.com/react-dom@18/umd/react-dom.production.min.js',
        'https://cdn.jsdelivr.net/npm/react-dom@18/umd/react-dom.production.min.js'
      );
      console.log('ReactDOM loaded');
      
      // Try multiple approaches for the split flap library
      let libraryLoaded = false;
      const libraries = [
        'https://unpkg.com/react-split-flap-effect@latest/dist/index.js',
        'https://cdn.jsdelivr.net/npm/react-split-flap-effect@latest/dist/index.js',
        'https://unpkg.com/react-split-flap-effect@1.0.0/dist/index.js'
      ];
      
      for (const lib of libraries) {
        try {
          await loadScript(lib);
          console.log('react-split-flap-effect loaded from:', lib);
          libraryLoaded = true;
          break;
        } catch (error) {
          console.warn('Failed to load from:', lib, error);
        }
      }
      
      if (!libraryLoaded) {
        throw new Error('Could not load split flap library from any CDN');
      }
      
      // Load the CSS theme for the split flap display
      try {
        loadStyle('https://unpkg.com/react-split-flap-effect@latest/extras/themes.css');
        console.log('CSS theme loaded');
      } catch (error) {
        console.warn('Failed to load CSS theme:', error);
      }
      
      // Debug: Check what's available
      console.log('Window.React:', !!window.React);
      console.log('Window.ReactDOM:', !!window.ReactDOM);
      console.log('Window keys:', Object.keys(window).filter(k => k.includes('React') || k.includes('Flap')));
      
      // Create React element
      const container = document.getElementById(settings.container.id);
      if (!container) {
        console.error('Container not found:', settings.container.id);
        return;
      }
      
      console.log('Container found:', container);
      
      // Apply theme styles
      container.style.cssText = \`
        background: \${settings.theme.background};
        font-family: \${settings.theme.fontFamily};
        font-size: \${settings.theme.fontSize};
        padding: 20px;
        display: inline-block;
        border-radius: 8px;
        box-shadow: 0 4px 8px rgba(0,0,0,0.1);
      \`;
      
      // Add theme class if provided
      if (settings.theme.className) {
        container.className = settings.theme.className;
      }
      
      // Try multiple ways to access the FlapDisplay component
      const e = React.createElement;
      let FlapDisplay = null;
      
      // Debug: List all available components
      console.log('Checking for FlapDisplay component...');
      console.log('window.FlapDisplay:', !!window.FlapDisplay);
      console.log('window.ReactSplitFlapEffect:', !!window.ReactSplitFlapEffect);
      
      // Debug: Show all flap-related properties
      const flapKeys = Object.keys(window).filter(k => k.toLowerCase().includes('flap') || k.toLowerCase().includes('react'));
      console.log('Flap/React related keys:', flapKeys);
      
      // Debug: Try to access each one and see their types
      flapKeys.forEach(key => {
        console.log(\`window.\${key}:\`, typeof window[key], window[key]);
      });
      
      // Method 1: Direct global access (most likely)
      if (typeof window.FlapDisplay === 'function') {
        FlapDisplay = window.FlapDisplay;
        console.log('Found FlapDisplay as direct global function');
      }
      // Method 2: Check if it's in ReactSplitFlapEffect namespace
      else if (window.ReactSplitFlapEffect?.FlapDisplay) {
        FlapDisplay = window.ReactSplitFlapEffect.FlapDisplay;
        console.log('Found FlapDisplay in ReactSplitFlapEffect namespace');
      }
      // Method 3: Check if it's the default export
      else if (window.ReactSplitFlapEffect?.default) {
        FlapDisplay = window.ReactSplitFlapEffect.default;
        console.log('Found FlapDisplay as default export');
      }
      // Method 4: Check if the whole module is the component
      else if (typeof window.ReactSplitFlapEffect === 'function') {
        FlapDisplay = window.ReactSplitFlapEffect;
        console.log('Found FlapDisplay as direct function');
      }
      // Method 5: Try all available flap-related components
      else if (window.Flap) {
        FlapDisplay = window.Flap;
        console.log('Found FlapDisplay as window.Flap');
      }
      // Method 6: Try the FlapStack component as fallback
      else if (window.FlapStack) {
        FlapDisplay = window.FlapStack;
        console.log('Found FlapDisplay as window.FlapStack');
      }
      
      if (!FlapDisplay) {
        console.error('Split Flap Display library not found. Available window properties:', Object.keys(window));
        // Fallback: create a simple text display
        container.innerHTML = \`
          <div style="color: \${settings.theme.background === '#000000' ? '#ffffff' : '#000000'}; text-align: center; padding: 20px; font-family: \${settings.theme.fontFamily}; font-size: \${settings.theme.fontSize};">
            <div style="margin-bottom: 10px;">Split Flap Display</div>
            <div style="font-weight: bold; letter-spacing: 0.2em;">\${settings.config.text}</div>
            <div style="margin-top: 10px; font-size: 0.7em; opacity: 0.7;">Library loading failed - showing fallback</div>
          </div>
        \`;
        return;
      }
      
      console.log('Creating FlapDisplay element with settings:', settings.config);
      
      const displayElement = e(FlapDisplay, {
        chars: settings.config.characterSet,
        length: settings.config.length,
        value: settings.config.text,
        padMode: settings.config.padMode,
        padChar: settings.config.padChar,
        timing: settings.config.timing,
        hinge: settings.config.hinge,
        className: settings.theme.className
      });
      
      console.log('Rendering FlapDisplay...');
      
      // Render the component
      ReactDOM.render(displayElement, container);
      
      console.log('Split Flap Display rendered successfully!');
      
      // Signal successful load to parent window
      if (window.parent !== window) {
        window.parent.postMessage('split-flap-loaded', '*');
      } else {
        window.postMessage('split-flap-loaded', '*');
      }
      
    } catch (error) {
      console.error('Failed to initialize Split Flap Display:', error);
      
      // Create fallback display
      const container = document.getElementById(settings.container.id);
      if (container) {
        container.innerHTML = \`
          <div style="color: \${settings.theme.background === '#000000' ? '#ffffff' : '#000000'}; text-align: center; padding: 20px; font-family: \${settings.theme.fontFamily}; font-size: \${settings.theme.fontSize}; border: 1px solid #ccc; border-radius: 8px;">
            <div style="margin-bottom: 10px;">Split Flap Display</div>
            <div style="font-weight: bold; letter-spacing: 0.2em;">\${settings.config.text}</div>
            <div style="margin-top: 10px; font-size: 0.7em; opacity: 0.7;">Error: \${error.message}</div>
          </div>
        \`;
      }
    }
  };
  
  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDisplay);
  } else {
    initDisplay();
  }
})();
</script>
<!-- End Split Flap Display Embed -->`;

  return embedCode;
}

// Generate a standalone HTML page with the display
export function generateStandaloneHTML(
  config: SplitFlapConfig, 
  theme: ThemeConfig
): string {
  const embedCode = generateEmbedCode(config, theme, {
    width: '100%',
    height: 'auto',
    embedType: 'cdn'
  });
  
  // Create a simple CSS-only split flap effect as backup
  const simpleSplitFlap = `
    <div class="simple-split-flap">
      ${config.text.padEnd(config.length, config.padChar).split('').map((char, index) => `
        <div class="flap-char" data-char="${char}" style="animation-delay: ${index * 100}ms;">
          <div class="char-display">${char}</div>
        </div>
      `).join('')}
    </div>
    
    <style>
      .simple-split-flap {
        display: flex;
        justify-content: center;
        gap: 2px;
        font-family: ${theme.fontFamily};
        font-size: ${theme.fontSize};
      }
      
      .flap-char {
        background: #333;
        color: #fff;
        width: 1.2em;
        height: 1.5em;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 4px;
        position: relative;
        overflow: hidden;
        animation: flipIn 0.6s ease-out forwards;
        opacity: 0;
      }
      
      .char-display {
        font-weight: bold;
        text-align: center;
      }
      
      @keyframes flipIn {
        0% {
          opacity: 0;
          transform: rotateX(-90deg);
        }
        50% {
          opacity: 0.5;
          transform: rotateX(0deg);
        }
        100% {
          opacity: 1;
          transform: rotateX(0deg);
        }
      }
      
      .flap-char::before {
        content: '';
        position: absolute;
        top: 50%;
        left: 0;
        right: 0;
        height: 1px;
        background: rgba(255,255,255,0.3);
        z-index: 1;
      }
    </style>
  `;
  
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Split Flap Display - ${config.text}</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      background: ${theme.background};
      font-family: ${theme.fontFamily};
    }
    
    #split-flap-container {
      text-align: center;
      margin-bottom: 20px;
    }
    
    #fallback-container {
      display: none;
      text-align: center;
    }
    
    .loading-message {
      color: ${theme.background === '#000000' ? '#ffffff' : '#333333'};
      font-size: 14px;
      margin-top: 20px;
      opacity: 0.7;
    }
    
    /* Theme styles */
    ${theme.className ? `.${theme.className} { /* Add theme-specific styles here */ }` : ''}
  </style>
</head>
<body>
  <div id="split-flap-container">
    ${embedCode}
    <div class="loading-message">Loading split flap display...</div>
  </div>
  
  <div id="fallback-container">
    <h2 style="color: ${theme.background === '#000000' ? '#ffffff' : '#333333'}; margin-bottom: 20px;">Split Flap Display</h2>
    ${simpleSplitFlap}
    <div class="loading-message" style="margin-top: 20px;">
      Using CSS fallback display
    </div>
  </div>

  <script>
    // Fallback mechanism
    let loadingTimeout = setTimeout(() => {
      console.log('Loading timeout - switching to fallback display');
      document.getElementById('split-flap-container').style.display = 'none';
      document.getElementById('fallback-container').style.display = 'block';
    }, 10000); // 10 second timeout

    // Listen for successful load
    window.addEventListener('message', function(event) {
      if (event.data === 'split-flap-loaded') {
        clearTimeout(loadingTimeout);
        document.querySelector('.loading-message').style.display = 'none';
      }
    });

    // Alternative detection - check if React component mounted
    const checkIfLoaded = () => {
      const container = document.querySelector('[id^="split-flap-"]');
      if (container && container.children.length > 1) {
        clearTimeout(loadingTimeout);
        document.querySelector('.loading-message').style.display = 'none';
        return true;
      }
      return false;
    };

    // Check periodically for 8 seconds
    let checks = 0;
    const checkInterval = setInterval(() => {
      checks++;
      if (checkIfLoaded() || checks > 40) { // 40 checks * 200ms = 8 seconds
        clearInterval(checkInterval);
      }
    }, 200);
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