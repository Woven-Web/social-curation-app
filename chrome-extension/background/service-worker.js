// Background service worker for coordinating extraction

// Store extraction history
let extractionHistory = [];
const MAX_HISTORY = 50;

// Listen for extension icon clicks - open side panel
chrome.action.onClicked.addListener(async (tab) => {
  console.log("Extension icon clicked for tab:", tab.id);
  await chrome.sidePanel.open({ windowId: tab.windowId });
});

// Listen for messages from content script and popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log("Message received:", message);

  if (message.type === "EXTRACT_PAGE_DATA") {
    handleExtractPageData(message, sender, sendResponse);
    return true; // Keep channel open for async response
  }

  if (message.type === "ANALYZE_WITH_AI") {
    handleAnalyzeWithAI(message, sender, sendResponse);
    return true;
  }

  if (message.type === "START_BACKGROUND_EXTRACTION") {
    handleBackgroundExtraction(message, sender, sendResponse);
    return true;
  }

  if (message.type === "GET_EXTRACTION_HISTORY") {
    sendResponse({ success: true, history: extractionHistory });
    return true;
  }

  if (message.type === "CLEAR_EXTRACTION_HISTORY") {
    extractionHistory = [];
    updateBadge();
    sendResponse({ success: true });
    return true;
  }

  if (message.type === "UPDATE_BADGE") {
    updateBadgeCount(message.count);
    sendResponse({ success: true });
    return true;
  }
});

// Keyboard shortcuts
chrome.commands.onCommand.addListener(async (command) => {
  console.log("Command received:", command);

  if (command === "extract-event") {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    await handleBackgroundExtraction({ tabId: tab.id }, null, () => {});
  }

  if (command === "open-queue") {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    await chrome.sidePanel.open({ windowId: tab.windowId });
  }
});

// Context menu
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "extract-event",
    title: "Extract Event from this Page",
    contexts: ["page"],
  });

  console.log("Social Curation Extension installed");
  updateBadge();
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === "extract-event") {
    await handleBackgroundExtraction({ tabId: tab.id }, null, () => {});
  }
});

async function handleExtractPageData(message, sender, sendResponse) {
  try {
    // Forward to content script in the active tab
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });

    const response = await chrome.tabs.sendMessage(tab.id, {
      type: "EXTRACT_PAGE_CONTENT",
    });

    sendResponse({ success: true, data: response });
  } catch (error) {
    console.error("Error extracting page data:", error);
    sendResponse({ success: false, error: error.message });
  }
}

async function handleAnalyzeWithAI(message, sender, sendResponse) {
  try {
    const { pageData, extractionType = "event" } = message;

    // Get AI provider preference from settings
    const settings = await chrome.storage.sync.get([
      "aiProvider",
      "geminiApiKey",
    ]);
    const aiProvider = settings.aiProvider || "gemini"; // Default to Gemini

    console.log("AI Provider from settings:", aiProvider);
    console.log("Has Gemini API Key:", !!settings.geminiApiKey);
    console.log("Full settings:", settings);

    let result;
    if (aiProvider === "builtin") {
      result = await analyzeWithBuiltInAI(pageData, extractionType);
    } else if (aiProvider === "gemini") {
      result = await analyzeWithGeminiAPI(pageData, extractionType);
    } else {
      throw new Error("Invalid AI provider selected. Please check settings.");
    }

    sendResponse({ success: true, data: result });
  } catch (error) {
    console.error("Error analyzing with AI:", error);
    sendResponse({ success: false, error: error.message });
  }
}

async function analyzeWithBuiltInAI(pageData, extractionType) {
  try {
    // Detailed debugging for built-in AI
    console.log("Checking for Chrome Built-in AI...");
    console.log("self.ai exists:", !!self.ai);

    if (self.ai) {
      console.log("self.ai.languageModel exists:", !!self.ai.languageModel);
      console.log("Available AI capabilities:", Object.keys(self.ai));
    }

    if (!self.ai || !self.ai.languageModel) {
      throw new Error(
        "Chrome Built-in AI not available.\n\n" +
          "Setup required:\n" +
          "1. Use Chrome Canary (google.com/chrome/canary)\n" +
          "2. Enable chrome://flags/#optimization-guide-on-device-model → Enabled BypassPerfRequirement\n" +
          "3. Enable chrome://flags/#prompt-api-for-gemini-nano → Enabled\n" +
          "4. Restart Chrome, then check chrome://components for 'Optimization Guide On Device Model'\n\n" +
          "Or switch to 'Google Gemini API' in extension settings.",
      );
    }

    console.log("Creating AI session...");
    const session = await self.ai.languageModel.create({
      systemPrompt: getSystemPrompt(extractionType),
    });

    console.log("AI session created successfully");
    const prompt = buildExtractionPrompt(pageData, extractionType);
    console.log(
      "Prompt length:",
      prompt.length,
      "characters (~" + Math.ceil(prompt.length / 4) + " tokens)",
    );

    const result = await session.prompt(prompt);
    console.log("Built-in AI response received, length:", result.length);

    // Parse the JSON response
    return JSON.parse(result);
  } catch (error) {
    console.error("Built-in AI error:", error);
    throw new Error(`Built-in AI failed: ${error.message}`);
  }
}

async function analyzeWithGeminiAPI(pageData, extractionType) {
  // Get API key from storage
  const { geminiApiKey } = await chrome.storage.sync.get("geminiApiKey");

  if (!geminiApiKey) {
    throw new Error(
      "No Gemini API key configured. Please add one in settings.",
    );
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiApiKey}`;

  const promptText =
    getSystemPrompt(extractionType) +
    "\n\n" +
    buildExtractionPrompt(pageData, extractionType);

  const requestBody = {
    contents: [
      {
        parts: [
          {
            text: promptText,
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.1,
      topK: 1,
      topP: 1,
      maxOutputTokens: 2048,
    },
  };

  console.log("Calling Gemini API...");
  console.log(
    "Prompt length:",
    promptText.length,
    "characters (~" + Math.ceil(promptText.length / 4) + " tokens)",
  );

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("Gemini API error response:", errorText);
    throw new Error(`Gemini API error (${response.status}): ${errorText}`);
  }

  const data = await response.json();
  console.log("Gemini API response:", data);

  if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
    throw new Error("Invalid response from Gemini API");
  }

  const text = data.candidates[0].content.parts[0].text;

  // Extract JSON from markdown code blocks if present
  const jsonMatch =
    text.match(/```json\n?([\s\S]*?)\n?```/) || text.match(/\{[\s\S]*\}/);
  const jsonText = jsonMatch ? jsonMatch[1] || jsonMatch[0] : text;

  return JSON.parse(jsonText);
}

function getSystemPrompt(extractionType) {
  if (extractionType === "event") {
    return `You are an expert at extracting structured event information from web pages.
Analyze the provided page content and extract event details in JSON format.
Return ONLY valid JSON, no additional text or explanation.`;
  }

  return `You are an expert at extracting structured information from web pages.
Return ONLY valid JSON, no additional text or explanation.`;
}

function buildExtractionPrompt(pageData, extractionType) {
  if (extractionType === "event") {
    // Check if structured data exists and prioritize it
    let structuredDataSection = "";
    let textContentLimit = 3000; // Reduced from 6000

    if (pageData.structuredData && pageData.structuredData.length > 0) {
      // Prioritize structured data, reduce text content even more
      structuredDataSection = `\nStructured Data (JSON-LD/Schema.org - USE THIS FIRST):\n${JSON.stringify(pageData.structuredData, null, 2)}\n`;
      textContentLimit = 1500; // Even less text when we have structured data
    }

    // Clean and compress text content
    const cleanText = pageData.textContent
      .replace(/\s+/g, " ") // Collapse whitespace
      .replace(/\n+/g, " ") // Remove newlines
      .substring(0, textContentLimit)
      .trim();

    return `Extract event information from this page and return a JSON object with these fields:
{
  "title": "event title",
  "startDateTime": "ISO 8601 datetime or null",
  "endDateTime": "ISO 8601 datetime or null",
  "location": "physical location or null",
  "isOnline": boolean,
  "onlineUrl": "URL for online event or null",
  "description": "event description",
  "cost": "cost/price information or 'Free'",
  "organizer": "organizer name or null",
  "category": "event category/type or null",
  "imageUrl": "main event image URL or null",
  "sourceUrl": "${pageData.url}"
}

IMPORTANT: If structured data is provided, use it first. Otherwise extract from page content.
${structuredDataSection}
Page Title: ${pageData.title}
URL: ${pageData.url}
${pageData.metadata ? "Metadata: " + JSON.stringify(pageData.metadata) + "\n" : ""}
Text: ${cleanText}`;
  }

  return `Extract information from this page:\n${JSON.stringify(pageData, null, 2)}`;
}

// Handle background extraction
async function handleBackgroundExtraction(message, sender, sendResponse) {
  const { tabId } = message;

  try {
    // Set badge to show extraction in progress
    chrome.action.setBadgeText({ text: "..." });
    chrome.action.setBadgeBackgroundColor({ color: "#667eea" });

    sendResponse({ success: true, message: "Extraction started" });

    // First check if we can reach the content script
    let pageDataResponse;
    try {
      pageDataResponse = await chrome.tabs.sendMessage(tabId, {
        type: "EXTRACT_PAGE_CONTENT",
      });
    } catch (error) {
      // Content script not loaded - try to inject it
      console.log("Content script not responding, injecting...");
      await chrome.scripting.executeScript({
        target: { tabId: tabId },
        files: ["content/content-script.js"],
      });

      // Wait a bit for script to initialize
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Try again
      pageDataResponse = await chrome.tabs.sendMessage(tabId, {
        type: "EXTRACT_PAGE_CONTENT",
      });
    }

    if (!pageDataResponse.success) {
      throw new Error(pageDataResponse.error);
    }

    // Use the proper AI handler that checks settings
    const aiResult = await new Promise((resolve, reject) => {
      handleAnalyzeWithAI(
        { pageData: pageDataResponse.data, extractionType: "event" },
        null,
        (response) => {
          if (response.success) {
            resolve(response.data);
          } else {
            reject(new Error(response.error));
          }
        },
      );
    });

    const result = aiResult;

    // Add to history
    const historyItem = {
      id: Date.now(),
      timestamp: new Date().toISOString(),
      data: result,
      tabId: tabId,
    };

    extractionHistory.unshift(historyItem);
    if (extractionHistory.length > MAX_HISTORY) {
      extractionHistory = extractionHistory.slice(0, MAX_HISTORY);
    }

    // Update badge to show count
    updateBadge();

    console.log("Background extraction completed:", result);

    // Notify side panel
    chrome.runtime
      .sendMessage({
        type: "EXTRACTION_COMPLETE",
        data: result,
      })
      .catch(() => {
        // Side panel might not be open, that's ok
      });
  } catch (error) {
    console.error("Background extraction failed:", error);
    chrome.action.setBadgeText({ text: "!" });
    chrome.action.setBadgeBackgroundColor({ color: "#d32f2f" });

    // Notify side panel of failure
    chrome.runtime
      .sendMessage({
        type: "EXTRACTION_COMPLETE",
        data: { error: error.message },
      })
      .catch(() => {
        // Side panel might not be open, that's ok
      });
  }
}

function updateBadge() {
  const count = extractionHistory.length;
  updateBadgeCount(count);
}

function updateBadgeCount(count) {
  if (count === 0) {
    chrome.action.setBadgeText({ text: "" });
  } else if (count > 9) {
    chrome.action.setBadgeText({ text: "9+" });
  } else {
    chrome.action.setBadgeText({ text: count.toString() });
  }
  chrome.action.setBadgeBackgroundColor({ color: "#4CAF50" });
}
