// Add-on features: copy icon buttons, recent history with sentiment, Ctrl+Enter shortcut
const input = document.getElementById("news");
const opinionBox = document.getElementById("opinion");
const get = (id) => document.getElementById(id).textContent.trim();

const COPY_ICON =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>' +
  '<path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>' +
  "</svg>";

const CHECK_ICON =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<polyline points="20 6 9 17 4 12"></polyline>' +
  "</svg>";

function getSentimentLabel(sentiment) {
  const match = String(sentiment || "")
    .trim()
    .match(/^(positive|negative|neutral)\b/i);
  return match ? match[1][0].toUpperCase() + match[1].slice(1).toLowerCase() : "";
}

function createCopyButton(label, getText) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "icon-btn";
  button.setAttribute("aria-label", label);
  button.title = label;
  button.innerHTML = COPY_ICON;

  let timer = null;
  button.addEventListener("click", async () => {
    clearTimeout(timer);
    button.classList.remove("is-copied", "is-error");
    try {
      await navigator.clipboard.writeText(getText());
      button.innerHTML = CHECK_ICON;
      button.classList.add("is-copied");
      button.setAttribute("aria-label", "Copied");
      button.title = "Copied";
    } catch {
      button.classList.add("is-error");
      button.setAttribute("aria-label", "Could not copy");
      button.title = "Could not copy";
    }
    timer = setTimeout(() => {
      button.innerHTML = COPY_ICON;
      button.classList.remove("is-copied", "is-error");
      button.setAttribute("aria-label", label);
      button.title = label;
    }, 1500);
  });

  return button;
}

// 1. Copy icon button next to "Opposition Viewpoint"
const opinionSection = opinionBox.closest(".opinion-section");
const opinionHeading = opinionSection && opinionSection.querySelector(".section-heading");
const copyBtn = createCopyButton("Copy opposing view", () => opinionBox.textContent);

if (opinionSection && opinionHeading) {
  const header = document.createElement("div");
  header.className = "opinion-header";
  opinionHeading.replaceWith(header);
  header.append(opinionHeading, copyBtn);
} else {
  opinionBox.after(copyBtn);
}

// 2. Ctrl+Enter (Cmd+Enter on Mac) analyzes
input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
    document.getElementById("analyzeBtn").click();
  }
});

// 3. Last 5 analyses, saved in this browser
const panel = document.createElement("section");
panel.className = "card recent-card";
panel.setAttribute("aria-label", "Recent analyses");
panel.innerHTML = '<h2 class="results-title">Recent</h2><div class="history-list"></div>';
document.getElementById("results").after(panel);
const list = panel.querySelector(".history-list");

let history = [];
try {
  history = JSON.parse(localStorage.getItem("recent")) || [];
} catch {}

function formatHistoryForCopy(item) {
  const lines = [];
  if (item.category) lines.push(`Category: ${item.category}`);
  if (item.sentiment) lines.push(`Sentiment: ${item.sentiment}`);
  if (item.text) lines.push(`News: ${item.text}`);
  if (item.opinion) lines.push(`Opposition Viewpoint: ${item.opinion}`);
  return lines.join("\n");
}

function showHistory() {
  panel.hidden = history.length === 0;
  list.replaceChildren(
    ...history.map((item) => {
      const row = document.createElement("div");
      row.className = "history-row";

      const button = document.createElement("button");
      button.type = "button";
      button.className = "history-item";
      button.title = "Load this news text";

      const meta = document.createElement("div");
      meta.className = "history-meta";

      const catBadge = document.createElement("span");
      catBadge.className = "badge history-badge";
      catBadge.textContent = item.category;
      meta.append(catBadge);

      if (item.sentiment) {
        const label = getSentimentLabel(item.sentiment);
        const sentBadge = document.createElement("span");
        sentBadge.className = "badge badge-sentiment history-badge";
        if (label) {
          sentBadge.dataset.sentiment = label.toLowerCase();
          sentBadge.textContent = label;
        } else {
          sentBadge.textContent = item.sentiment;
        }
        sentBadge.title = item.sentiment;
        meta.append(sentBadge);
      }

      const preview = document.createElement("span");
      preview.className = "history-text";
      preview.textContent = item.text;

      button.append(meta, preview);
      button.addEventListener("click", () => {
        input.value = item.text;
        input.dispatchEvent(new Event("input"));
        input.focus();
      });

      const rowCopyBtn = createCopyButton("Copy history item", () => formatHistoryForCopy(item));
      row.append(button, rowCopyBtn);
      return row;
    })
  );
}

// Track the exact text submitted when Analyze runs so mid-flight edits don't corrupt history
let lastSubmittedText = "";
document.getElementById("analyzeBtn").addEventListener("click", () => {
  lastSubmittedText = input.value.trim();
});

// Runs whenever a new opinion appears on screen
new MutationObserver(() => {
  const category = get("category");
  if (!["Politics", "Sports"].includes(category)) return;
  const text = lastSubmittedText || input.value.trim();
  if (!text) return;
  const sentiment = get("sentiment");
  const opinion = opinionBox.textContent.trim();
  history = [{ text, category, sentiment, opinion }, ...history.filter((h) => h.text !== text)].slice(0, 5);
  try {
    localStorage.setItem("recent", JSON.stringify(history));
  } catch {}
  showHistory();
}).observe(opinionBox, { childList: true });

showHistory();
