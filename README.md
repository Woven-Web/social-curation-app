# Social Curation - Event Extractor

A Chrome extension for extracting, curating, and exporting event information from web pages using AI.

## Overview

Social Curation helps you collect events from across the web (Facebook, Luma, Eventbrite, Meetup, etc.) and export them to your preferred platform. It uses AI to intelligently extract event details like dates, times, locations, costs, and descriptions.

## Features

### ✨ Core Features

- **AI-Powered Extraction**: Automatically extracts event information using Google Gemini API or Chrome's built-in AI
- **Side Panel UI**: Persistent, spacious interface for managing your event queue
- **Queue Management**: Organize events into Pending, Exported, and Failed tabs
- **Inline Editing**: Click any event to edit fields before exporting
- **Batch Operations**: Select multiple events to export or delete at once
- **Multi-Tab Support**: Extract from multiple pages simultaneously

### ⌨️ Keyboard Shortcuts

- `Ctrl/Cmd + Shift + E` - Extract event from current page
- `Ctrl/Cmd + Shift + Q` - Open event queue

### 🎯 Smart Extraction

The extension intelligently extracts:
- Event title
- Start and end date/time (ISO 8601 format)
- Physical location
- Online event status and URL
- Cost/pricing information
- Organizer name
- Category/type
- Description
- Source URL
- Event image

### 📤 Export Integrations

- **Airtable** - Export to Airtable bases
- **Notion** - Create pages in Notion databases
- **Google Sheets** - Append rows to spreadsheets
- **JSON** - Copy as structured JSON

## Installation

### Prerequisites

- Chrome browser (version 127+ for built-in AI, any recent version for Gemini API)
- Google Gemini API key ([Get one here](https://aistudio.google.com/app/apikey))

### Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/Woven-Web/social-curation-app.git
   cd social-curation-app
   ```

2. **Load the extension**
   - Open Chrome and navigate to `chrome://extensions/`
   - Enable "Developer mode" (toggle in top-right)
   - Click "Load unpacked"
   - Select the `chrome-extension` directory

3. **Configure AI provider**
   - Click the extension icon to open the side panel
   - Click the settings icon (⚙️)
   - Select "Google Gemini API (Recommended)"
   - Enter your Gemini API key
   - Click "Save Settings"

4. **Optional: Configure export integrations**
   - In settings, enable and configure your preferred platforms
   - See [Export Configuration](#export-configuration) below

## Usage

### Basic Workflow

1. **Browse event pages** - Visit Facebook events, Luma pages, Eventbrite, etc.
2. **Extract events** - Press `Ctrl+Shift+E` or right-click → "Extract Event from this Page"
3. **Review queue** - Click the extension icon to open the side panel
4. **Edit if needed** - Click any event to edit details
5. **Export** - Select events and export to your platform

### Advanced Workflow

```
Browse multiple pages → Extract as you go → Review queue later → Batch export
```

The side panel stays open while you browse, making it easy to collect events throughout your session.

### Context Menu

Right-click anywhere on a page and select **"Extract Event from this Page"** for quick extraction.

## Configuration

### AI Provider Options

#### Google Gemini API (Recommended)
- **Pros**: Works in all Chrome versions, reliable, fast
- **Cons**: Requires API key, costs per request (very affordable)
- **Setup**: Get API key from [Google AI Studio](https://aistudio.google.com/app/apikey)

#### Chrome Built-in AI (Experimental)
- **Pros**: Free, runs locally, no API key needed
- **Cons**: Requires Chrome Canary, experimental, not widely available
- **Setup**:
  1. Install [Chrome Canary](https://www.google.com/chrome/canary/)
  2. Enable flags:
     - `chrome://flags/#optimization-guide-on-device-model` → Enabled BypassPerfRequirement
     - `chrome://flags/#prompt-api-for-gemini-nano` → Enabled
  3. Restart Chrome
  4. Download model at `chrome://components` (look for "Optimization Guide On Device Model")

### Export Configuration

#### Airtable
1. Create a [personal access token](https://airtable.com/create/tokens) with `data.records:write` scope
2. Copy your Base ID from the URL: `airtable.com/[baseId]/...`
3. Enter table name (e.g., "Events")

#### Notion
1. Create an [integration](https://www.notion.so/my-integrations)
2. Share your database with the integration
3. Copy database ID from URL: `notion.so/workspace/[database-id]?v=...`

#### Google Sheets
1. Enable the [Google Sheets API](https://console.cloud.google.com/apis/library/sheets.googleapis.com)
2. Create an [API key](https://console.cloud.google.com/apis/credentials)
3. Make your spreadsheet accessible (share with anyone with link)
4. Copy spreadsheet ID from URL: `docs.google.com/spreadsheets/d/[spreadsheet-id]/edit`

## Architecture

```
chrome-extension/
├── manifest.json              # Extension configuration (Manifest v3)
├── background/
│   └── service-worker.js     # Background service worker, AI coordination
├── content/
│   └── content-script.js     # Page content extraction
├── sidepanel/
│   ├── sidepanel.html        # Queue management UI
│   ├── sidepanel.css         # UI styles
│   └── sidepanel.js          # Queue logic, editing, batch operations
├── options/
│   ├── options.html          # Settings page
│   ├── options.css           # Settings styles
│   └── options.js            # Settings management
├── lib/
│   └── exporters.js          # Export integrations (Airtable, Notion, Sheets)
└── icons/                    # Extension icons
```

## Technical Details

### Token Optimization

The extension optimizes AI requests by:
- Prioritizing structured data (JSON-LD, Schema.org) when available
- Reducing text content from 6000 to 3000 characters (1500 with structured data)
- Compressing whitespace
- Result: **~50-75% fewer tokens** per request

### Structured Data Support

The extension intelligently extracts from:
- JSON-LD (preferred)
- Schema.org microdata
- Open Graph metadata
- Twitter Cards
- Plain text content (fallback)

### Privacy & Security

- All API keys stored locally using Chrome's secure storage
- Data processed locally when using Built-in AI
- When using Gemini API, data sent to Google's servers
- Export integrations only activated on explicit user action
- No telemetry or analytics collected

## Current Limitations

- Export functionality requires manual configuration per platform
- ATProto/Bluesky feed integration not yet implemented
- No automatic duplicate detection
- No calendar integration (iCal export)
- Template system for custom extraction patterns not yet built

## Roadmap

### Phase 1: Polish & Stability ✅
- [x] Side panel UI
- [x] Queue management
- [x] Per-tab extraction tracking
- [x] Keyboard shortcuts
- [x] Context menu integration
- [x] Inline editing

### Phase 2: Smart Features (In Progress)
- [ ] Duplicate detection using fuzzy matching
- [ ] Auto-detect event pages
- [ ] Export profiles/templates
- [ ] Progress indicators for batch operations
- [ ] Calendar export (iCal format)

### Phase 3: Power Features
- [ ] Template system for custom extraction patterns
- [ ] ATProto/Bluesky feed integration
- [ ] Browser history scanning
- [ ] Scheduled/automated extraction
- [ ] Multi-destination export

## Development

### Running Locally

1. Clone the repo
2. Load unpacked extension in Chrome
3. Make changes to files
4. Reload extension in `chrome://extensions/`

### Debugging

- **Service Worker Console**: `chrome://extensions/` → Click "service worker"
- **Side Panel DevTools**: Right-click in side panel → "Inspect"
- **Content Script**: Regular page DevTools (F12)

### Testing

Test on various event platforms:
- [Luma](https://lu.ma)
- [Eventbrite](https://www.eventbrite.com)
- [Facebook Events](https://www.facebook.com/events)
- [Meetup](https://www.meetup.com)
- Any page with Schema.org/Event markup

## Contributing

Contributions welcome! Please:
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT

## Support

For issues, questions, or feature requests, please [open an issue](https://github.com/Woven-Web/social-curation-app/issues) on GitHub.

## Acknowledgments

Built with:
- Chrome Extensions Manifest V3
- Google Gemini API
- Modern web standards (JSON-LD, Schema.org)
