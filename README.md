# Season's Bounty

[![Make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/mekzibnn/best-gardening-game-20261201-2200-v1/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/mekzibnn/best-gardening-game-20261201-2200-v1/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

A complete little gardening game for the make.fun **best-gardening-game-20261201-2200** bounty. Pip the gardener tends 12 beds through four seasons and 28 days: hoe the wild beds, plant seeds, water them every day, and harvest each crop in its bonus season for double pay.

## How to play

- **Hoe [1]** — till wild beds, clear wilted crops.
- **Plant [2]** — sow the selected seed in a tilled bed.
- **Water [3]** — soak the soil; wet soil grows, dry soil wilts after two days.
- **Harvest [4]** — pick crops marked READY.
- **Feed [5]** — fertilize a bed (crops grow twice as fast for 3 days); click the tool again to buy a bag for 5 coins.
- **SPACE** ends the day. **M** mutes. **R** restarts at the end screen.

Six crops pay off on different schedules: Radish (2 days), Lettuce (3), Strawberry (4, Spring x2), Tomato (5, Summer x2), Pumpkin (7, Autumn x2), Cabbage (4, Winter x2). Winter slows every crop except cabbage by a day. Reach **150 coins by the end of Day 28** to win the year.

## Run it

Serve `game/` with any static server and open `index.html` in desktop Chrome:

```sh
cd game && python3 -m http.server 8080
```

No build step, no network requests, no external assets — vanilla JavaScript, canvas and WebAudio only.

## Screenshots

`?scene=cover|planting|growth|harvest` stages the garden for each shot; `?selftest=1` runs a scripted playthrough in the browser and reports the result.

## Entry

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with `buildDossier` from `vendor/makefun-game.ts` (the kit's copy, unchanged).
