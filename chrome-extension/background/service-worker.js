// Background service worker for coordinating extraction

// Listen for extension icon clicks
chrome.action.onClicked.addListener(async (tab) => {
  console.log("Extension icon clicked for tab:", tab.id);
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

    // Try Chrome's built-in AI first
    const result = await analyzeWithBuiltInAI(pageData, extractionType);

    sendResponse({ success: true, data: result });
  } catch (error) {
    console.error("Error analyzing with AI:", error);
    sendResponse({ success: false, error: error.message });
  }
}

async function analyzeWithBuiltInAI(pageData, extractionType) {
  try {
    // Check if Chrome's built-in AI is available (use self instead of window in service worker)
    if (!self.ai || !self.ai.languageModel) {
      throw new Error("Built-in AI not available");
    }

    const session = await self.ai.languageModel.create({
      systemPrompt: getSystemPrompt(extractionType),
    });

    const prompt = buildExtractionPrompt(pageData, extractionType);
    const result = await session.prompt(prompt);

    // Parse the JSON response
    return JSON.parse(result);
  } catch (error) {
    console.log(
      "Built-in AI failed, falling back to Gemini API:",
      error.message,
    );
    return await analyzeWithGeminiAPI(pageData, extractionType);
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

  const requestBody = {
    contents: [
      {
        parts: [
          {
            text:
              getSystemPrompt(extractionType) +
              "\n\n" +
              buildExtractionPrompt(pageData, extractionType),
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

Page content:
Title: ${pageData.title}
URL: ${pageData.url}
Text content: ${pageData.textContent.substring(0, 8000)}
${pageData.metadata ? "Metadata: " + JSON.stringify(pageData.metadata) : ""}`;
  }

  return `Extract information from this page:\n${JSON.stringify(pageData, null, 2)}`;
}

// Initialize on install
chrome.runtime.onInstalled.addListener(() => {
  console.log("Social Curation Extension installed");
});
