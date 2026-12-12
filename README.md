# MOSSLIGHT ATLAS — a cartographer's maze expedition

![make.fun](https://make.fun/badge/best-maze-game-20261212-1200.svg)
![rank](https://make.fun/badge/best-maze-game-20261212-1200/kuroro0125/makefun-maze-game/rank.svg)
![reward](https://make.fun/badge/best-maze-game-20261212-1200/kuroro0125/makefun-maze-game/reward.svg)

Entered in [Make the best maze game](https://make.fun/bounty/best-maze-game-20261212-1200) on [make.fun](https://make.fun).

**Scope inventory:** 16 campaign stages across 4 biomes (hedge garden, stone ruin,
neon circuit, ice cavern) plus Endless Depths and a Daily Maze; 3 maze generators
(backtracker / Prim / Kruskal) with braiding, keys and barred doors, patrolling
wardens with vision cones, 8 relic kinds hidden at dead ends, teleport pads, fog
stages with a lantern radius, an explored-only atlas minimap, live score / timer /
steps-vs-par HUD, star ratings, a stage map, a records ledger, 18 achievements,
6 relic-funded upgrades, best-run ghost replay, saved progression in localStorage,
procedural WebAudio sound, keyboard + mouse + touch controls, and a live
auto-solving demo maze behind the title screen.

You are the cartographer. Every maze is unmapped: the atlas fills in as you walk,
relics wait in the dead ends the maze wants you to regret, and the wardens walk
their patrols whether you watch them or not. Beat par, keep your lantern lit, and
bring the map home.

## Play

Open `game/index.html` in a desktop browser (or serve the folder:
`node serve.ts`, then visit the printed address). No network, no assets —
everything is drawn and sounded procedurally.

- Arrow keys / WASD — walk (input is buffered, turns queue at junctions)
- X — drop an ink marker at your cell (16 per stage, saved in the atlas)
- Mouse — menus, stage map, upgrades; touch swipe and on-screen pad also work
- R — restart stage · M — mute · Esc — back

## Layout

- `game/` — the playable game: `index.html`, `css/`, and `js/` split one job per
  file (`core/`, `gen/`, `ai/`, `content/`, `render/`, `ui/`, `audio/`, `fx/`)
- `main.ts` — hand-in program: copies `game/` + `screenshots/` out and writes
  `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — real renders of the game's own `?shot=` scenes
- `?shot=title|play|map|clear|records` and `?selftest=1` are built-in hooks

MIT licensed. Original art, names, and sounds; no commercial game copied.
