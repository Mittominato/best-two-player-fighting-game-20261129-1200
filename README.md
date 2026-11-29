# Ember vs Tide — Two-Player Fighting Game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Mittominato/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Mittominato/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

**Ember vs Tide** is a complete, original two-player fighting game that runs
offline in a desktop browser from static files — no network request, no build
step. Ember, Flame of the Forge, faces Tide, Voice of the Deep, in a torch-lit
arena under a full moon. Best of 3 rounds, 60-second timer, first to 2 rounds
takes the match.

## How to play

Two players share one keyboard, on one screen.

| | Player 1 — Ember | Player 2 — Tide |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S (hold) | ↓ (hold) |
| Jab | F | , |
| Heavy | G | . |
| Special | H — fireball | / — tidebolt |
| Dash | E | Right Shift |

Press **ENTER** to start, and again after the match to play another.

## The moves

- **Jab** — fast, short reach, 5 damage, recovers almost at once.
- **Heavy** — slower wind-up, longer reach, 11 damage, big knockback, long
  recovery: whiff it and you are open.
- **Special** — a fireball / tidebolt projectile, 9 damage, 2.2 s cooldown.
  Watch the meter under each health bar: it lights up when the special is ready.
- **Block** — hold to cut any blow to 1 chip damage. Blocking faces your
  opponent; a hit from behind still lands.
- **Jump / Dash** — jump to clear a projectile, dash to close the gap fast.

Hits freeze the action for a frame (hitstop), sparks fly, the loser of a
round falls with a K.O. banner, and the winner screen names the champion.

## How to run

Serve `game/` with any static server and open `game/index.html`, for
example:

```sh
cd game && python3 -m http.server 8080
# open http://localhost:8080
```

Or open `game/index.html` directly from disk — the game loads nothing from
the network. Sound is synthesised live with the Web Audio API and starts
after the first keypress.

## Screenshots

`?demo=fight` drops straight into a mid-fight clash and `?demo=ko` shows the
winner screen — used only to take the screenshots in `screenshots/`.

## Testing

The game was play-tested in headless Chromium over the Chrome DevTools
Protocol: title → Enter → versus → round intro → fight, jab (5 damage),
heavy (11 damage), blocked jab (1 chip damage), special projectile, the
60-second timer counting down, a K.O. ending the round, the match ending at
2 rounds won, and Enter starting a rematch — with no console errors.

## Layout

- `main.ts` — the make.fun hand-in program (Node 22, stdlib only): copies
  `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `game/index.html` — the page shell.
- `game/css/style.css` — page chrome around the canvas.
- `game/js/main.js` — boot and frame loop.
- `game/js/game.js` — the match: title, versus, rounds, K.O., winner screen.
- `game/js/fighter.js` — fighters and the move list (reach, damage, recovery).
- `game/js/renderer.js` — vector fighters, health bars, timer, banners.
- `game/js/stage.js` — the torch-lit arena, drawn on canvas.
- `game/js/effects.js` — hit sparks, projectiles, floating damage text.
- `game/js/input.js` — one keyboard, two players.
- `game/js/audio.js` — synthesised sounds (Web Audio, no audio files).

## License

MIT — see [LICENSE](LICENSE).
