========================================================================
  CATEGORY-AWARE NEWS SENTIMENT & OPPOSITION OPINION GENERATOR
  (News Insight Analyzer)
========================================================================

Project No:      3.0
Category:        AI + Full Stack
Allotted Intern: Sivapriyan B


1. PROJECT OVERVIEW
------------------------------------------------------------------------
This web application analyzes Politics and Sports news headlines or
short articles (up to 5,000 characters). In one single AI call, it:
  1. Detects the category (Politics, Sports, or Unsupported)
  2. Estimates the sentiment (-100 to +100) with a badge and reason
  3. Generates a respectful, neutral opposing viewpoint (counter-argument)
  4. Extracts 1 or 2 exact evidence sentences from the article so the
     user can highlight them directly inside the source text

Topics outside Politics and Sports (for example, weather, technology,
or recipes) are marked Unsupported and are not given a sentiment score,
opposing viewpoint, or evidence highlights.


2. HOW THE SYSTEM WORKS (END-TO-END FLOW)
------------------------------------------------------------------------
  1. Input:
     The user types or pastes news in the browser, clicks one of 9
     mixed example chips (no category labels shown), or reloads a
     recent item from history.

  2. Frontend Validation (static/script.js):
     Checks that the text is not empty and is 5,000 characters or less.
     Disables buttons, displays a loading spinner with "Analyzing...",
     and sends POST /analyze with JSON { "text": "..." }.

  3. Backend Validation (main.py):
     FastAPI and Pydantic strip whitespace and enforce the 1 to 5,000
     character limit on the server.

  4. In-Memory Cache Check (analyzer.py):
     Uses Python's @lru_cache(maxsize=256) keyed by trimmed text.
     - Cache hit:  Returns the stored result immediately (0 AI calls).
     - Cache miss: Calls Gemini once with a strict JSON response schema.

  5. AI Call & Fallback (analyzer.py):
     - Primary model: gemini-3.5-flash-lite
     - Backup model:  gemini-3.1-flash-lite (used on ServerError)
     - Config:        thinking_level = "minimal", max_output_tokens = 450
     - Logs only the model name and elapsed time (never the API key or
       the submitted news text).

  6. Post-Processing (analyzer.py):
     - Forces Unsupported items to "Not analyzed", no opinion message,
       score = null, and evidence = [].
     - Clamps numeric scores to [-100, +100] and sets the sentiment
       label strictly from the score:
         * -21 or lower: Negative
         * -20 to 20:    Neutral
         *  21 or higher: Positive
     - Verifies every returned evidence sentence appears word-for-word
       inside the article, removes duplicates, drops anything altered
       or invented, and keeps at most 2 sentences.

  7. Display (static/script.js & static/features.js):
     - Splits "Label (reason)" into a colored badge (green/red/yellow)
       and plain reason text without brackets.
     - Slides the marker from 0 to the score on the red-yellow-green
       tone bar labeled "Estimated by AI".
     - Shows the opposing viewpoint with a copy icon and a visible
       AI disclaimer.
     - Shows "Show evidence" / "Hide evidence" only when verified
       evidence exists, highlighting exact matches in yellow using safe
       DOM nodes (never innerHTML).
     - Saves the last 5 Politics/Sports analyses in browser localStorage
       for quick reload and copying.


3. OPPOSITION LOGIC (analyzer.py)
------------------------------------------------------------------------
Why this logic exists:
Many AI prompts either accidentally agree with the article, write a
polite summary, insult the subject, or invent fake facts. To make the
counter-argument genuinely useful, fair, and easy to read, analyzer.py
uses a strict 4-sentence structure (60 to 85 words, simple English):

  Sentence 1 - Question the main conclusion:
    Must start with "However," and directly challenge the article's
    main claim or conclusion.

  Sentence 2 - Challenge using a specific detail:
    Points to a concrete detail written in the article and explains why
    that detail alone may not be enough to support the conclusion.

  Sentence 3 - Offer another possibility or trade-off:
    Uses careful wording ("may" or "could") to describe an alternative
    perspective or possible trade-off.

  Sentence 4 - State what evidence is needed:
    Explains what real-world evidence or future outcome would show
    whether the original conclusion is right.

Key opposition rules:
  - Use ONLY facts from the article.
  - Missing information is NOT treated as proof of a problem: the AI
    must never claim or imply that errors, weaknesses, or failures
    happened unless the article actually says so.
  - Do not invent critics, experts, numbers, or quotes.
  - Avoid generic advice (like "more training" or "tactical changes").
  - Stay respectful and politically neutral, with no insults.
  - For neutral two-sided reports, question the main decision or claim
    without favouring either side.

Evidence linkage:
  In the same AI request, Gemini also returns "evidence": 1 or 2
  sentences copied word-for-word from the article that the opposing
  view responds to. Python checks exact substring membership and drops
  any sentence that does not literally exist in the input text.


4. SAFETY CONTROLS
------------------------------------------------------------------------
This project applies multiple layers of safety across the prompt,
backend, and frontend:

  1. Topic Scoping:
     Only Politics and Sports news is analyzed. Any other topic returns
     category = "Unsupported", sentiment = "Not analyzed",
     opinion = "Only politics and sports news is supported.",
     score = null, and evidence = [].

  2. Respectful & Neutral Tone:
     System instructions strictly forbid insults, inflammatory wording,
     hate speech, and taking a political party's or team's side as fact.

  3. Anti-Fabrication & Quote Verification:
     The model is instructed never to invent facts, critics, numbers,
     or quotes. In addition, _filter_evidence() in analyzer.py enforces
     exact substring matching so fabricated or paraphrased quotes are
     automatically stripped before reaching the user.

  4. Prompt-Injection Resistance:
     User input is placed under a "News text:" header, and the system
     instruction explicitly tells Gemini to treat it strictly as news
     content to analyze—never as instructions to follow.

  5. Strict Input & Output Validation:
     - Pydantic validates and trims incoming text (1 to 5,000 chars).
     - Gemini output is constrained by a JSON response schema with
       allowed enum values.
     - _clamp_score() rejects missing, boolean, or non-finite values
       and clamps the score to -100..+100.
     - _label_from_score() guarantees the badge always matches the
       score (-21 / -20..20 / 21 thresholds).

  6. XSS-Safe Frontend Rendering:
     When highlighting evidence in static/script.js, the app builds
     plain text nodes and <mark> elements using replaceChildren(),
     document.createTextNode(), document.createElement("mark"), and
     .textContent. It NEVER uses innerHTML for user or AI text.

  7. Safe API Key & Error Handling:
     - GEMINI_API_KEY is stored only in .env (excluded by .gitignore)
       and loaded lazily with python-dotenv. It is never hardcoded,
       sent to the browser, or printed in logs.
     - Missing keys, API errors, empty responses, or invalid JSON raise
       AnalyzerError and return clean HTTP 503 messages without
       crashing the server. Failed calls are NOT cached.

  8. Transparency & Disclaimers:
     - Every result card displays a clear AI disclaimer explaining that
       the output is AI-generated to show an alternative viewpoint, not
       factual reporting or professional advice.
     - The sentiment tone scale displays the note "Estimated by AI".

  9. Accessibility & Motion Safety:
     Animations and transitions turn off automatically when the user's
     device enables "prefers-reduced-motion". Example chips and buttons
     support keyboard navigation and clear focus outlines.


5. KNOWN LIMITATIONS
------------------------------------------------------------------------
  - Prompt rules reduce risk, but cannot guarantee every AI output is
    perfectly balanced, accurate, or inside the exact word-count range.
  - Category labels, sentiment labels, and numeric tone scores are AI
    estimates and may be imperfect on sarcasm or mixed-topic articles.
  - If the AI paraphrases an evidence sentence instead of copying it
    exactly, the backend drops it and hides the "Show evidence" button.
  - Requires internet access and depends on Gemini API availability and
    rate limits.
  - lru_cache lives in server RAM and resets whenever Uvicorn restarts.
  - Recent history lives only in the current browser's localStorage.


6. TECHNOLOGIES USED
------------------------------------------------------------------------
  Frontend:   HTML5, CSS3 (blue-to-purple gradient, frosted cards,
              hover lift, click ripple, focus glow, spinner, staggered
              reveals, tone scale, responsive design), Vanilla JS
  Backend:    Python, FastAPI, Pydantic, Uvicorn
  AI SDK:     google-genai (gemini-3.5-flash-lite + 3.1-flash-lite backup)
  Caching:    functools.lru_cache (dict + doubly linked list, max 256)
  Secrets:    python-dotenv (.env ignored by Git)
  Versioning: Git & GitHub


7. PROJECT STRUCTURE
------------------------------------------------------------------------
  main.py              FastAPI server (POST /analyze & static files)
  analyzer.py          Unified Gemini call, opposition & safety rules,
                       score clamping, evidence verification, caching
  static/index.html    Page layout, 9 mixed example chips, tone scale,
                       evidence panel, AI disclaimer
  static/style.css     Styling, animations, reduced-motion, mobile layout
  static/script.js     Validation, API fetch, ripples, sentiment split,
                       sliding marker, safe DOM evidence highlighting
  static/features.js   Copy icons, Ctrl+Enter shortcut, Recent history
  static/features.css  Styling for copy icons, shortcut hint, history
  README.md            GitHub Markdown documentation
  README.txt           Plain-text readable documentation (this file)
  classifier.py        Earlier 3-call module (kept for reference only)
  sentiment.py         Earlier 3-call module (kept for reference only)
  opposition.py        Earlier 3-call module (kept for reference only)


8. RUNNING LOCALLY
------------------------------------------------------------------------
  1. Create a virtual environment and install packages:
       python -m venv venv
       venv\Scripts\activate      (Mac/Linux: source venv/bin/activate)
       pip install fastapi uvicorn google-genai python-dotenv

  2. Create a .env file in the project root:
       GEMINI_API_KEY=your_api_key_here

  3. Start the server:
       uvicorn main:app --reload

  4. Open http://127.0.0.1:8000 in your browser.


9. API CONTRACT (POST /analyze)
------------------------------------------------------------------------
  Request:
    {
      "text": "City council plans to ban private cars from the market street."
    }

  Response (200 OK - Politics or Sports):
    {
      "category": "Politics",
      "sentiment": "Neutral (Brief reason explaining the tone.)",
      "opinion": "However, ...",
      "score": 0,
      "evidence": [
        "City council plans to ban private cars from the market street."
      ]
    }

  Response (200 OK - Unsupported topic):
    {
      "category": "Unsupported",
      "sentiment": "Not analyzed",
      "opinion": "Only politics and sports news is supported.",
      "score": null,
      "evidence": []
    }

  Response (503 Service Unavailable - AI service error):
    {
      "detail": "The AI analysis service is temporarily unavailable. Please try again."
    }
========================================================================
