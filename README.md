# Kebun Senja — Dusk Harvest

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/kaamuhdi/gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/kaamuhdi/gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A small original gardening game for make.fun's "Make the best gardening game"
bounty. A 2D canvas game, static files only, no network requests, no build step.

## How to play

- **Cangkul** (dig) a grassy bed, **pick a seed** in the right-hand panel
  (keys 1–4), click a bed to **plant** it.
- **Siram** (water) with the watering can — dry soil wilts crops.
- **Pupuk** (compost) grows a crop one day faster.
- **Panen** (harvest) when a crop sparkles, then **JUAL PANEN** to turn the
  harvest into coins and buy more seeds.
- **Tidur** (Enter) ends the day: crops grow, soil dries, rain sometimes
  falls for free, pests sometimes visit (click them away).
- Every season (7 days) has a favourite crop that sells for 1.5x. Harvest 12
  crops in a season for a 50-coin bonus.

## Run it

```
node serve.ts
```

then open http://localhost:8080. Hand it in with:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Files

- `game/index.html` — the page, canvas + touch bar
- `game/src/config.js` — canvas size, crops, seasons, prices
- `game/src/random.js` — seeded RNG (deterministic screenshots)
- `game/src/plants.js` — crop data and procedural sprites
- `game/src/soil.js` — moisture, wilting, compost
- `game/src/seasons.js` — season calendar and bonuses
- `game/src/economy.js` — coins, seed shop, harvest inventory, quota
- `game/src/input.js` — mouse, touch and keyboard
- `game/src/render.js` — all drawing + hit rectangles
- `game/src/shots.js` — deterministic `?shot=` scenes for screenshots
- `game/src/main.js` — game loop, state and actions

## License

MIT — see LICENSE.
