# Fog Ridge Kart — 山海雾岭夜赛

A complete, original kart racer for the browser: three laps of a
lantern-lit ink-wash mountain ridge at night, against five rivals.
Drift through the hairpins to charge your boost, drive through the
符 talisman boxes, and spend what you draw — 风 Wind Boost, 护 Jade
Shield, 雾 Ridge Fog over everyone ahead, or a 墨 Ink Slick dropped
behind you — to cross the lantern gate first.

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/shisenrui-cpu/fog-ridge-kart/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/shisenrui-cpu/fog-ridge-kart/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

## The race

- **6 karts, 3 laps** — staggered grid start under the lantern gate,
  live standings tower, lap counter, race clock and best lap.
- **Drift boost** — hold Space while steering through a corner to
  charge, release for a flame-spitting burst. Longer drift, longer boost.
- **符 talismans** — rows of floating paper charms on the racing line.
  Racers further back draw stronger talismans, so comebacks are real:
  fog slows everyone ahead, an ink slick spins a kart exactly once,
  a jade shield blocks one hit.
- **Rivals with lines** — five AI drivers with distinct colours, pace
  and cornering habits, mild rubber-banding, and talismans of their own.
- **Minimap, speedometer, drift meter** — everything readable at speed.

## Controls

- W A S D / Arrow keys drive
- Space (hold, with steering) drift · release to boost
- E use talisman · R restart · Enter start / race again
- Click also starts

## Run it

Static files, no build step, no network requests, no assets: open
`game/index.html` in a desktop browser, or serve the folder with any
static HTTP server. `?demo=race` and `?demo=finish` stage the live-race
and results moments used for the screenshots.

## Layout

- `game/index.html` — the stage
- `game/src/track.js` — the ridge circuit, lanterns and scenery scatter
- `game/src/karts.js` — kart physics, drift boost and the AI drivers
- `game/src/items.js` — 符 talisman boxes, effects and ink slicks
- `game/src/render.js` — ink-wash night rendering, HUD and screens
- `game/src/audio.js` — synthesized engine and chimes
- `game/src/main.js` — race states, input and the main loop
- `main.ts` — hands `game/` and `screenshots/` to the output directory
