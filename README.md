# Emberwick Vale Courier — 1 open valley, 8 landmarks, 6 quests, walk + drive cart, minimap route

[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/Kazutor/open-world-20261224/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/Kazutor/open-world-20261224/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

Entry for the make.fun bounty [best-open-world-game-20261224-0000](https://make.fun/bounty/best-open-world-game-20261224-0000).

A complete original open-world courier game: one 3200×2400 valley you cross on
foot and by delivery cart — Emberwick Market, Clocktower Square, Willow Mill,
Stonebridge over the river, Pinewatch Tower, Sunflower Farm, Crystal Falls and
Beacon Hill, all named on screen and on the map. Every pixel is drawn in code
on a 1280×720 canvas; no external assets, no network requests.

## The world

- **A map that matches the world** — start screen shows the full labelled map
  of Emberwick Vale; in game a minimap (top-right) tracks you, your cart, the
  quest star and the **gold route** by road to your next task.
- **A character and a vehicle** — you, the courier (red "YOU · COURIER"
  marker, parcel on your back), walk with WASD/arrows or click-to-move, and
  press **E** beside the teal delivery cart to drive it (faster on roads,
  dust off them, puttering synthesized engine).
- **A route** — a shortest-path gold line over the 12-node road graph, drawn
  in the world and on the minimap, with distance in metres in the quest
  banner and an edge arrow when the goal is off-screen.
- **8 landmarks** — market stalls with striped awnings and festival bunting,
  a clocktower with a moving clock, a windmill with turning sails, a stone
  bridge (the only river crossing), a pine lookout tower, a red barn with
  sunflowers and silo, a waterfall with rainbow and crystals, and a striped
  beacon whose beam sweeps the vale once lit. Discovering each scores +25.
- **A task** — a 6-quest chain criss-crossing the valley: pick up parcels,
  deliver to the mill, collect lantern oil at the farm, light Beacon Hill,
  fetch a festival crystal from the falls, return to Clocktower Square for
  the festival-complete screen with time, coins and score.
- **A living valley** — 10 named villagers wandering the plaza, grazing
  sheep, birds, drifting cloud shadows, crop fields, a sparkling river,
  collisions with houses/trees/water, pause (P), mute (M), restart (R), and
  synthesized WebAudio chimes, fanfares and birdsong.

Controls: WASD / arrow keys walk & drive, E enter/exit cart, SHIFT hurry,
click (or click the minimap) to go there, ENTER starts, P pause, M mute,
R restart.

## Run it

- Play: serve `game/` with any static server, or `node serve.ts` then open
  http://localhost:8080. No build step, no network requests, no external assets.
- Hand in: `MAKEFUN_OUTPUT_DIR=out node main.ts` writes `out/dossier.json`
  plus copies of `game/` and `screenshots/`.

## Layout

- `game/index.html` + `game/src/{config,world,render,audio,main}.js` — the
  game (config = valley/landmarks/quests, world = simulation + route finding,
  render = all code-drawn art, HUD, minimap and screens).
- `screenshots/` — 4 real renders (cover, start map, driving play, festival
  end), deterministic via `?shot=`.
- `main.ts` / `serve.ts` — hand-in program and local static server (Node 22).
- `vendor/makefun-game.ts` — copied unchanged from the competition kit.
