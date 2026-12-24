# BELLWEATHER — ring a bell, change the weather, reroute the island

![](https://make.fun/badge/best-open-world-game-20261224-0000.svg)
![](https://make.fun/badge/best-open-world-game-20261224-0000/muhamadyusufseptian6-lab/makefun-best-open-world-game-20261224-0000/rank.svg)
![](https://make.fun/badge/best-open-world-game-20261224-0000/muhamadyusufseptian6-lab/makefun-best-open-world-game-20261224-0000/reward.svg)

Bounty: [Make the best open world game on make.fun](https://make.fun/bounty/best-open-world-game-20261224-0000)

An open-world courier game for desktop browser, played with keyboard and
mouse from static files with no network request. You are the island courier
of Bellweather Isle: **3 districts, 12 named landmarks, 9 chained parcel
runs, 4 weathers, 18 islanders, 24 storm shards** — crossed on foot or by
drift-cart.

The twist: three district bells control the sky. Ring one and the weather
turns — rain floods the low road so your route line reroutes high, wind
gives the drift-cart +35% top speed, fog lights the landmark beacons, sun
makes storm shards sparkle. Ringing also buys +10 seconds on a live run,
so the fastest route is sometimes through a bell tower.

## Play

Open `game/index.html` in a desktop browser, or:

```sh
node serve.ts   # then visit http://localhost:8080
```

- **WASD / arrows** — move (on foot or steering the cart)
- **Mouse click** — drop a route pin; the gold line is the island-approved way
- **E** — talk to an islander / ring a weather bell
- **F** — hop in or out of the drift-cart
- **SHIFT** — sprint on foot, drift in the cart
- **M** — full island map (click it to set a route pin)
- **R** — new day · **P** — pause

Deliver all nine parcels, meet the islanders, find the 24 storm shards,
and the Sunwheel turns for you.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
vendored kit library in `vendor/makefun-game.ts`.

Source layout: `game/src/config.js` (island data), `world.js` (seeded
dressing), `path.js` (route A*), `weather.js` (bells and skies),
`missions.js` (nine runs), `render.js` (world), `hud.js` (panels, minimap,
map), `input.js`, `audio.js` (synth), `main.js` (loop and poses).

---

Built for make.fun. Referral: 515temp1
