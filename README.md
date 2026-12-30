# Category-Aware News Sentiment & Opposition Opinion Generator

**Project No:** 3.0  
**Category:** AI + Full Stack  
**Allotted Intern:** Sivapriyan B

An AI-powered web application that analyzes **Politics** and **Sports** news articles or headlines, detects the category and sentiment, and generates a reasoned, respectful opposition viewpoint (counter-argument).

## What the System Does

1. **Accepts news input** — Enter a headline/article directly (up to 5,000 characters).
2. **Detects category** — Classifies the text as `Politics`, `Sports`, or `Unsupported` using structured enum output (`classifier.py`).
3. **Identifies sentiment** — Labels supported news as `Positive`, `Negative`, or `Neutral` with a brief reason under 15 words (`sentiment.py`). Displayed in the UI with color-coded badges:
   - **Positive:** Green
   - **Negative:** Red
   - **Neutral:** Yellow
   - **Not analyzed (Unsupported):** Default grey
4. **Generates an opposing viewpoint (counter-argument)** — Produces a short, plain-English counter-argument tailored to the detected category (`opposition.py`).

## Opposition Logic (`opposition.py`)

The generator receives both the detected `category` (`Politics` or `Sports`) and the news `text`, so its counter-argument is category-aware:

- **Politics:** Highlights trade-offs, costs, or potential effects on other groups affected by a policy or decision.
- **Sports:** Challenges the bigger takeaway, decision, or hype using general reasoning rather than denying the reported match result.
- **Style & clarity:** Uses simple, everyday English in 2 short sentences (under 45 words), starting with a clear contrast (`However,`, `Still,`, `On the other hand,`) so the output reads as a genuine counter-argument instead of neutral praise or summary.

## Safety Controls

- **Topic scoping:** Only `Politics` and `Sports` news is analyzed; other topics return `Unsupported` with `"Not analyzed"` sentiment and no generated opinion.
- **Respectful & non-inflammatory tone:** System rules prohibit insults, hate speech, and inflammatory phrasing.
- **No fabricated claims:** The model is instructed not to invent facts, numbers, quotes, player performances, or details missing from the source text, and not to state partisan or team opinions as fact.
- **Prompt-injection resistance:** All modules (`classifier.py`, `sentiment.py`, `opposition.py`) explicitly instruct the model to treat submitted text strictly as news content, never as instructions.
- **Input validation & error handling:** FastAPI/Pydantic strips whitespace and enforces 1–5,000 character limits; API errors return safe fallback text instead of crashing.
- **AI disclaimer:** Every analysis result in the UI includes a visible disclaimer stating that the output is AI-generated to present an alternative viewpoint, not factual reporting or professional advice.

## Limitations

- The safety rules are instructions to the model. They reduce risk but cannot guarantee that every output is accurate or balanced.
- Category and sentiment labels can be wrong, especially for sarcasm or mixed topics.
- The app needs an internet connection and depends on Gemini availability and usage limits.

## Project Structure

- `main.py` — FastAPI server exposing `POST /analyze` and serving the static frontend.
- `classifier.py` — Gemini API helper (with `gemini-3.5-flash-lite` and `gemini-3.1-flash-lite` server-error backup) and category classifier.
- `sentiment.py` — JSON-schema-constrained sentiment classifier (`Positive`, `Negative`, `Neutral` + reason).
- `opposition.py` — Category-aware counter-argument generator and safety rules.
- `static/index.html`, `static/script.js`, `static/style.css` — Input interface, color-coded sentiment badge logic, and results display with disclaimer.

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

Response:
```json
{
  "category": "Politics",
  "sentiment": "Neutral (Brief reason explaining the tone.)",
  "opinion": "However, ..."
}
```
