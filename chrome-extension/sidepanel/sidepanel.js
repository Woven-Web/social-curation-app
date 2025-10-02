// Side panel script for queue management

let currentTab = "pending";
let selectedEvents = new Set();
let currentEditingEvent = null;

// Event queue structure
let eventQueue = {
  pending: [],
  exported: [],
  failed: [],
};

// Initialize
document.addEventListener("DOMContentLoaded", async () => {
  await loadQueue();
  setupEventListeners();
  updateUI();
});

// Load queue from storage
async function loadQueue() {
  try {
    const result = await chrome.storage.local.get(["eventQueue"]);
    if (result.eventQueue) {
      eventQueue = result.eventQueue;
    }
  } catch (error) {
    console.error("Failed to load queue:", error);
  }
}

// Save queue to storage
async function saveQueue() {
  try {
    await chrome.storage.local.set({ eventQueue });
    updateBadge();
  } catch (error) {
    console.error("Failed to save queue:", error);
  }
}

// Setup event listeners
function setupEventListeners() {
  // Tab switching
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => switchTab(tab.dataset.tab));
  });

  // Header actions
  document
    .getElementById("extractCurrentBtn")
    .addEventListener("click", extractCurrentPage);
  document
    .getElementById("extractFirstBtn")
    .addEventListener("click", extractCurrentPage);
  document
    .getElementById("settingsBtn")
    .addEventListener("click", openSettings);

  // Quick actions
  document.getElementById("selectAllBtn").addEventListener("click", selectAll);
  document
    .getElementById("exportSelectedBtn")
    .addEventListener("click", exportSelected);
  document
    .getElementById("deleteSelectedBtn")
    .addEventListener("click", deleteSelected);

  // Modal
  document
    .getElementById("modalCloseBtn")
    .addEventListener("click", closeModal);
  document
    .getElementById("modalCancelBtn")
    .addEventListener("click", closeModal);
  document.getElementById("modalSaveBtn").addEventListener("click", saveEvent);
  document
    .getElementById("modalExportBtn")
    .addEventListener("click", exportCurrentEvent);

  // Online event checkbox
  document.getElementById("eventIsOnline").addEventListener("change", (e) => {
    document.getElementById("onlineUrlGroup").style.display = e.target.checked
      ? "block"
      : "none";
  });

  // Listen for extraction completion
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === "EXTRACTION_COMPLETE") {
      handleExtractionComplete(message.data);
    }
  });
}

// Switch tabs
function switchTab(tabName) {
  currentTab = tabName;
  selectedEvents.clear();

  // Update tab buttons
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.tab === tabName);
  });

  // Update tab panes
  document.querySelectorAll(".tab-pane").forEach((pane) => {
    pane.classList.remove("active");
  });
  document.getElementById(`${tabName}Tab`).classList.add("active");

  updateUI();
}

// Update UI
function updateUI() {
  // Update counts
  document.getElementById("pendingCount").textContent =
    eventQueue.pending.length;
  document.getElementById("exportedCount").textContent =
    eventQueue.exported.length;
  document.getElementById("failedCount").textContent = eventQueue.failed.length;

  // Render current tab
  renderEventList();
}

// Render event list for current tab
function renderEventList() {
  const events = eventQueue[currentTab];
  const listEl = document.getElementById(`${currentTab}List`);
  const emptyEl = document.getElementById(`${currentTab}Empty`);

  if (events.length === 0) {
    listEl.innerHTML = "";
    emptyEl.classList.add("show");
    return;
  }

  emptyEl.classList.remove("show");

  listEl.innerHTML = events
    .map((event, index) => {
      const isSelected = selectedEvents.has(event.id);
      return `
      <div class="event-card ${isSelected ? "selected" : ""}" data-id="${event.id}">
        <input type="checkbox" class="event-card-checkbox" ${isSelected ? "checked" : ""}>

        <div class="event-card-title">${escapeHtml(event.data.title || "Untitled Event")}</div>

        <div class="event-card-meta">
          ${
            event.data.startDateTime
              ? `
            <div class="event-card-meta-item">
              <span class="icon">📅</span>
              <span>${formatDateTime(event.data.startDateTime)}</span>
            </div>
          `
              : ""
          }

          ${
            event.data.location
              ? `
            <div class="event-card-meta-item">
              <span class="icon">📍</span>
              <span>${escapeHtml(event.data.location)}</span>
            </div>
          `
              : ""
          }

          ${
            event.data.cost
              ? `
            <div class="event-card-meta-item">
              <span class="icon">💰</span>
              <span>${escapeHtml(event.data.cost)}</span>
            </div>
          `
              : ""
          }

          ${
            event.extractedAt
              ? `
            <div class="event-card-meta-item">
              <span class="icon">⏰</span>
              <span>${formatRelativeTime(event.extractedAt)}</span>
            </div>
          `
              : ""
          }

          ${
            event.error && currentTab === "failed"
              ? `
            <div class="event-card-meta-item" style="color: #d32f2f;">
              <span class="icon">⚠️</span>
              <span>${escapeHtml(event.error)}</span>
            </div>
          `
              : ""
          }
        </div>

        <div class="event-card-actions">
          <button class="event-card-btn view-btn" data-id="${event.id}">View/Edit</button>
          ${
            currentTab === "pending"
              ? `
            <button class="event-card-btn primary export-btn" data-id="${event.id}">Export</button>
          `
              : ""
          }
          ${
            currentTab === "failed"
              ? `
            <button class="event-card-btn retry-btn" data-id="${event.id}">Retry</button>
          `
              : ""
          }
          <button class="event-card-btn delete-btn" data-id="${event.id}">Delete</button>
        </div>
      </div>
    `;
    })
    .join("");

  // Attach event listeners
  listEl.querySelectorAll(".event-card-checkbox").forEach((checkbox) => {
    checkbox.addEventListener("change", (e) => {
      e.stopPropagation();
      const card = e.target.closest(".event-card");
      const id = card.dataset.id;

      if (e.target.checked) {
        selectedEvents.add(id);
        card.classList.add("selected");
      } else {
        selectedEvents.delete(id);
        card.classList.remove("selected");
      }
    });
  });

  listEl.querySelectorAll(".view-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      viewEvent(btn.dataset.id);
    });
  });

  listEl.querySelectorAll(".export-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      exportEvent(btn.dataset.id);
    });
  });

  listEl.querySelectorAll(".delete-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      deleteEvent(btn.dataset.id);
    });
  });

  listEl.querySelectorAll(".retry-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      retryEvent(btn.dataset.id);
    });
  });
}

// Track which tabs are currently being extracted
let extractingTabs = new Set();

// Extract from current page
async function extractCurrentPage() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (extractingTabs.has(tab.id)) {
    console.log("Extraction already in progress for this tab, ignoring click");
    return;
  }

  try {
    extractingTabs.add(tab.id);

    // Disable buttons and show feedback
    const extractBtns = [
      document.getElementById("extractCurrentBtn"),
      document.getElementById("extractFirstBtn"),
    ];

    extractBtns.forEach((btn) => {
      if (btn) {
        btn.disabled = true;
        btn.style.opacity = "0.5";
        btn.style.cursor = "not-allowed";
        const originalText = btn.textContent;
        btn.textContent = "⏳";
        btn.dataset.originalText = originalText;
      }
    });

    // Start extraction
    chrome.runtime.sendMessage({
      type: "START_BACKGROUND_EXTRACTION",
      tabId: tab.id,
    });

    // Button will be re-enabled when handleExtractionComplete is called
  } catch (error) {
    extractingTabs.delete(tab.id);
    console.error("Extraction error:", error);
    alert("Failed to extract event: " + error.message);
  }
}

// Handle extraction completion
async function handleExtractionComplete(extractionData) {
  const event = {
    id: Date.now().toString(),
    extractedAt: new Date().toISOString(),
    data: extractionData,
    status: "pending",
  };

  if (extractionData.error) {
    event.status = "failed";
    event.error = extractionData.error;
    eventQueue.failed.unshift(event);
  } else {
    eventQueue.pending.unshift(event);
  }

  await saveQueue();
  updateUI();

  // Remove tab from extracting set and re-enable buttons
  // Get current active tab to remove it from the set
  const [currentTab] = await chrome.tabs.query({
    active: true,
    currentWindow: true,
  });
  if (currentTab) {
    extractingTabs.delete(currentTab.id);
  }

  const extractBtns = [
    document.getElementById("extractCurrentBtn"),
    document.getElementById("extractFirstBtn"),
  ];

  extractBtns.forEach((btn) => {
    if (btn) {
      btn.disabled = false;
      btn.style.opacity = "1";
      btn.style.cursor = "pointer";
      if (btn.dataset.originalText) {
        btn.textContent = btn.dataset.originalText;
      }
    }
  });

  // Switch to appropriate tab
  if (event.status === "failed") {
    switchTab("failed");
  } else {
    switchTab("pending");
  }
}

// View/edit event
function viewEvent(eventId) {
  const event = findEvent(eventId);
  if (!event) return;

  currentEditingEvent = event;

  // Populate form
  document.getElementById("eventTitle").value = event.data.title || "";
  document.getElementById("eventStartDate").value = formatDateTimeLocal(
    event.data.startDateTime,
  );
  document.getElementById("eventEndDate").value = formatDateTimeLocal(
    event.data.endDateTime,
  );
  document.getElementById("eventLocation").value = event.data.location || "";
  document.getElementById("eventIsOnline").checked =
    event.data.isOnline || false;
  document.getElementById("eventOnlineUrl").value = event.data.onlineUrl || "";
  document.getElementById("eventCost").value = event.data.cost || "";
  document.getElementById("eventOrganizer").value = event.data.organizer || "";
  document.getElementById("eventCategory").value = event.data.category || "";
  document.getElementById("eventDescription").value =
    event.data.description || "";
  document.getElementById("eventSourceUrl").value = event.data.sourceUrl || "";

  document.getElementById("onlineUrlGroup").style.display = event.data.isOnline
    ? "block"
    : "none";

  // Show modal
  document.getElementById("eventModal").classList.remove("hidden");
}

// Save event changes
function saveEvent() {
  if (!currentEditingEvent) return;

  // Get form data
  currentEditingEvent.data = {
    ...currentEditingEvent.data,
    title: document.getElementById("eventTitle").value,
    startDateTime: document.getElementById("eventStartDate").value
      ? new Date(document.getElementById("eventStartDate").value).toISOString()
      : null,
    endDateTime: document.getElementById("eventEndDate").value
      ? new Date(document.getElementById("eventEndDate").value).toISOString()
      : null,
    location: document.getElementById("eventLocation").value,
    isOnline: document.getElementById("eventIsOnline").checked,
    onlineUrl: document.getElementById("eventOnlineUrl").value,
    cost: document.getElementById("eventCost").value,
    organizer: document.getElementById("eventOrganizer").value,
    category: document.getElementById("eventCategory").value,
    description: document.getElementById("eventDescription").value,
  };

  saveQueue();
  updateUI();
  closeModal();
}

// Export event
async function exportEvent(eventId) {
  const event = findEvent(eventId);
  if (!event) return;

  // Show export options modal
  // For now, just show the edit modal with export button
  viewEvent(eventId);
}

// Export current event from modal
async function exportCurrentEvent() {
  if (!currentEditingEvent) return;

  // Get export destination from settings
  const settings = await chrome.storage.sync.get(["lastExportDestination"]);
  const destination = settings.lastExportDestination || "airtable";

  // TODO: Show export destination picker
  alert(`Export to ${destination} not yet implemented in this version`);

  closeModal();
}

// Delete event
async function deleteEvent(eventId) {
  if (!confirm("Delete this event?")) return;

  for (const status of ["pending", "exported", "failed"]) {
    eventQueue[status] = eventQueue[status].filter((e) => e.id !== eventId);
  }

  await saveQueue();
  updateUI();
}

// Retry failed extraction
async function retryEvent(eventId) {
  const event = findEvent(eventId);
  if (!event) return;

  // Move from failed to pending
  eventQueue.failed = eventQueue.failed.filter((e) => e.id !== eventId);
  event.status = "pending";
  delete event.error;
  eventQueue.pending.unshift(event);

  await saveQueue();
  updateUI();
}

// Select all events in current tab
function selectAll() {
  const events = eventQueue[currentTab];
  selectedEvents.clear();
  events.forEach((event) => selectedEvents.add(event.id));
  renderEventList();
}

// Export selected events
async function exportSelected() {
  if (selectedEvents.size === 0) {
    alert("No events selected");
    return;
  }

  alert(`Batch export of ${selectedEvents.size} events not yet implemented`);
}

// Delete selected events
async function deleteSelected() {
  if (selectedEvents.size === 0) {
    alert("No events selected");
    return;
  }

  if (!confirm(`Delete ${selectedEvents.size} selected events?`)) return;

  eventQueue[currentTab] = eventQueue[currentTab].filter(
    (e) => !selectedEvents.has(e.id),
  );
  selectedEvents.clear();

  await saveQueue();
  updateUI();
}

// Helper functions
function findEvent(eventId) {
  for (const status of ["pending", "exported", "failed"]) {
    const event = eventQueue[status].find((e) => e.id === eventId);
    if (event) return event;
  }
  return null;
}

function closeModal() {
  document.getElementById("eventModal").classList.add("hidden");
  currentEditingEvent = null;
}

function openSettings() {
  chrome.runtime.openOptionsPage();
}

function updateBadge() {
  const count = eventQueue.pending.length;
  chrome.runtime.sendMessage({
    type: "UPDATE_BADGE",
    count: count,
  });
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function formatDateTime(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDateTimeLocal(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  const offset = date.getTimezoneOffset();
  const localDate = new Date(date.getTime() - offset * 60 * 1000);
  return localDate.toISOString().slice(0, 16);
}

function formatRelativeTime(isoString) {
  const date = new Date(isoString);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}
