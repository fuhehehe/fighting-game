[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/fuhehehe/fighting-game/rank.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/fuhehehe/fighting-game/reward.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)

# Ember Clash — Two-Player Fighting Game

A complete two-player fighting game for one keyboard, built as plain static
files (no build step, no network requests). Open `game/index.html` from any
static server — or run `node serve.ts` and play at http://localhost:8080.

## Fighters

- **Kestrel, the Ember Falcon** (P1) — fast jabs, long reach, 100 HP.
- **Boulder, the Stone Sentinel** (P2) — slow, heavy hits, 120 HP.

## Controls

| | Move | Jump | Block | Jab | Kick | Ember Blast (50 meter) |
|---|---|---|---|---|---|---|
| P1 | A / D | W | S | F | G | H |
| P2 | ← / → | ↑ | ↓ | , | . | / |

Crouch + Kick is the Sky Upper launcher. First to 2 rounds wins; 60-second
rounds, best of 3. Hits freeze the action (hitstop), blocks take chip damage,
meter builds on hits and spends on the Ember Blast fireball, and combos are
counted on screen.

Enter starts, R rematches, M mutes, Esc returns to the title screen.

## Layout

- `game/` — the playable game: `index.html`, `style.css`, `src/` (one module
  per job: `fighters`, `moves`, `input`, `audio`, `engine`, `render`, `demo`,
  `main`).
- `screenshots/` — real renders of the game in a browser.
- `main.ts` — the make.fun entry program; writes `game/`, `screenshots/` and
  `dossier.json` to `/output`.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
