# Category-Aware News Sentiment & Opposition Opinion Generator

**Project No:** 3.0  
**Category:** AI + Full Stack  
**Allotted Intern:** Sivapriyan B

An AI-powered web application that analyzes **Politics** and **Sports** news articles or headlines, detects the category and sentiment (with a `-100` to `+100` tone scale), generates a reasoned, respectful opposition viewpoint (counter-argument), and highlights the exact evidence sentences from the article—all in a single Gemini API call.

## What the System Does

1. **Accepts news input & mode selection** — Enter a headline or article directly (up to 5,000 characters), click one of 9 mixed example chips (which only fill the box so the backend still detects the category), choose an opposing view mode (**Quick**, **Balanced**, or **Debate**), or press `Ctrl+Enter` (`Cmd+Enter` on Mac) to analyze.
2. **Runs one combined AI analysis (`analyzer.py`)** — Sends a single JSON-schema-constrained Gemini request (`gemini-3.5-flash-lite`, falling back to `gemini-3.1-flash-lite` on `ServerError`) with `thinking_level: "minimal"`, `max_output_tokens: 450`, safe timing logs, and in-memory caching (`lru_cache(maxsize=256)` keyed by trimmed text and `mode`).
3. **Detects category** — Classifies the text as `Politics`, `Sports`, or `Unsupported`.
4. **Identifies sentiment & tone score** — Returns an integer `score` from `-100` (very negative) to `+100` (very positive), clamped in the backend, which also sets the label (`-21` or lower: `Negative`, `-20` to `20`: `Neutral`, `21` or higher: `Positive`), plus a brief reason under 15 words. In the UI, `script.js` splits `"Label (reason)"` so only the label appears in the badge, the reason sits below it without brackets, and a red-yellow-green scale slides a marker from `0` to the score with an `"Estimated by AI"` note:
   - **Positive:** Green
   - **Negative:** Red
   - **Neutral:** Yellow
   - **Not analyzed (Unsupported):** Default grey (reason and tone scale hidden)
5. **Generates an opposing viewpoint in 3 modes** — Produces a respectful, neutral counter-argument for `Politics` and `Sports` news in **Quick**, **Balanced** (default), or **Debate** format, with line breaks preserved (`white-space: pre-wrap`).
6. **Highlights source evidence (`Show evidence` / `Hide evidence`)** — In the same Gemini call, returns 1 or 2 sentences copied word-for-word from the article. The backend keeps only sentences that truly appear as exact substrings in the submitted article (deduplicated, max 2) and drops everything else. Clicking **Show evidence** displays the analyzed article with those sentences highlighted in yellow using safe DOM nodes (`textContent`, `createTextNode`, `<mark>`)—never `innerHTML`. The button stays hidden when there is no valid evidence or the news is `Unsupported`, and clears on **Clear** or each new analysis.
7. **Provides interactive UI & conveniences (`static/style.css`, `static/script.js`, `static/features.js`, `static/features.css`)** —
   - Slowly moving blue-to-purple gradient background, slightly translucent white cards with soft shadows, slide-up page-load entrance, button lift on hover with click ripple, glowing focused text box, loading spinner with `"Analyzing..."`, staggered result reveal, and `prefers-reduced-motion` support.
   - One-click **copy icon** for the opposing viewpoint (with visual copied state).
   - **Recent history** panel storing the last 5 `Politics`/`Sports` analyses in browser `localStorage`, with color-coded sentiment badges, click-to-reload, and per-item copy buttons.
   - Responsive mobile layout.

## Opposition Logic & Modes (`analyzer.py`)

Choose one of three opposing viewpoint modes above the **Analyze News** button (**Balanced** is selected by default):

- **Quick (`"quick"`):** 2 short sentences, under 40 words total, starting with `"However,"`.
- **Balanced (`"balanced"`, default):** 4 sentences, 60–85 words total. Sentence 1 acknowledges one fair point from the article, sentence 2 starts with `"However,"`, and sentences 3–4 explain the concern/trade-off and what evidence would clarify it.
- **Debate (`"debate"`):** 3 numbered points (`1.`, `2.`, `3.`), each under 25 words, on separate lines.

Rules kept across **all** modes:
- Stay respectful and non-inflammatory, with no insults.
- Do not invent facts, numbers, quotes, or people not mentioned in the article.
- Do not take a political side.
- If category is `Unsupported`, set `opposing_view` to `""`.

## Safety Controls

- **Topic scoping:** Only `Politics` and `Sports` news is analyzed; other topics return `Unsupported`, `"Not analyzed"` sentiment, `"Only politics and sports news is supported."`, `score: null`, and `evidence: []`.
- **Respectful & neutral tone:** System rules prohibit insults, inflammatory phrasing, and political side-taking.
- **No fabricated claims or fake quotes:** The model is instructed not to invent facts, critics, numbers, or quotes. Every returned `evidence` sentence is verified in Python to be an exact substring of the article before reaching the frontend.
- **Safe DOM rendering (XSS protection):** Evidence highlighting builds text and `<mark>` nodes exclusively via `textContent` / `createTextNode` / `createElement`—never `innerHTML`.
- **Prompt-injection resistance:** `analyzer.py` wraps submitted text under `News text:` and instructs the model to treat it strictly as content to analyze, never as instructions.
- **Input validation & error handling:** FastAPI/Pydantic strips whitespace, enforces 1–5,000 character limits, and allows only `"quick"`, `"balanced"`, or `"debate"` for `mode` (returning HTTP `422` otherwise). Sentiment scores are validated and clamped to `-100..100`. Missing API keys, API failures, or invalid AI responses return clear HTTP `503` error messages without crashing, and errors are not cached.
- **Safe API key handling:** `GEMINI_API_KEY` is loaded lazily from `.env` via `python-dotenv` (never hardcoded, committed, or logged). Timing logs record only the model name and elapsed seconds.
- **AI disclaimer & estimate note:** Every analysis result includes a visible AI disclaimer, and the tone scale includes an `"Estimated by AI"` note.

## Limitations

- The safety and length rules are instructions to the model. They reduce risk but cannot guarantee that every output is perfectly accurate, balanced, or within the exact word count.
- Category, sentiment labels, and numeric tone scores are AI estimates and can occasionally be wrong, especially for sarcasm, borderline criticism, or mixed topics.
- If the AI paraphrases an evidence sentence instead of copying it verbatim, the backend drops it and the **Show evidence** button stays hidden.
- The app needs an internet connection and depends on Gemini availability and usage limits.
- In-memory caching (`lru_cache`) resets whenever the server restarts, and Recent history is stored only in the current browser's `localStorage`.

## Project Structure

- `main.py` — FastAPI server exposing `POST /analyze` (validating `text` and `mode`), returning clear HTTP `503` errors on AI failures, and serving `static/`.
- `analyzer.py` — Unified Gemini client with JSON response schema, 3-mode opposition & safety rules, score clamping/label mapping, exact-substring evidence filtering, primary/backup model fallback, `minimal` thinking config, `(text, mode)` `lru_cache` caching, and timing logs.
- `static/index.html` — Page layout, input box, 9 mixed clickable example chips, 3-button mode selector, `Ctrl+Enter` hint, results card, tone scale, evidence toggle/panel, and AI disclaimer.
- `static/style.css` — Animated blue-to-purple gradient, translucent cards, mode selector, hover lift/ripple, focus glow, spinner, staggered reveals, sliding sentiment marker, evidence highlights, reduced-motion support, and mobile layout.
- `static/script.js` — Client-side validation, mode selection, `/analyze` fetch call, loading state, click ripples, sentiment label/reason splitting, sliding marker animation, and safe DOM evidence highlighting.
- `static/features.js`, `static/features.css` — Copy icon buttons (preserving line breaks), `Ctrl+Enter` shortcut, and Recent history panel with sentiment badges.
- `README.txt` — Plain-text readable copy of the project documentation.
- `classifier.py`, `sentiment.py`, `opposition.py` — Earlier modular implementation kept for reference (no longer imported by `main.py`).

## Running Locally

1. Create a virtual environment and install dependencies:
   ```bash
   python -m venv venv
   venv\Scripts\activate        # Mac/Linux: source venv/bin/activate
   pip install fastapi uvicorn google-genai python-dotenv
   ```
2. Add your Gemini API key to `.env`:
   ```env
   GEMINI_API_KEY=your_api_key_here
   ```
3. Start the server:
   ```bash
   uvicorn main:app --reload
   ```
4. Open `http://127.0.0.1:8000` in your browser.

## API Contract

**`POST /analyze`**

Request (`mode` is optional: `"quick"`, `"balanced"`, or `"debate"`; defaults to `"balanced"`):
```json
{
  "text": "City council plans to ban private cars from the market street.",
  "mode": "balanced"
}
```

Response (`200 OK` — supported topic):
```json
{
  "category": "Politics",
  "sentiment": "Neutral (Brief reason explaining the tone.)",
  "opinion": "Limiting private cars can improve safety. However, ...",
  "score": 0,
  "evidence": [
    "City council plans to ban private cars from the market street."
  ]
}
```

Response (`200 OK` — unsupported topic):
```json
{
  "category": "Unsupported",
  "sentiment": "Not analyzed",
  "opinion": "Only politics and sports news is supported.",
  "score": null,
  "evidence": []
}
```

Response (`422 Unprocessable Entity` — invalid text or mode):
Returned automatically by FastAPI/Pydantic for missing/empty text, text over 5,000 characters, or `mode` outside `"quick"`, `"balanced"`, `"debate"`.

Response (`503 Service Unavailable` — AI service failure):
```json
{
  "detail": "The AI analysis service is temporarily unavailable. Please try again."
}
```
