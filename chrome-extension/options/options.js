// Options page script for managing settings

// Load settings on page load
document.addEventListener("DOMContentLoaded", loadSettings);

// Save button
document.getElementById("saveBtn").addEventListener("click", saveSettings);

// Toggle integration configs
document.getElementById("airtableEnabled").addEventListener("change", (e) => {
  toggleIntegrationConfig("airtable", e.target.checked);
});

document.getElementById("notionEnabled").addEventListener("change", (e) => {
  toggleIntegrationConfig("notion", e.target.checked);
});

document.getElementById("sheetsEnabled").addEventListener("change", (e) => {
  toggleIntegrationConfig("sheets", e.target.checked);
});

// AI Provider change
document.getElementById("aiProvider").addEventListener("change", (e) => {
  toggleGeminiApiKeySection(e.target.value === "gemini");
});

function toggleIntegrationConfig(platform, enabled) {
  const configEl = document.getElementById(`${platform}Config`);
  if (enabled) {
    configEl.classList.remove("hidden");
  } else {
    configEl.classList.add("hidden");
  }
}

function toggleGeminiApiKeySection(show) {
  const section = document.getElementById("geminiApiKeySection");
  if (show) {
    section.style.display = "block";
  } else {
    section.style.display = "none";
  }
}

async function loadSettings() {
  try {
    const settings = await chrome.storage.sync.get([
      "aiProvider",
      "geminiApiKey",
      "extractImages",
      "extractMetadata",
      "extractStructuredData",
      "airtableConfig",
      "notionConfig",
      "sheetsConfig",
    ]);

    // AI Settings - default to 'gemini' since Built-in AI is experimental
    const aiProvider = settings.aiProvider || "gemini";
    document.getElementById("aiProvider").value = aiProvider;
    document.getElementById("geminiApiKey").value = settings.geminiApiKey || "";
    toggleGeminiApiKeySection(aiProvider === "gemini");

    // Extraction Settings
    document.getElementById("extractImages").checked =
      settings.extractImages !== false;
    document.getElementById("extractMetadata").checked =
      settings.extractMetadata !== false;
    document.getElementById("extractStructuredData").checked =
      settings.extractStructuredData !== false;

    // Airtable
    const airtableConfig = settings.airtableConfig || {};
    document.getElementById("airtableEnabled").checked =
      airtableConfig.enabled || false;
    document.getElementById("airtableApiKey").value =
      airtableConfig.apiKey || "";
    document.getElementById("airtableBaseId").value =
      airtableConfig.baseId || "";
    document.getElementById("airtableTableName").value =
      airtableConfig.tableName || "";
    toggleIntegrationConfig("airtable", airtableConfig.enabled);

    // Notion
    const notionConfig = settings.notionConfig || {};
    document.getElementById("notionEnabled").checked =
      notionConfig.enabled || false;
    document.getElementById("notionApiKey").value = notionConfig.apiKey || "";
    document.getElementById("notionDatabaseId").value =
      notionConfig.databaseId || "";
    toggleIntegrationConfig("notion", notionConfig.enabled);

    // Google Sheets
    const sheetsConfig = settings.sheetsConfig || {};
    document.getElementById("sheetsEnabled").checked =
      sheetsConfig.enabled || false;
    document.getElementById("sheetsApiKey").value = sheetsConfig.apiKey || "";
    document.getElementById("sheetsSpreadsheetId").value =
      sheetsConfig.spreadsheetId || "";
    document.getElementById("sheetsSheetName").value =
      sheetsConfig.sheetName || "Events";
    toggleIntegrationConfig("sheets", sheetsConfig.enabled);
  } catch (error) {
    console.error("Error loading settings:", error);
    showSaveStatus("Error loading settings", false);
  }
}

async function saveSettings() {
  try {
    const settings = {
      aiProvider: document.getElementById("aiProvider").value,
      geminiApiKey: document.getElementById("geminiApiKey").value,
      extractImages: document.getElementById("extractImages").checked,
      extractMetadata: document.getElementById("extractMetadata").checked,
      extractStructuredData: document.getElementById("extractStructuredData")
        .checked,

      airtableConfig: {
        enabled: document.getElementById("airtableEnabled").checked,
        apiKey: document.getElementById("airtableApiKey").value,
        baseId: document.getElementById("airtableBaseId").value,
        tableName: document.getElementById("airtableTableName").value,
      },

      notionConfig: {
        enabled: document.getElementById("notionEnabled").checked,
        apiKey: document.getElementById("notionApiKey").value,
        databaseId: document.getElementById("notionDatabaseId").value,
      },

      sheetsConfig: {
        enabled: document.getElementById("sheetsEnabled").checked,
        apiKey: document.getElementById("sheetsApiKey").value,
        spreadsheetId: document.getElementById("sheetsSpreadsheetId").value,
        sheetName: document.getElementById("sheetsSheetName").value,
      },
    };

    await chrome.storage.sync.set(settings);
    showSaveStatus("Settings saved successfully!", true);
  } catch (error) {
    console.error("Error saving settings:", error);
    showSaveStatus("Error saving settings", false);
  }
}

function showSaveStatus(message, success) {
  const statusEl = document.getElementById("saveStatus");
  statusEl.textContent = message;
  statusEl.style.color = success ? "#4CAF50" : "#d32f2f";
  statusEl.classList.add("show");

  setTimeout(() => {
    statusEl.classList.remove("show");
  }, 3000);
}
