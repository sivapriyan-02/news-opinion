const MAX_TEXT_LENGTH = 5000;
const DEFAULT_DISCLAIMER =
  "Disclaimer: This output is AI-generated to present an alternative viewpoint. It is not factual reporting or professional advice.";

const newsInput = document.getElementById("news");
const countDisplay = document.getElementById("count");

const analyzeBtn = document.getElementById("analyzeBtn");
const analyzeBtnLabel = analyzeBtn.querySelector(".btn-label");
const clearBtn = document.getElementById("clearBtn");
const modeButtons = document.querySelectorAll(".mode-btn");
const messageEl = document.getElementById("message");

const resultsEl = document.getElementById("results");
const categoryEl = document.getElementById("category");
const sentimentEl = document.getElementById("sentiment");
const sentimentReasonEl = document.getElementById("sentimentReason");
const sentimentScaleEl = document.getElementById("sentimentScale");
const sentimentScaleTrackEl = document.getElementById("sentimentScaleTrack");
const sentimentScoreEl = document.getElementById("sentimentScore");
const sentimentMarkerEl = document.getElementById("sentimentMarker");
const opinionEl = document.getElementById("opinion");
const evidenceBtn = document.getElementById("evidenceBtn");
const evidenceBox = document.getElementById("evidenceBox");
const evidenceTextEl = document.getElementById("evidenceText");
const disclaimerEl = document.getElementById("disclaimer");

let markerAnimationFrame = null;
let selectedMode = "balanced";
let currentAnalyzedText = "";
let currentEvidence = [];

function cancelMarkerAnimation() {
  if (markerAnimationFrame !== null) {
    cancelAnimationFrame(markerAnimationFrame);
    markerAnimationFrame = null;
  }
}

function createRipple(button, event) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (button.disabled) return;

  const rect = button.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height) * 2;
  const x = event.clientX || event.clientY ? event.clientX - rect.left : rect.width / 2;
  const y = event.clientX || event.clientY ? event.clientY - rect.top : rect.height / 2;

  const ripple = document.createElement("span");
  ripple.className = "ripple";
  ripple.style.width = `${size}px`;
  ripple.style.height = `${size}px`;
  ripple.style.left = `${x - size / 2}px`;
  ripple.style.top = `${y - size / 2}px`;

  button.appendChild(ripple);
  ripple.addEventListener("animationend", () => ripple.remove(), { once: true });
}

function setMessage(text, state = "info") {
  if (!text) {
    messageEl.hidden = true;
    messageEl.textContent = "";
    delete messageEl.dataset.state;
    return;
  }
  messageEl.textContent = text;
  messageEl.dataset.state = state;
  messageEl.hidden = false;
}

function resetEvidence() {
  currentAnalyzedText = "";
  currentEvidence = [];
  evidenceBtn.hidden = true;
  evidenceBtn.textContent = "Show evidence";
  evidenceBtn.setAttribute("aria-expanded", "false");
  evidenceBox.hidden = true;
  evidenceTextEl.replaceChildren();
}

function renderHighlightedEvidence(container, article, evidenceList) {
  container.replaceChildren();
  const ranges = [];
  const seen = new Set();

  for (const item of evidenceList) {
    if (typeof item !== "string") continue;
    const sentence = item.trim();
    if (!sentence || seen.has(sentence)) continue;
    seen.add(sentence);

    const start = article.indexOf(sentence);
    if (start !== -1) {
      ranges.push({ start, end: start + sentence.length });
    }
  }

  ranges.sort((a, b) => a.start - b.start || b.end - a.end);

  let cursor = 0;
  for (const range of ranges) {
    if (range.start < cursor) continue;
    if (range.start > cursor) {
      container.appendChild(document.createTextNode(article.slice(cursor, range.start)));
    }
    const mark = document.createElement("mark");
    mark.className = "evidence-highlight";
    mark.textContent = article.slice(range.start, range.end);
    container.appendChild(mark);
    cursor = range.end;
  }

  if (cursor < article.length) {
    container.appendChild(document.createTextNode(article.slice(cursor)));
  }
}

function hideResults() {
  cancelMarkerAnimation();
  resultsEl.hidden = true;
  categoryEl.textContent = "";
  sentimentEl.textContent = "";
  delete sentimentEl.dataset.sentiment;
  sentimentReasonEl.textContent = "";
  sentimentReasonEl.hidden = true;
  sentimentScaleEl.hidden = true;
  sentimentScoreEl.textContent = "";
  sentimentMarkerEl.style.left = "50%";
  sentimentScaleTrackEl.removeAttribute("aria-label");
  opinionEl.textContent = "";
  resetEvidence();
  disclaimerEl.textContent = DEFAULT_DISCLAIMER;
}

function splitSentiment(rawSentiment) {
  const text = String(rawSentiment || "").trim();
  const match = text.match(/^(.+?)\s*\(([\s\S]*)\)\s*$/);
  if (!match) {
    return { label: text, reason: "" };
  }
  return {
    label: match[1].trim(),
    reason: match[2].trim(),
  };
}

function updateCount() {
  const len = newsInput.value.length;
  countDisplay.textContent = `${len} / ${MAX_TEXT_LENGTH}`;
  countDisplay.classList.toggle("is-near-limit", len >= MAX_TEXT_LENGTH * 0.9);
}

function renderResults(data, analyzedText) {
  const category = data.category || "Unknown";
  const sentiment = data.sentiment || "Neutral";
  const opinion = data.opinion ?? data.opposing_view ?? "";
  const rawEvidence = Array.isArray(data.evidence) ? data.evidence : [];
  const validEvidence =
    category === "Unsupported"
      ? []
      : rawEvidence.filter(
          (item) => typeof item === "string" && item.trim() && analyzedText.includes(item.trim())
        );

  resetEvidence();
  if (validEvidence.length > 0) {
    currentAnalyzedText = analyzedText;
    currentEvidence = validEvidence;
    evidenceBtn.hidden = false;
  }

  const { label: sentimentLabel, reason: sentimentReason } = splitSentiment(sentiment);
  categoryEl.textContent = category;
  sentimentEl.textContent = sentimentLabel;

  if (sentimentReason) {
    sentimentReasonEl.textContent = sentimentReason;
    sentimentReasonEl.hidden = false;
  } else {
    sentimentReasonEl.textContent = "";
    sentimentReasonEl.hidden = true;
  }

  const normalizedSentiment = sentimentLabel.toLowerCase();
  if (["positive", "negative", "neutral"].includes(normalizedSentiment)) {
    sentimentEl.dataset.sentiment = normalizedSentiment;
  } else {
    delete sentimentEl.dataset.sentiment;
  }

  const hasScore =
    category !== "Unsupported" &&
    typeof data.score === "number" &&
    Number.isFinite(data.score);

  if (hasScore) {
    const score = Math.max(-100, Math.min(100, Math.round(data.score)));
    const formattedScore = score > 0 ? `+${score}` : String(score);
    const percent = ((score + 100) / 200) * 100;

    cancelMarkerAnimation();
    sentimentScoreEl.textContent = formattedScore;
    sentimentMarkerEl.style.left = "50%";
    sentimentScaleTrackEl.setAttribute(
      "aria-label",
      `Sentiment score ${formattedScore} on a scale from -100 to +100`
    );
    sentimentScaleEl.hidden = false;

    opinionEl.textContent = opinion;
    disclaimerEl.textContent = data.disclaimer || DEFAULT_DISCLAIMER;
    resultsEl.hidden = false;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      sentimentMarkerEl.style.left = `${percent}%`;
    } else {
      markerAnimationFrame = requestAnimationFrame(() => {
        markerAnimationFrame = requestAnimationFrame(() => {
          markerAnimationFrame = null;
          if (!sentimentScaleEl.hidden) {
            sentimentMarkerEl.style.left = `${percent}%`;
          }
        });
      });
    }
    return;
  }

  sentimentScaleEl.hidden = true;
  sentimentScoreEl.textContent = "";
  sentimentMarkerEl.style.left = "50%";
  sentimentScaleTrackEl.removeAttribute("aria-label");

  opinionEl.textContent = opinion;
  disclaimerEl.textContent = data.disclaimer || DEFAULT_DISCLAIMER;
  resultsEl.hidden = false;
}

async function extractErrorMessage(response) {
  let detail = "";
  try {
    const payload = await response.json();
    if (typeof payload.error === "string") {
      detail = payload.error;
    } else if (typeof payload.message === "string") {
      detail = payload.message;
    } else if (typeof payload.detail === "string") {
      detail = payload.detail;
    } else if (Array.isArray(payload.detail) && payload.detail.length > 0) {
      detail = payload.detail[0].msg || "";
    }
  } catch (error) {
    // Response was not JSON; fall through to status-based message.
  }

  if (detail) return detail;
  return `Analysis failed (HTTP ${response.status}). Please try again.`;
}

function setLoading(isLoading) {
  analyzeBtn.disabled = isLoading;
  clearBtn.disabled = isLoading;
  modeButtons.forEach((button) => {
    button.disabled = isLoading;
  });
  analyzeBtn.classList.toggle("is-loading", isLoading);
  analyzeBtn.setAttribute("aria-busy", String(isLoading));
  if (analyzeBtnLabel) {
    analyzeBtnLabel.textContent = isLoading ? "Analyzing..." : "Analyze News";
  }
}

// Opposing view mode selector
modeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const mode = button.dataset.mode;
    if (!["quick", "balanced", "debate"].includes(mode)) return;
    selectedMode = mode;
    modeButtons.forEach((btn) => {
      const isActive = btn === button;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });
  });
});

// Text input events
newsInput.addEventListener("input", updateCount);

document.querySelectorAll(".example").forEach((exampleBtn) => {
  exampleBtn.addEventListener("click", () => {
    newsInput.value = exampleBtn.textContent.trim();
    updateCount();
    setMessage("");
    newsInput.focus();
  });
});

// Clear button
clearBtn.addEventListener("click", () => {
  newsInput.value = "";
  updateCount();
  setMessage("");
  hideResults();
});

// Analyze News button
analyzeBtn.addEventListener("click", async () => {
  hideResults();
  setMessage("");

  const text = newsInput.value.trim();
  if (!text) {
    setMessage("Please enter a news headline or article first.", "error");
    newsInput.focus();
    return;
  }
  if (text.length > MAX_TEXT_LENGTH) {
    setMessage(`Text must be ${MAX_TEXT_LENGTH} characters or fewer.`, "error");
    newsInput.focus();
    return;
  }

  setLoading(true);
  setMessage("Analyzing news article...", "loading");

  try {
    const response = await fetch("/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, mode: selectedMode }),
    });
    if (!response.ok) {
      const errorMessage = await extractErrorMessage(response);
      setMessage(errorMessage, "error");
      return;
    }

    const data = await response.json();
    renderResults(data, text);
    setMessage("");
  } catch (error) {
    setMessage("Could not reach the server. Check that it is running and try again.", "error");
  } finally {
    setLoading(false);
  }
});

// Evidence toggle button
evidenceBtn.addEventListener("click", () => {
  if (currentEvidence.length === 0) return;

  const isOpen = !evidenceBox.hidden;
  if (isOpen) {
    evidenceBox.hidden = true;
    evidenceBtn.textContent = "Show evidence";
    evidenceBtn.setAttribute("aria-expanded", "false");
  } else {
    renderHighlightedEvidence(evidenceTextEl, currentAnalyzedText, currentEvidence);
    evidenceBox.hidden = false;
    evidenceBtn.textContent = "Hide evidence";
    evidenceBtn.setAttribute("aria-expanded", "true");
  }
});

// Ripple feedback on buttons and example chips
document.querySelectorAll(".btn, .example, .mode-btn").forEach((button) => {
  button.addEventListener("click", (event) => createRipple(button, event));
});

// Initialize
updateCount();