# Extension Icons

This directory contains the extension icons. Currently, there's an SVG template that needs to be converted to PNG files at the required sizes.

## Required Icon Sizes

- `icon16.png` - 16x16px (toolbar icon)
- `icon48.png` - 48x48px (extension management page)
- `icon128.png` - 128x128px (Chrome Web Store)

## How to Generate PNG Icons

### Option 1: Using Online Tools

1. Open `icon.svg` in a browser
2. Take screenshots at different zoom levels
3. Or use an online SVG to PNG converter like:
   - https://cloudconvert.com/svg-to-png
   - https://svgtopng.com/

### Option 2: Using ImageMagick

```bash
# Install ImageMagick first (if not installed)
# macOS: brew install imagemagick
# Ubuntu: sudo apt-get install imagemagick

# Generate all sizes
convert -background none icon.svg -resize 16x16 icon16.png
convert -background none icon.svg -resize 48x48 icon48.png
convert -background none icon.svg -resize 128x128 icon128.png
```

### Option 3: Using Inkscape

```bash
# Install Inkscape first
# macOS: brew install --cask inkscape

# Generate all sizes
inkscape icon.svg -w 16 -h 16 -o icon16.png
inkscape icon.svg -w 48 -h 48 -o icon48.png
inkscape icon.svg -w 128 -h 128 -o icon128.png
```

### Option 4: Using Node.js (sharp)

```bash
npm install sharp-cli -g

sharp -i icon.svg -o icon16.png resize 16 16
sharp -i icon.svg -o icon48.png resize 48 48
sharp -i icon.svg -o icon128.png resize 128 128
```

## Temporary Workaround

Until you generate proper PNG files, you can create simple colored squares as placeholders using this command:

```bash
cd chrome-extension/icons

# Create colored placeholder PNGs (macOS/Linux)
convert -size 16x16 xc:'#667eea' icon16.png
convert -size 48x48 xc:'#667eea' icon48.png
convert -size 128x128 xc:'#667eea' icon128.png
```

Or create a simple data URL as a temporary icon in the manifest.json.
