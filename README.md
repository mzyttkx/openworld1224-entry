[![make.fun](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/mzyttkx/openworld1224-entry/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/mzyttkx/openworld1224-entry/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

# Lanternwild — The Sunken Vale

Original open world game for make.fun `best-open-world-game-20261224-0000`
($175, deadline 2026-12-27 08:00 CST). One continuous world, 3600×2600,
that you cross however you like: on foot, on Bramble the mare, or by the
ferry skiff across Mirror Lake. Lantern Village sits at its heart, with
Pinewood Deep to the west, the Sunken Ruins in the southern marsh, Ember
Dunes to the south-east, Veil Falls in the north hills and snow-capped
Sunspire Peak — and its cold Beacon — in the north-east. Roads join every
landmark, and the gold dashed quest route, the minimap and the full map
are all painted from the same terrain, so the map always matches the
ground under your feet.

The story is five quests: speak with Elder Mira, gather five lantern
shards (24 are scattered across the Vale), drive the thorn wolves out of
Pinewood Deep, ride or sail east to the Sunspire Shrine, then climb past
the Beacon Warden and relight the Beacon of First Light. Along the way:
six villagers with their own counsel, five shrines to light for
fast-travel, moon herbs and tonics, treasure chests, dune jackals and
marsh lurkers, levels and experience, a six-minute day cycle with dawn,
dusk and lantern-lit nights, and weather that turns between clear skies,
rain and lake fog. Terrain matters — roads are fast, marsh and snow drag,
and Mirror Lake is a wall until you board the skiff.

## Play

- Move: `WASD` / arrow keys, or hold the mouse to steer. `Shift` sprints.
- `E`: talk, ride Bramble, board/dock the skiff, light a shrine, light the Beacon.
- Sword: `Space`, `F`, or click toward a foe. `Q` drinks a tonic.
- `M` / `Tab`: full map — click a lit shrine to fast-travel.
- `P` / `Esc`: pause. `N`: sound on/off. `R` on the pause/end screens restarts.

## Build / hand-in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `$MAKEFUN_OUTPUT_DIR` and builds `dossier.json` via the
kit's unchanged `vendor/makefun-game.ts`. The game is plain static files
split by job — `game/src/config.js` (landmarks, roads, quests, villagers),
`world.js` (seeded terrain painting, props, pickups), `entities.js`
(player, mare, skiff, creatures, quest rules), `render.js` (world,
characters, weather and light), `hud.js` (HUD, minimap, full map,
screens), `audio.js` (synthesised WebAudio, no assets), `input.js`,
`shots.js`, `main.js` — and plays offline with no network request.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
node serve.ts   # http://localhost:8080
```

## Screenshots

`shots.json` poses real game states for the maker's browser screenshots:
`?shot=cover` (riding Bramble on the east road, quest route and minimap),
`?shot=map` (the full named map), `?shot=quest` (dusk wolf fight in
Pinewood Deep), `?shot=summit` (dawn on Sunspire Peak, Beacon lit),
saved as `screenshots/1-cover.jpg`, `2-map.jpg`, `3-quest.jpg`,
`4-summit.jpg`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)</sub>
