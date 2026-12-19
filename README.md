# Chess

A visual chess app: play vs the Karta engine, 75 tactics puzzles, and
pass-and-play friend mode. No backend, no database, no build step.

## Run it

Open `index.html` in a browser. That's it — everything runs locally.
Game progress, puzzle rating and streak are saved in the browser's
localStorage.

## Files

- `index.html` — page markup
- `styles.css` — all styling (chess.com-inspired dark/green theme)
- `pieces.js` — piece glyphs; pawn and bishop drawn as SVG shapes
- `engine.js` — move generation, rules, alpha-beta search, evaluation
- `puzzles.js` — FEN parsing, the 75 engine-verified puzzles, random picker
- `app.js` — UI: board, game modes, puzzle flow, sounds, storage

Scripts load in that order and share one global scope, exactly as they
did inside the original single-file build.
