# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

Spanish-language archery game (HTML5) to teach a 10-year-old about programming. First-person shooter static perspective — the player sees a target and must fire when the moving cursor hovers over the designated zone.

## Tech requirements

- HTML5 game. Frameworks allowed.
- `package.json` with dev dependencies and scripts. `npm install` must set up the project; `npm start` must launch a browser with the game.
- All text and UI in Spanish.

## Game mechanics

- **Target**: 5 concentric circles × 4 radial quadrants = 20 zones.
- **Rounds**: 3 shots per round, each with a different randomly assigned target zone (e.g., "círculo verde, zona inferior derecha").
- **Cursor**: Moves across the target simulating aim. When it enters the player's assigned zone, it lingers 1–2 seconds with small random displacements. Between assigned-zone appearances, the cursor passes through non-target zones (1–10 random positions).
- **Input**: Player presses spacebar to shoot. Pressing outside the assigned zone counts as a miss. Not pressing at all during a zone pass also counts as a miss.
- **Scoring**: Algorithm that weights reaction speed (time from cursor entering zone to spacebar press) and accuracy (hitting all 3 targets without misses or wrong-zone presses). Store best scores per player.
- **Feedback**: Confetti effect when a player beats their personal best.

## Architecture notes

No existing code — this is a greenfield project. Start by scaffolding an HTML5 project with a dev server.
