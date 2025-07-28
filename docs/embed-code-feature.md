# Split Flap Display Embed Code Feature

## Overview
The Split Flap Display Builder now includes a powerful embed code feature that allows users to easily integrate their custom split flap displays into any website. The embed code preserves all display settings including text, character set, theme, timing, and visual styling.

## Features

### 1. Multiple Embed Types

#### CDN (Easy) - Default
- **Best for**: Quick implementation, no hosting required
- **How it works**: Loads React and the split-flap library from public CDNs
- **Pros**: No server setup needed, works immediately
- **Cons**: Requires internet connection, depends on third-party CDNs

```html
<!-- Example CDN embed -->
<div id="split-flap-123456" style="width: auto; height: auto;"></div>
<script>
  // Automatically loads dependencies and initializes display
</script>
```

#### Self-Hosted
- **Best for**: Production websites with custom hosting
- **How it works**: Loads a single embed.js file from your server
- **Pros**: Better performance, no external dependencies
- **Cons**: Requires hosting the embed.js file

```html
<!-- Example self-hosted embed -->
<div id="split-flap-123456"></div>
<script src="https://your-domain.com/embed.js"></script>
<script>
  SplitFlapEmbed.init({ /* settings */ });
</script>
```

#### IFrame
- **Best for**: Isolated embedding, sandboxed content
- **How it works**: Embeds the display as an iframe
- **Pros**: Complete isolation, no script conflicts
- **Cons**: Requires server-side implementation

```html
<!-- Example iframe embed -->
<iframe src="https://your-domain.com/embed?settings=..." 
        width="100%" height="200" frameborder="0">
</iframe>
```

### 2. Customizable Dimensions

Users can specify:
- **Width**: auto, 100%, 500px, or any CSS value
- **Height**: auto, 100%, 200px, or any CSS value

### 3. Complete Settings Preservation

The embed code includes:
- **Display Configuration**
  - Text content
  - Character set (NUMERIC, ALPHANUM, CUSTOM)
  - Display length
  - Padding character and mode
  - Animation timing
  - Hinge effect

- **Theme Settings**
  - Theme name and class
  - Background color/gradient
  - Font family and size
  - Character spacing
  - Custom split flap images

### 4. Additional Features

- **Copy to Clipboard**: One-click copy of embed code
- **Download HTML**: Generate a standalone HTML file
- **Live Preview**: See changes reflected in real-time

## Usage Instructions

1. **Configure Your Display**
   - Set your text and display options
   - Choose your preferred theme
   - Adjust timing and animation settings

2. **Open Export Panel**
   - Navigate to the Export section
   - Click "Show Embed Code"

3. **Choose Embed Type**
   - Select CDN for quick implementation
   - Choose Self-Hosted for production
   - Use IFrame for isolated embedding

4. **Set Dimensions** (Optional)
   - Specify custom width/height
   - Leave as 'auto' for responsive sizing

5. **Copy and Implement**
   - Click "Copy Code" to copy embed code
   - Paste into your website's HTML
   - Or download as standalone HTML file

## Implementation Notes

### For CDN Embedding
- Ensure your site allows external scripts
- The display will load asynchronously
- Internet connection required

### For Self-Hosted
1. Generate and host the embed.js file
2. Update the script src to your domain
3. Implement server endpoint for settings

### For IFrame
1. Create server endpoint at /embed
2. Parse settings from query parameters
3. Render the display server-side

## Browser Support
- Chrome 60+
- Firefox 55+
- Safari 11+
- Edge 79+

## Security Considerations
- Embed codes are client-side only
- No sensitive data is transmitted
- Use HTTPS for production embeds
- Consider CSP policies for script loading

## Future Enhancements
- Custom CDN endpoints
- Embed analytics
- Dynamic text updates via API
- Sound effect support
- Multi-line display embeds 