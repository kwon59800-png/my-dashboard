# Agent Alliance - Multi-Agent Orchestration (demo UI)

A fake-but-real-looking macOS app window (1920x1080) for filming on a phone. One continuous workflow, no slides.

## Run
- Unzip, double-click `index.html` (offline, no CDN, no build, no server). Needs the `assets/` folder next to it.
- Loop: Run #0412 plays ~92 s, holds ~4 s, then silently resets to Run #0413 and repeats (loop = 96 s).

## Hidden shortcuts (invisible on screen; hover the bottom-right corner to see a tiny hint)
- Space: pause / resume
- Left / Right: previous / next step (INTAKE, ROUTE, PARALLEL RUN, EXCHANGE, REVIEW, SHIP)
- 1-6: jump to step, 7: last 11 s, 8: restart
- R: restart, F: fullscreen
- URL params for testing: `?t=SECONDS&freeze=1`

## Filming tips
- Press F for fullscreen, keep the phone ~2 m away, landscape. The UI scales to any window size (letterboxed).
- Timeline: 0-8 INTAKE, 8-20 ROUTE, 20-45 PARALLEL RUN, 45-62 EXCHANGE, 62-78 REVIEW, 78-92 SHIP.

## Files
- `index.html` (inline SVG logo), `assets/agent-alliance-icon.svg`, `assets/agent-alliance-icon-1024.png`, `assets/char-*.png` (4 characters), `assets/fonts/`.
