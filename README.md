# Twin Worlds — Spot the Difference

A complete, original spot-the-difference browser game. Two near-identical
pictures sit side by side; click either picture where they differ. Found
differences get circled on both boards, and the HUD always shows how many
differences are left.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server). No network, no build step, no dependencies.

- 6 procedurally drawn levels (Sunny Meadow, Seaside Day, Autumn Village,
  Pine Forest, Balloon Festival, Starry Night Town)
  with rising difference counts and sneakier changes
- Timer, score with combo bonuses, wrong-click penalties, 3 hints per level
- Synthesized WebAudio sound effects, keyboard shortcuts (H hint, R restart,
  1–6 jump to a level), responsive layout

## Layout

- `game/` — the static game (`index.html`, `css/style.css`, `js/` split by job:
  `rng.js`, `audio.js`, `scenes.js`, `game.js`)
- `screenshots/` — real renders of the game
- `main.ts` — hand-in program: copies `game/` and `screenshots/` to the output
  directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `vendor/makefun-game.ts` — make.fun's library, copied unchanged from the kit

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed; see `LICENSE`.

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400) [![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/a11241013/spot-the-difference-game/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400) [![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/a11241013/spot-the-difference-game/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
