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

Crouch + Kick is the Rising Upper launcher. First to 2 rounds wins; 60-second
rounds, best of 3. Hits freeze the action (hitstop), blocks chip, meter builds
on hits and spends on the Ember Blast projectile.

Enter starts, R rematches, M mutes, Esc returns to the title screen.

## Layout

- `game/` — the playable game: `index.html`, `style.css`, `src/` (one module
  per job: `fighters`, `moves`, `input`, `audio`, `engine`, `render`, `demo`,
  `main`).
- `screenshots/` — real renders of the game in a browser.
- `main.ts` — the make.fun entry program; writes `game/`, `screenshots/` and
  `dossier.json` to `/output`.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
