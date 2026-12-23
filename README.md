# RUNO Grand Prix (গাড়ির রেস)

A 3D formula race in the browser: eight cars (six on phones), one player against the computer, with the RUNO menu around it.

- **Start:** five red lights come on one by one; go when they all go out. Holding the throttle early only spins the wheels.
- **Driving:** tyres with a grip limit, wings that press the car down at speed, weight moving under braking, eight gears
  (automatic, or your own with M, Q and E), slipstream behind other cars, and a battery boost that charges under braking.
- **Track:** 2.7 km with eight named bends, kerbs, painted run-off, gravel and grass, each with its own grip.
- **Views:** chase, far, roof and driver's eye with a working steering wheel; trackside cameras after the flag, then the podium.
- **Levels:** easy (brakes and steering help, full racing line), middle (line in braking zones), hard (no help).
  Classic: 3 laps. Quick: 2 laps.

| | Computer | Phone |
| --- | --- | --- |
| Throttle / brake | ↑ ↓ or W S | automatic / button |
| Steering | ← → or A D | stick on the left |
| Boost | Shift or Space | button |
| Camera, look back, back on track, pause | C, B, R, P | button for the camera |

A gamepad works too. The circuit, the teams, the cars and the names are invented; no real series, team, driver or track is used.

## How it is made

| File | What it does |
| --- | --- |
| `src/race.js` | the race: grid, lights, controls, cameras, order, lap times, radio, result |
| `src/drive.js` | how the cars move and how the rivals drive (no graphics) |
| `src/track.js` | the circuit as numbers: centre line, racing line, speeds, walls, kerbs (no graphics) |
| `src/circuit.js`, `src/scenery.js` | road, land and barriers; stands, pits, trees, start lights |
| `src/car.js`, `src/fleet.js` | the car model and liveries; drawing all cars together |
| `src/racefx.js`, `src/podium.js` | smoke, dust, sparks, tyre marks, racing line; the podium |
| `src/racehud.js`, `src/racesound.js`, `src/raceteam.js` | graphics, synthesised sound, teams and radio lines |
| `src/engine.js`, `src/board.js`, `src/play.js` | the table version used by the online rooms on the server |

Cars, buildings, people and all sounds are made for this game. Surfaces, sky and trees start from CC0 photographs and scans:
[asphalt_track](https://polyhaven.com/a/asphalt_track), [gravel_floor](https://polyhaven.com/a/gravel_floor),
[kloofendal_48d_partly_cloudy_puresky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky),
[island_tree_01](https://polyhaven.com/a/island_tree_01), [island_tree_02](https://polyhaven.com/a/island_tree_02),
[tree_small_02](https://polyhaven.com/a/tree_small_02), [fir_sapling_medium](https://polyhaven.com/a/fir_sapling_medium) (Poly Haven)
and [Grass004](https://ambientcg.com/a/Grass004) (ambientCG).

Play: https://001rafsan.github.io/runo-racing/

```
npm install
npm run dev
npm test
npm run deploy
```
