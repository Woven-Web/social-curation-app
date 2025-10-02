# Social Curation - Event Extractor

A Chrome extension that extracts event information from web pages using local AI and exports to various platforms.

## Features

- 🤖 **Local AI Processing**: Uses Chrome's built-in AI (Gemini Nano) when available
- 🔄 **Fallback to Cloud AI**: Supports Google Gemini API as fallback
- 📅 **Smart Event Extraction**: Extracts title, dates, location, cost, description, and more
- 📤 **Multiple Export Options**: Export to Airtable, Notion, or Google Sheets
- 🔒 **Privacy-Focused**: Processes data locally when possible
- ⚙️ **Customizable**: Configure what data to extract and where to export

## Installation

### Development Mode

1. Clone or download this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode" (toggle in top-right)
4. Click "Load unpacked"
5. Select the `chrome-extension` directory

### Chrome Built-in AI Setup (Optional)

Chrome's built-in AI (Gemini Nano) is experimental and requires:

1. Chrome version 127 or higher
2. Enable flags:
   - Go to `chrome://flags/#optimization-guide-on-device-model`
   - Set to "Enabled BypassPerfRequirement"
   - Go to `chrome://flags/#prompt-api-for-gemini-nano`
   - Set to "Enabled"
3. Restart Chrome
4. Visit any website and wait for model download (check `chrome://components/`)

If built-in AI is unavailable, the extension will use Gemini API (requires API key).

## Usage

### Basic Usage

1. Navigate to any web page with event information
2. Click the extension icon in your toolbar
3. Click "Extract Event"
4. Review the extracted information
5. Export to your preferred platform

### Configuration

1. Click the settings icon (⚙️) in the extension popup
2. Configure your AI provider:
   - **Chrome Built-in AI**: No setup needed (if available)
   - **Gemini API**: Enter your API key from [Google AI Studio](https://aistudio.google.com/app/apikey)

3. Configure export integrations:
   - **Airtable**: API key, Base ID, Table name
   - **Notion**: Integration token, Database ID
   - **Google Sheets**: API key, Spreadsheet ID, Sheet name

### Getting API Keys

#### Gemini API
1. Visit [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Create a new API key
3. Copy and paste into extension settings

#### Airtable
1. Visit [Airtable Tokens](https://airtable.com/create/tokens)
2. Create a personal access token with `data.records:write` scope
3. Copy Base ID from your base URL: `airtable.com/[baseId]/...`

#### Notion
1. Visit [Notion Integrations](https://www.notion.so/my-integrations)
2. Create a new integration
3. Share your database with the integration
4. Copy database ID from URL: `notion.so/workspace/[database-id]?v=...`

#### Google Sheets
1. Enable the Google Sheets API in [Google Cloud Console](https://console.cloud.google.com/apis/library/sheets.googleapis.com)
2. Create an API key in [Credentials](https://console.cloud.google.com/apis/credentials)
3. Make your spreadsheet accessible (share with anyone with link)

## Extracted Event Fields

- **Title**: Event name
- **Start Date/Time**: When the event begins (ISO 8601)
- **End Date/Time**: When the event ends (ISO 8601)
- **Location**: Physical venue or address
- **Is Online**: Boolean indicator
- **Online URL**: Link for virtual events
- **Description**: Event details
- **Cost**: Price or "Free"
- **Organizer**: Event organizer name
- **Category**: Event type/category
- **Image URL**: Main event image
- **Source URL**: Original webpage

## Project Structure

```
chrome-extension/
├── manifest.json              # Extension configuration
├── background/
│   └── service-worker.js     # Background service worker
├── content/
│   └── content-script.js     # Page content extraction
├── popup/
│   ├── popup.html            # Main popup UI
│   ├── popup.css             # Popup styles
│   └── popup.js              # Popup logic
├── options/
│   ├── options.html          # Settings page
│   ├── options.css           # Settings styles
│   └── options.js            # Settings logic
├── lib/
│   └── exporters.js          # Export integrations
└── icons/                    # Extension icons
```

## Privacy & Security

- All API keys are stored locally using Chrome's secure storage
- Data is processed locally when using Chrome's built-in AI
- When using Gemini API, data is sent to Google's servers
- Export integrations only send data when you explicitly click export
- No telemetry or analytics are collected

## Troubleshooting

### Chrome Built-in AI not working
- Check Chrome version (127+)
- Verify flags are enabled
- Check model download status at `chrome://components/`
- Try restarting Chrome

### Export failing
- Verify API keys and IDs are correct
- Check integration permissions (Notion sharing, Sheets access)
- Ensure database/table schema matches expected fields

### No events detected
- Ensure the page contains event information
- Try pages with structured data (Schema.org/Event)
- Check browser console for errors

## Future Enhancements

- [ ] Support for custom extraction templates
- [ ] Batch extraction from multiple tabs
- [ ] ATProto/Bluesky feed integration
- [ ] Calendar export (iCal)
- [ ] Browser history scanning
- [ ] Automatic categorization
- [ ] Duplicate detection

## License

MIT

## Contributing

Contributions welcome! Please feel free to submit issues or pull requests.
