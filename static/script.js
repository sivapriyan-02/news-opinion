const MAX_TEXT_LENGTH = 5000;
const DEFAULT_DISCLAIMER =
  "Disclaimer: This output is AI-generated to present an alternative viewpoint. It is not factual reporting or professional advice.";

const newsInput = document.getElementById("news");
const countDisplay = document.getElementById("count");

const analyzeBtn = document.getElementById("analyzeBtn");
const analyzeBtnLabel = analyzeBtn.querySelector(".btn-label");
const clearBtn = document.getElementById("clearBtn");
const messageEl = document.getElementById("message");

const resultsEl = document.getElementById("results");
const categoryEl = document.getElementById("category");
const sentimentEl = document.getElementById("sentiment");
const sentimentReasonEl = document.getElementById("sentimentReason");
const opinionEl = document.getElementById("opinion");
const disclaimerEl = document.getElementById("disclaimer");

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

function hideResults() {
  resultsEl.hidden = true;
  categoryEl.textContent = "";
  sentimentEl.textContent = "";
  delete sentimentEl.dataset.sentiment;
  sentimentReasonEl.textContent = "";
  sentimentReasonEl.hidden = true;
  opinionEl.textContent = "";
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

function renderResults(data) {
  const category = data.category || "Unknown";
  const sentiment = data.sentiment || "Neutral";
  const opinion = data.opinion ?? data.opposing_view ?? "";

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
  analyzeBtn.classList.toggle("is-loading", isLoading);
  analyzeBtn.setAttribute("aria-busy", String(isLoading));
  if (analyzeBtnLabel) {
    analyzeBtnLabel.textContent = isLoading ? "Analyzing..." : "Analyze News";
  }
}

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
      body: JSON.stringify({ text }),
    });
    if (!response.ok) {
      const errorMessage = await extractErrorMessage(response);
      setMessage(errorMessage, "error");
      return;
    }

    const data = await response.json();
    renderResults(data);
    setMessage("");
  } catch (error) {
    setMessage("Could not reach the server. Check that it is running and try again.", "error");
  } finally {
    setLoading(false);
  }
});

// Initialize
updateCount();