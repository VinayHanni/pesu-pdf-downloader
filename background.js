chrome.runtime.onInstalled.addListener(() => {
  console.log("PESU Slide Downloader extension installed.");
});

// Add this: open floating popup on icon click, with debug logs and fallback injection
chrome.action.onClicked.addListener((tab) => {
  console.log("[PESU EXT] Extension icon clicked");
  if (tab && tab.id) {
    chrome.tabs.sendMessage(tab.id, { type: "launch-slide-panel" }, (response) => {
      if (chrome.runtime.lastError) {
        // Try to inject the content script and resend the message
        console.warn("[PESU EXT] Content script not found, injecting...");
        chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ["content.js"]
        }, () => {
          setTimeout(() => {
            chrome.tabs.sendMessage(tab.id, { type: "launch-slide-panel" });
          }, 300);
        });
      } else {
        console.log("[PESU EXT] launch-slide-panel message sent, response:", response);
      }
    });
  } else {
    console.error("[PESU EXT] No active tab found");
  }
});

// Track downloaded files for logging (optional, not for merging)
let downloadedFiles = [];

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "download" && message.url && message.filename) {
    chrome.downloads.download({
      url: message.url,
      filename: message.filename,
      saveAs: false
    }, (downloadId) => {
      if (chrome.runtime.lastError) {
        console.error("Download failed:", chrome.runtime.lastError.message);
      } else {
        console.log("Download started:", downloadId);
        // Track downloaded file for logging
        downloadedFiles.push({
          id: downloadId,
          filename: message.filename,
          url: message.url
        });
      }
    });
  }
});
