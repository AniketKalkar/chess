# King Down

*by Aniket*

A chess puzzle app with one simple idea: give you the puzzles upfront, explain each one in plain words, and stay out of your way.

**Live:** https://aniketkalkar.github.io/king-down/

This is my first GitHub project. I directed the build as a product manager — scoping it, cutting features, and setting the quality bar — and I'm using it to learn how software works underneath.

## Why I built it

Chess.com gives free users three puzzles a day, so 120 puzzles would take 40 days of coming back. That daily cap is a retention mechanic, and it works — but I wanted the opposite experience: all 120 puzzles available at once, no account, and no ads.

The free alternatives are powerful, but their interfaces can feel dense and intimidating if you're still learning. This app keeps it to the core experience: open the link, solve a puzzle, understand why the move worked.

## What's inside

- **Puzzles** — 120 checkmate puzzles: 40 Easy (mate in 1), 40 Medium (mate in 2), and 40 Hard (mate in 3). They are randomised within each section, with no repeats until that section is finished.
- **A coach in plain words** — a guiding question before each puzzle, nudges when you're stuck, and an explanation of the pattern after you solve it.
- **A streak worth chasing** — your longest streak sets the benchmark, and the streak bar fills as you climb back toward it. Streaks count clean solves only: a wrong move or a hint resets the streak to zero.
- **Learn** — 10 coach-led interactive lessons, from how the pieces move to checkmate, castling, and promotion.
- **No friction** — no sign-up, no ads, and no daily cap. Your rating, streak, and solved puzzles are saved in your own browser, so every visitor starts fresh.

## How it works, in plain words

There is no backend, database, or build step — just HTML, CSS, and JavaScript.

- `index.html` — the page structure
- `styles.css` — how everything looks
- `pieces.js` — the chess piece artwork
- `engine.js` — the rules of chess: legal moves, check, and checkmate
- `puzzles.js` — the 120 puzzles, each stored as one line with its board position, difficulty, pattern name, rating, and answer
- `app.js` — the conductor: it draws the board, waits for your tap, checks your move against the answer, updates your rating and streak, and saves your progress in the browser

Most of the time, the app is simply waiting. You tap a piece, it shows the legal moves. You drop the piece, it checks the answer and responds. Then it waits again.

## Run locally

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server
```

Then visit http://localhost:8000.
