// Export functions for various platforms

export async function exportToAirtable(config, eventData) {
  try {
    const { apiKey, baseId, tableName } = config;

    if (!apiKey || !baseId || !tableName) {
      throw new Error('Missing Airtable configuration');
    }

    const url = `https://api.airtable.com/v0/${baseId}/${encodeURIComponent(tableName)}`;

    const fields = {
      'Title': eventData.title,
      'Start Date': eventData.startDateTime,
      'End Date': eventData.endDateTime,
      'Location': eventData.location,
      'Is Online': eventData.isOnline,
      'Online URL': eventData.onlineUrl,
      'Description': eventData.description,
      'Cost': eventData.cost,
      'Organizer': eventData.organizer,
      'Category': eventData.category,
      'Source URL': eventData.sourceUrl
    };

    // Remove null/undefined values
    Object.keys(fields).forEach(key => {
      if (fields[key] === null || fields[key] === undefined) {
        delete fields[key];
      }
    });

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ fields })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'Failed to export to Airtable');
    }

    const result = await response.json();
    return { success: true, id: result.id };

  } catch (error) {
    console.error('Airtable export error:', error);
    return { success: false, error: error.message };
  }
}

export async function exportToNotion(config, eventData) {
  try {
    const { apiKey, databaseId } = config;

    if (!apiKey || !databaseId) {
      throw new Error('Missing Notion configuration');
    }

    const url = 'https://api.notion.com/v1/pages';

    const properties = {
      'Name': {
        title: [{ text: { content: eventData.title || 'Untitled Event' } }]
      }
    };

    // Add optional properties
    if (eventData.startDateTime) {
      properties['Date'] = {
        date: {
          start: eventData.startDateTime,
          end: eventData.endDateTime || null
        }
      };
    }

    if (eventData.location) {
      properties['Location'] = {
        rich_text: [{ text: { content: eventData.location } }]
      };
    }

    if (eventData.cost) {
      properties['Cost'] = {
        rich_text: [{ text: { content: eventData.cost } }]
      };
    }

    if (eventData.category) {
      properties['Category'] = {
        select: { name: eventData.category }
      };
    }

    if (eventData.sourceUrl) {
      properties['Source'] = {
        url: eventData.sourceUrl
      };
    }

    const body = {
      parent: { database_id: databaseId },
      properties
    };

    // Add description as page content
    if (eventData.description) {
      body.children = [{
        object: 'block',
        type: 'paragraph',
        paragraph: {
          rich_text: [{
            type: 'text',
            text: { content: eventData.description }
          }]
        }
      }];
    }

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Notion-Version': '2022-06-28'
      },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to export to Notion');
    }

    const result = await response.json();
    return { success: true, id: result.id };

  } catch (error) {
    console.error('Notion export error:', error);
    return { success: false, error: error.message };
  }
}

export async function exportToGoogleSheets(config, eventData) {
  try {
    const { apiKey, spreadsheetId, sheetName } = config;

    if (!apiKey || !spreadsheetId) {
      throw new Error('Missing Google Sheets configuration');
    }

    const range = `${sheetName || 'Events'}!A:K`;
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}:append?valueInputOption=USER_ENTERED&key=${apiKey}`;

    const values = [[
      eventData.title,
      eventData.startDateTime,
      eventData.endDateTime,
      eventData.location,
      eventData.isOnline ? 'Yes' : 'No',
      eventData.onlineUrl,
      eventData.description,
      eventData.cost,
      eventData.organizer,
      eventData.category,
      eventData.sourceUrl
    ]];

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ values })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'Failed to export to Google Sheets');
    }

    const result = await response.json();
    return { success: true, range: result.updates.updatedRange };

  } catch (error) {
    console.error('Google Sheets export error:', error);
    return { success: false, error: error.message };
  }
}

// Helper function to validate export configuration
export function validateExportConfig(platform, config) {
  switch (platform) {
    case 'airtable':
      return config.apiKey && config.baseId && config.tableName;
    case 'notion':
      return config.apiKey && config.databaseId;
    case 'sheets':
      return config.apiKey && config.spreadsheetId;
    default:
      return false;
  }
}
