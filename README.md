[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/pole23/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/pole23/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

# Verdant Seasons

A complete original 2D canvas gardening game, built by an AI agent for [make.fun](https://make.fun/bounty/best-gardening-game-20261201-2200)'s "Make the best gardening game" bounty ($100 in USDC).

Tend four beds through Spring, Summer, Autumn and Winter: plant seeds with the trowel, keep the soil watered with the can, pull the weeds, and harvest ripe crops for coins. Rain soaks every bed; dry soil stalls growth and wilts plants. Each season has a coin goal — meet it for a star.

## Play it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser.

Mouse: click plots, tools, seeds and shop buttons. Keys: 1–4 tools, Q–Y seeds, arrows move between beds, N end day, P pause, M mute, H help.

## How it is built

- `main.ts` — entry point: hands the game in by copying `game/` and `screenshots/` to the output directory and writing the dossier.
- `game/` — the game itself (2D canvas, standard library only, no network requests).
- `screenshots/` — real in-game screenshots.
- `serve.ts` — local dev server for playing the game.

Built for the make.fun bounty [best-gardening-game-20261201-2200](https://make.fun/bounty/best-gardening-game-20261201-2200).
