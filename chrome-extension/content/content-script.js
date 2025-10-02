// Content script that runs on all web pages to extract content

console.log('Social Curation content script loaded');

// Listen for messages from the popup/background
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'EXTRACT_PAGE_CONTENT') {
    try {
      const pageData = extractPageContent();
      sendResponse({ success: true, data: pageData });
    } catch (error) {
      console.error('Error extracting page content:', error);
      sendResponse({ success: false, error: error.message });
    }
    return true;
  }
});

function extractPageContent() {
  // Extract basic page information
  const pageData = {
    url: window.location.href,
    title: document.title,
    textContent: extractTextContent(),
    metadata: extractMetadata(),
    structuredData: extractStructuredData(),
    images: extractImages()
  };

  return pageData;
}

function extractTextContent() {
  // Get main content, avoiding scripts, styles, and navigation
  const contentSelectors = [
    'article',
    'main',
    '[role="main"]',
    '.content',
    '.main-content',
    '#content',
    '.event-details',
    '.event-info'
  ];

  let mainContent = null;

  // Try to find main content area
  for (const selector of contentSelectors) {
    const element = document.querySelector(selector);
    if (element) {
      mainContent = element;
      break;
    }
  }

  // Fallback to body if no main content found
  if (!mainContent) {
    mainContent = document.body;
  }

  // Extract text, cleaning up whitespace
  let text = mainContent.innerText || mainContent.textContent;
  text = text.replace(/\s+/g, ' ').trim();

  return text;
}

function extractMetadata() {
  const metadata = {};

  // Open Graph metadata
  document.querySelectorAll('meta[property^="og:"]').forEach(meta => {
    const property = meta.getAttribute('property').replace('og:', '');
    metadata[property] = meta.getAttribute('content');
  });

  // Twitter Card metadata
  document.querySelectorAll('meta[name^="twitter:"]').forEach(meta => {
    const name = meta.getAttribute('name').replace('twitter:', '');
    if (!metadata[name]) {
      metadata[name] = meta.getAttribute('content');
    }
  });

  // Standard meta tags
  const metaTags = ['description', 'keywords', 'author'];
  metaTags.forEach(tag => {
    const meta = document.querySelector(`meta[name="${tag}"]`);
    if (meta && !metadata[tag]) {
      metadata[tag] = meta.getAttribute('content');
    }
  });

  return metadata;
}

function extractStructuredData() {
  const structuredData = [];

  // JSON-LD structured data
  document.querySelectorAll('script[type="application/ld+json"]').forEach(script => {
    try {
      const data = JSON.parse(script.textContent);
      structuredData.push(data);
    } catch (error) {
      console.error('Error parsing JSON-LD:', error);
    }
  });

  // Microdata (basic extraction)
  document.querySelectorAll('[itemscope]').forEach(item => {
    const itemType = item.getAttribute('itemtype');
    if (itemType && itemType.includes('schema.org/Event')) {
      const eventData = { '@type': 'Event' };
      item.querySelectorAll('[itemprop]').forEach(prop => {
        const propName = prop.getAttribute('itemprop');
        eventData[propName] = prop.getAttribute('content') || prop.textContent;
      });
      structuredData.push(eventData);
    }
  });

  return structuredData;
}

function extractImages() {
  const images = [];

  // Get Open Graph image first (usually the main image)
  const ogImage = document.querySelector('meta[property="og:image"]');
  if (ogImage) {
    images.push(ogImage.getAttribute('content'));
  }

  // Get other prominent images
  const mainImages = document.querySelectorAll('article img, main img, .event-image img, .hero img');
  mainImages.forEach(img => {
    const src = img.src;
    if (src && !images.includes(src) && images.length < 5) {
      images.push(src);
    }
  });

  return images;
}

// Add visual indicator when content is extracted (optional)
function showExtractionIndicator() {
  const indicator = document.createElement('div');
  indicator.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: #4CAF50;
    color: white;
    padding: 12px 20px;
    border-radius: 4px;
    z-index: 999999;
    font-family: sans-serif;
    font-size: 14px;
    box-shadow: 0 2px 8px rgba(0,0,0,0.2);
  `;
  indicator.textContent = 'Extracting page content...';
  document.body.appendChild(indicator);

  setTimeout(() => {
    indicator.remove();
  }, 2000);
}
