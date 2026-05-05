// Floating popup UI for batch download
function createPopup() {
  if (document.getElementById("pesu-slide-popup")) return;
  const popup = document.createElement("div");
  popup.id = "pesu-slide-popup";
  popup.style.position = "fixed";
  popup.style.top = "60px";
  popup.style.right = "20px";
  popup.style.width = "350px";
  popup.style.maxHeight = "80vh";
  popup.style.overflowY = "auto";
  popup.style.zIndex = "10000";
  popup.style.background = "#fff";
  popup.style.border = "none";
  popup.style.borderRadius = "16px";
  popup.style.boxShadow = "0 4px 32px rgba(44,62,80,0.18)";
  popup.style.padding = "0";
  popup.style.fontSize = "15px";
  popup.style.fontFamily = "'Segoe UI', Arial, sans-serif";
  popup.style.marginBottom = "12px";

  popup.innerHTML = `
    <style>
      #pesu-slide-dev-tag a {
        color: #2C3D80;
        text-decoration: none;
        font-weight: 600;
        transition: color 0.2s;
      }
      #pesu-slide-dev-tag a:hover {
        color: rgb(244, 124, 32);
      }
    </style>
    <div style="position: sticky; top: 0; background: #2C3D80; border-radius: 16px 16px 0 0; box-shadow: 0 2px 8px rgba(0,0,0,0.06); padding: 18px 18px 12px 18px; z-index: 10001;">
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <div style="display: flex; align-items: center; gap: 12px;">
          <span style="font-size: 1.25em; font-weight: 600; color: #fff; letter-spacing: 0.5px;">PESU Slides</span>
        </div>
        <div style="display: flex; gap: 4px;">
          <button id="popup-refresh-btn" title="Refresh" style="background:none;border:none;font-size:18px;cursor:pointer;color:#fff;opacity:0.85;padding:4px 8px;border-radius:6px;transition:background 0.2s;"><span>🔄</span></button>
          <button id="popup-close-btn" title="Close" style="background:none;border:none;font-size:20px;cursor:pointer;color:#fff;opacity:0.85;padding:4px 8px;border-radius:6px;transition:background 0.2s;"><span>✖</span></button>
        </div>
      </div>
    </div>
    <div style="padding: 24px 18px 18px 18px; text-align: center;">
      <button id="popup-download-merge-all-btn" style="width: 100%; padding: 14px 0; background: #2C3D80; color: white; border: none; border-radius: 8px; cursor: pointer; font-size: 1.08em; font-weight: 600; box-shadow: 0 2px 8px rgba(44,61,128,0.08); transition: background 0.2s; margin-bottom: 12px;">⬇️ Download All Slides</button>
      <div id="popup-content" style="color:#1A2A5F; font-size: 0.98em; margin-top: 8px;">Ready for batch download.<br>Use the button above to download all topics in this unit.</div>
      <div id="pesu-slide-dev-tag" style="text-align:center;font-size:12px;color:#888;margin-top:10px;font-family:'Segoe UI', Arial, sans-serif;">
        Developed by <a href="https://www.linkedin.com/in/hannivinay" target="_blank" rel="noopener noreferrer">Hanni.Vinay</a>
      </div>
    </div>
  `;

  // Add button hover effect for orange accent
  setTimeout(() => {
    const downloadBtn = document.getElementById("popup-download-merge-all-btn");
    if (downloadBtn) {
      downloadBtn.addEventListener("mouseenter", () => {
        downloadBtn.style.background = "#F47C20";
      });
      downloadBtn.addEventListener("mouseleave", () => {
        downloadBtn.style.background = "#2C3D80";
      });
    }
  }, 0);

  document.body.appendChild(popup);

  document.getElementById("popup-close-btn").addEventListener("click", () => {
    popup.remove();
  });
  document.getElementById("popup-refresh-btn").addEventListener("click", () => {
    location.reload();
  });
  document.getElementById("popup-download-merge-all-btn").addEventListener("click", async function handler() {
    const btn = this;
    if (!isBatchDownloading) {
      isBatchDownloading = true;
      cancelBatchDownload = false;
      btn.textContent = "Cancel Downloading";
      btn.style.background = "#d9534f";
      btn.disabled = false;
      document.getElementById("popup-content").textContent = "Downloading slides...";
      await startBatchDownload();
      if (!cancelBatchDownload) {
        document.getElementById("popup-content").textContent = "Downloaded slides successfully.";
        setTimeout(() => {
          if (popup.parentNode) popup.remove();
        }, 1500);
      } else {
        document.getElementById("popup-content").textContent = "Download cancelled.";
        btn.textContent = "⬇️ Download All Slides";
        btn.style.background = "#2C3D80";
      }
      isBatchDownloading = false;
      cancelBatchDownload = false;
    } else {
      cancelBatchDownload = true;
      btn.disabled = true;
      document.getElementById("popup-content").textContent = "Cancelling...";
    }
  });
}

// Listen for extension icon click to show the popup
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  console.log("[PESU EXT] Content script received message:", msg);
  if (msg && msg.type === "launch-slide-panel") {
    createPopup();
    sendResponse({ status: "panel-launched" });
    return true;
  }
});

// Helper functions for batch download
function findTopicTable() {
  let table = document.querySelector("table.table.table-bordered");
  if (!table) table = document.querySelector("table.table-rowlink");
  if (!table) table = document.querySelector("table.table");
  if (!table) table = document.querySelector("table");
  if (!table) {
    const allTables = document.querySelectorAll("table");
    for (const t of allTables) {
      const text = t.textContent.toLowerCase();
      if (text.includes('topic') || text.includes('slides') || text.includes('handleclasscoursecontentunit')) {
        table = t;
        break;
      }
    }
  }
  return table;
}

function extractTopic(row) {
  const cells = row.querySelectorAll("td");
  if (cells.length < 4) return null;
  const topic = cells[0].textContent.trim();
  const slidesLink = cells[3].querySelector("a[onclick*='handleclasscoursecontentunit']");
  if (!slidesLink) return null;
  const onclick = slidesLink.getAttribute('onclick');
  const params = onclick.match(/handleclasscoursecontentunit\('([^']+)','([^']+)','([^']+)','([^']+)',([^,]+)/);
  if (!params) return null;
  const uuid = params[1];
  const courseId = params[2];
  const contentId = params[3];
  const unit = params[4];
  const type = params[5];
  return { topic, uuid, courseId, contentId, unit, type };
}

async function extractSlidesFromCurrentPage() {
  const slides = [];
  const containers = document.querySelectorAll('.tab-content.coursecontentnotes, [id^="content_"]');
  containers.forEach(container => {
    const previews = container.querySelectorAll('.link-preview');
    previews.forEach(preview => {
      const a = preview.querySelector('a[onclick*="loadIframe"]');
      if (a) {
        const name = a.textContent.trim();
        const onclick = a.getAttribute('onclick');
        const match = onclick.match(/loadIframe\('([^']+)'/);
        if (match) {
          const pdfPath = match[1];
          const absUrl = pdfPath.startsWith('http') ? pdfPath : `https://www.pesuacademy.com${pdfPath}`;
          slides.push({ name, pdfUrl: absUrl });
        }
      }
    });
  });
  return slides;
}

async function waitForTableReload() {
  for (let i = 0; i < 20; i++) {
    await new Promise(resolve => setTimeout(resolve, 500));
    const table = findTopicTable();
    if (table) return;
  }
}

async function waitForSelector(selector, maxTries = 20, delay = 500) {
  for (let i = 0; i < maxTries; i++) {
    if (document.querySelector(selector)) return;
    await new Promise(resolve => setTimeout(resolve, delay));
  }
}

let isBatchDownloading = false;
let cancelBatchDownload = false;
// Batch download logic (no merge)
async function startBatchDownload() {
  const activeUnitA = document.querySelector('#courselistunit li.active a');
  const activeUnitName = activeUnitA ? activeUnitA.textContent.trim() : null;
  if (!activeUnitName) {
    alert("No active unit found");
    return;
  }
  let table = findTopicTable();
  if (!table) {
    alert("No topic table found");
    return;
  }
  const rows = Array.from(table.querySelectorAll("tr")).filter(row => row.querySelectorAll("td").length > 0);
  const topics = [];
  for (const row of rows) {
    const data = extractTopic(row);
    if (data) topics.push(data);
  }
  if (topics.length === 0) {
    alert("No topics found");
    return;
  }
  const processedUuids = new Set();
  let topicIndex = 0;
  while (topicIndex < topics.length) {
    if (cancelBatchDownload) break;
    const topic = topics[topicIndex];
    if (processedUuids.has(topic.uuid)) {
      topicIndex++;
      continue;
    }
    table = findTopicTable();
    if (table) {
      const topicRows = Array.from(table.querySelectorAll("tr")).filter(row => row.querySelectorAll("td").length > 0);
      for (const row of topicRows) {
        if (cancelBatchDownload) break;
        const rowData = extractTopic(row);
        if (rowData && rowData.uuid === topic.uuid) {
          const slidesLink = row.querySelectorAll("td")[3].querySelector("a[onclick*='handleclasscoursecontentunit']");
          if (slidesLink) {
            slidesLink.click();
            await new Promise(resolve => setTimeout(resolve, 2000));
            const slides = await extractSlidesFromCurrentPage();
            for (let idx = 0; idx < slides.length; idx++) {
              if (cancelBatchDownload) break;
              const slide = slides[idx];
              setTimeout(() => {
                chrome.runtime.sendMessage({
                  type: "download",
                  url: slide.pdfUrl,
                  filename: `${slide.name}.pdf`
                });
              }, idx * 1000);
              await new Promise(resolve => setTimeout(resolve, 1000));
            }
            await new Promise(resolve => setTimeout(resolve, slides.length * 1000 + 1000));
            processedUuids.add(topic.uuid);
            // Go back to unit page using breadcrumb
            const unitLink = document.querySelector('.cmc_breadcrum .muted_link');
            if (unitLink) {
              unitLink.click();
              await waitForSelector('#courselistunit', 20, 500);
              // Click the correct unit by name
              const unitLinks = document.querySelectorAll('#courselistunit a');
              let found = false;
              for (const a of unitLinks) {
                if (a.textContent.trim() === activeUnitName) {
                  a.click();
                  found = true;
                  break;
                }
              }
              if (found) {
                await waitForTableReload();
              } else {
                alert("Unit not found");
                return;
              }
            } else {
              alert("Unit page link not found");
              return;
            }
            break;
          }
        }
      }
    }
    topicIndex++;
  }
}