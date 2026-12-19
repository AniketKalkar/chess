# King Down

*by Aniket*

A chess puzzles and learning app. No backend, no build step — pure HTML, CSS and JavaScript.

**Live:** https://aniketkalkar.github.io/king-down/

## What's inside

- **Puzzles** — 120 checkmate puzzles: 40 Easy (mate in 1), 40 Medium (mate in 2), 40 Hard (mate in 3). Randomised within each section, no repeats until the section is exhausted. A coach asks a guiding question before each puzzle, nudges when you're stuck, and explains the pattern after. Rating, streak and solved progress are saved in your browser.
- **Learn** — 10 coach-led interactive lessons, from how pieces move to checkmate, castling and promotion.

Progress is stored per browser/device (localStorage), so each visitor has their own rating and solved count.

## Files

- `index.html` — page structure
- `styles.css` — all styling
- `pieces.js` — SVG chess pieces
- `engine.js` — chess rules: legal moves, check and checkmate detection
- `puzzles.js` — the 120 puzzles with coach text
- `app.js` — app logic: puzzle flow, coach, lessons, sounds

## Run locally

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server
```

Then visit http://localhost:8000.
