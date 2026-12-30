# Category-Aware News Sentiment & Opposition Opinion Generator

**Project No:** 3.0  
**Category:** AI + Full Stack  
**Allotted Intern:** Sivapriyan B

An AI-powered web application that analyzes **Politics** and **Sports** news articles or headlines, detects the category and sentiment, and generates a reasoned, respectful opposition viewpoint (counter-argument) in a single Gemini API call.

## What the System Does

1. **Accepts news input** — Enter a headline or article directly (up to 5,000 characters), click a sample prompt, or press `Ctrl+Enter` (`Cmd+Enter` on Mac) to analyze.
2. **Runs one combined AI analysis (`analyzer.py`)** — Sends a single JSON-schema-constrained Gemini request (`gemini-3.5-flash-lite`, falling back to `gemini-3.1-flash-lite` on `ServerError`) with `thinking_level: "minimal"`, `max_output_tokens: 200`, safe timing logs, and in-memory caching (`lru_cache(maxsize=256)`).
3. **Detects category** — Classifies the text as `Politics`, `Sports`, or `Unsupported`.
4. **Identifies sentiment** — Labels supported news as `Positive`, `Negative`, or `Neutral` with a brief reason under 15 words (plain factual reporting is `Neutral`). In the UI, `script.js` splits `"Label (reason)"` so only the label appears inside the color-coded badge and the reason appears below it as plain text (without brackets):
   - **Positive:** Green
   - **Negative:** Red
   - **Neutral:** Yellow
   - **Not analyzed (Unsupported):** Default grey (no reason shown)
5. **Generates an opposing viewpoint (counter-argument)** — Produces a structured, plain-English 4-sentence counter-argument for `Politics` and `Sports` news.
6. **Provides interactive UI conveniences (`static/features.js`, `static/features.css`)** —
   - One-click **copy icon** for the opposing viewpoint (with visual copied state).
   - **Recent history** panel storing the last 5 `Politics`/`Sports` analyses in browser `localStorage`, with color-coded sentiment badges, click-to-reload, and per-item copy buttons.
   - Loading spinner on the **Analyze News** button, gentle fade-in results card, light background with a single blue accent (`#2563eb`), and responsive mobile layout.

## Opposition Logic (`analyzer.py`)

For `Politics` and `Sports` news, the opposing viewpoint follows these rules (4 sentences, 60–85 words, in simple English):

1. Start with `"However,"` and directly question the article's main conclusion.
2. Point to a specific detail in the article and explain why it may not be enough to support that conclusion.
3. Give one other possibility or trade-off, using `"may"` or `"could"`.
4. Say what evidence would show whether the conclusion is right.

Additional constraints:
- Use only facts from the article. Missing information is not a problem in itself—never say or imply that errors, weaknesses, or failures happened unless the article says so.
- Do not invent critics, numbers, or quotes, and avoid generic advice.
- Stay respectful and politically neutral, with no insults.
- For neutral reports with two sides, question the main decision or claim without favouring either side.

## Safety Controls

- **Topic scoping:** Only `Politics` and `Sports` news is analyzed; other topics return `Unsupported`, `"Not analyzed"` sentiment, and `"Only politics and sports news is supported."` (no opposing viewpoint generated).
- **Respectful & neutral tone:** System rules prohibit insults, inflammatory phrasing, and political side-taking.
- **No fabricated claims:** The model is instructed not to invent facts, critics, numbers, or quotes not present in the source text.
- **Prompt-injection resistance:** `analyzer.py` wraps submitted text under `News text:` and instructs the model to treat it strictly as content to analyze, never as instructions.
- **Input validation & error handling:** FastAPI/Pydantic strips whitespace and enforces 1–5,000 character limits. Missing API keys, API failures, or invalid AI responses return clear HTTP `503` error messages without crashing, and errors are not cached.
- **Safe API key handling:** `GEMINI_API_KEY` is loaded lazily from `.env` via `python-dotenv` (never hardcoded, committed, or logged). Timing logs record only the model name and elapsed seconds.
- **AI disclaimer:** Every analysis result in the UI includes a visible disclaimer stating that the output is AI-generated to present an alternative viewpoint, not factual reporting or professional advice.

## Limitations

- The safety and length rules are instructions to the model. They reduce risk but cannot guarantee that every output is perfectly accurate, balanced, or within the exact word count.
- Category and sentiment labels can occasionally be wrong, especially for sarcasm, borderline criticism, or mixed topics.
- The app needs an internet connection and depends on Gemini availability and usage limits.
- In-memory caching (`lru_cache`) resets whenever the server restarts, and Recent history is stored only in the current browser's `localStorage`.

## Project Structure

- `main.py` — FastAPI server exposing `POST /analyze`, returning clear HTTP `503` errors on AI failures, and serving `static/`.
- `analyzer.py` — Unified Gemini client with JSON response schema, safety rules, primary/backup model fallback, `minimal` thinking config, `lru_cache` caching, and timing logs.
- `static/index.html` — Page layout, text input, example buttons, `Ctrl+Enter` hint, results card, and AI disclaimer.
- `static/style.css` — Light theme with blue accent (`#2563eb`), color-coded sentiment badges, button spinner, fade-in animation, and mobile responsiveness.
- `static/script.js` — Client-side validation, `/analyze` fetch call, loading state, and sentiment label/reason splitting.
- `static/features.js`, `static/features.css` — Copy icon buttons, `Ctrl+Enter` shortcut, and Recent history panel with sentiment badges.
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

Request:
```json
{
  "text": "City council plans to ban private cars from the market street"
}
```

Response (`200 OK` — supported topic):
```json
{
  "category": "Politics",
  "sentiment": "Neutral (Brief reason explaining the tone.)",
  "opinion": "However, ..."
}
```

Response (`200 OK` — unsupported topic):
```json
{
  "category": "Unsupported",
  "sentiment": "Not analyzed",
  "opinion": "Only politics and sports news is supported."
}
```

Response (`503 Service Unavailable` — AI service failure):
```json
{
  "detail": "The AI analysis service is temporarily unavailable. Please try again."
}
```
