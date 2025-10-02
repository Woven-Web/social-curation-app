// Popup script for handling UI interactions and event extraction

let extractedEventData = null;

// UI State Management
const states = {
  initial: document.getElementById('initialState'),
  loading: document.getElementById('loadingState'),
  error: document.getElementById('errorState'),
  results: document.getElementById('resultsState')
};

function showState(stateName) {
  Object.values(states).forEach(state => state.classList.add('hidden'));
  states[stateName].classList.remove('hidden');
}

// Event Listeners
document.getElementById('extractBtn').addEventListener('click', extractEvent);
document.getElementById('retryBtn').addEventListener('click', extractEvent);
document.getElementById('extractAnother').addEventListener('click', () => showState('initial'));
document.getElementById('settingsBtn').addEventListener('click', openSettings);

// Export buttons
document.getElementById('exportAirtable').addEventListener('click', () => exportTo('airtable'));
document.getElementById('exportNotion').addEventListener('click', () => exportTo('notion'));
document.getElementById('exportSheets').addEventListener('click', () => exportTo('sheets'));
document.getElementById('copyJson').addEventListener('click', copyToClipboard);

// Main extraction function
async function extractEvent() {
  showState('loading');

  try {
    // Step 1: Extract page content
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    const response = await chrome.tabs.sendMessage(tab.id, {
      type: 'EXTRACT_PAGE_CONTENT'
    });

    if (!response.success) {
      throw new Error(response.error || 'Failed to extract page content');
    }

    const pageData = response.data;

    // Step 2: Analyze with AI
    const aiResponse = await chrome.runtime.sendMessage({
      type: 'ANALYZE_WITH_AI',
      pageData: pageData,
      extractionType: 'event'
    });

    if (!aiResponse.success) {
      throw new Error(aiResponse.error || 'Failed to analyze with AI');
    }

    extractedEventData = aiResponse.data;
    displayEventData(extractedEventData);
    showState('results');

  } catch (error) {
    console.error('Extraction error:', error);
    showError(error.message);
  }
}

function displayEventData(event) {
  // Title
  document.getElementById('eventTitle').textContent = event.title || 'Untitled Event';

  // Image
  const imageEl = document.getElementById('eventImage');
  if (event.imageUrl) {
    imageEl.style.backgroundImage = `url(${event.imageUrl})`;
    imageEl.classList.remove('hidden');
  } else {
    imageEl.classList.add('hidden');
  }

  // Date & Time
  const dateTimeText = formatDateTime(event.startDateTime, event.endDateTime);
  document.getElementById('eventDateTime').textContent = dateTimeText;

  // Location
  const locationRow = document.getElementById('locationRow');
  if (event.location) {
    document.getElementById('eventLocation').textContent = event.location;
    locationRow.classList.remove('hidden');
  } else {
    locationRow.classList.add('hidden');
  }

  // Online
  const onlineRow = document.getElementById('onlineRow');
  if (event.isOnline && event.onlineUrl) {
    const link = document.createElement('a');
    link.href = event.onlineUrl;
    link.textContent = event.onlineUrl;
    link.target = '_blank';
    document.getElementById('eventOnlineUrl').innerHTML = '';
    document.getElementById('eventOnlineUrl').appendChild(link);
    onlineRow.classList.remove('hidden');
  } else if (event.isOnline) {
    document.getElementById('eventOnlineUrl').textContent = 'Yes';
    onlineRow.classList.remove('hidden');
  } else {
    onlineRow.classList.add('hidden');
  }

  // Cost
  document.getElementById('eventCost').textContent = event.cost || 'Not specified';

  // Organizer
  const organizerRow = document.getElementById('organizerRow');
  if (event.organizer) {
    document.getElementById('eventOrganizer').textContent = event.organizer;
    organizerRow.classList.remove('hidden');
  } else {
    organizerRow.classList.add('hidden');
  }

  // Category
  const categoryRow = document.getElementById('categoryRow');
  if (event.category) {
    document.getElementById('eventCategory').textContent = event.category;
    categoryRow.classList.remove('hidden');
  } else {
    categoryRow.classList.add('hidden');
  }

  // Description
  document.getElementById('eventDescription').textContent = event.description || 'No description available';
}

function formatDateTime(startDateTime, endDateTime) {
  if (!startDateTime) return 'Date not specified';

  try {
    const start = new Date(startDateTime);
    const options = {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    };

    let dateText = start.toLocaleDateString('en-US', options);

    if (endDateTime) {
      const end = new Date(endDateTime);
      const endTimeOptions = { hour: '2-digit', minute: '2-digit' };

      // If same day, just show end time
      if (start.toDateString() === end.toDateString()) {
        dateText += ' - ' + end.toLocaleTimeString('en-US', endTimeOptions);
      } else {
        dateText += ' - ' + end.toLocaleDateString('en-US', options);
      }
    }

    return dateText;
  } catch (error) {
    return startDateTime;
  }
}

function showError(message) {
  document.getElementById('errorMessage').textContent = message;
  showState('error');
}

function openSettings() {
  chrome.runtime.openOptionsPage();
}

async function exportTo(platform) {
  if (!extractedEventData) return;

  try {
    // Get settings for the platform
    const settings = await chrome.storage.sync.get([`${platform}Config`]);
    const config = settings[`${platform}Config`];

    if (!config || !config.enabled) {
      alert(`Please configure ${platform} integration in settings first.`);
      openSettings();
      return;
    }

    // Show loading indicator
    const button = event.target;
    const originalText = button.textContent;
    button.textContent = 'Exporting...';
    button.disabled = true;

    // Perform export
    const result = await performExport(platform, config, extractedEventData);

    if (result.success) {
      button.textContent = '✓ Exported';
      setTimeout(() => {
        button.textContent = originalText;
        button.disabled = false;
      }, 2000);
    } else {
      throw new Error(result.error);
    }

  } catch (error) {
    console.error(`Export to ${platform} failed:`, error);
    alert(`Failed to export to ${platform}: ${error.message}`);
    event.target.disabled = false;
    event.target.textContent = platform;
  }
}

async function performExport(platform, config, data) {
  // Import the export functions
  const module = await import('../lib/exporters.js');

  switch (platform) {
    case 'airtable':
      return await module.exportToAirtable(config, data);
    case 'notion':
      return await module.exportToNotion(config, data);
    case 'sheets':
      return await module.exportToGoogleSheets(config, data);
    default:
      throw new Error(`Unknown platform: ${platform}`);
  }
}

async function copyToClipboard() {
  if (!extractedEventData) return;

  try {
    const jsonString = JSON.stringify(extractedEventData, null, 2);
    await navigator.clipboard.writeText(jsonString);

    const button = document.getElementById('copyJson');
    const originalText = button.textContent;
    button.textContent = '✓ Copied';

    setTimeout(() => {
      button.textContent = originalText;
    }, 2000);
  } catch (error) {
    console.error('Failed to copy to clipboard:', error);
    alert('Failed to copy to clipboard');
  }
}

// Initialize on load
document.addEventListener('DOMContentLoaded', () => {
  showState('initial');
});
