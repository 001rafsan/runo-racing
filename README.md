# RUNO Racing (গাড়ির রেস)

Seven 3D drives in the browser. Behind the menu a full-HD film of the chosen world plays while the world itself is built;
**Start** goes straight in, without a loading page.

| World | Machine | What happens there |
| --- | --- | --- |
| Dhaka | supercar | the airport road, the flyover, lake road, the metro line and the old town; a wet city from day to sunset; 2 laps of 5.6 km, 3 rivals |
| Japan | supercar | an old capital, a cedar tunnel, a long bridge, a red valley, a city; cherry trees; 2 laps of 5.6 km, 3 rivals |
| Italy | supercar | a lake pass at sunset, 8 km from gate to gate: tunnels, a high bridge, stone villages, the shore; 3 rivals |
| Inferno | supercar | a wet coast road at dusk under an erupting volcano: rockfall, a giant wave, a jump over lava, a collapsing tunnel; 2 laps, 3 rivals |
| Rally | rally car | rain forest, a red bridge, tea hills and a stony river; one lap of 5.6 km against the clock for a medal |
| Lake | open boat with an outboard | clear green water between wooded hills, buoy gates that refill the boost; 1 lap, 2 rivals |
| Formula | formula car | the RUNO Grand Prix: five red lights, 2.7 km with eight bends, slipstream and battery boost; 3 laps, 8 cars (6 on phones) |

The garage has four cars of different shape and character: Shark (all-round), Tiger (grip), Doyel (corners), Chitra (top speed).
They scratch and dent, spray water, leave tyre marks, and throw sparks along the walls. Weather and light change during the race.

Easy keeps the car on the road with you; Pro gives no help and faster rivals.

| | Computer | Phone |
| --- | --- | --- |
| Throttle / brake | ↑ ↓ or W S | automatic / button |
| Steering | ← → or A D | stick on the left |
| Boost, drift | Shift, Space | buttons |
| Camera (chase, driver's eye, bonnet, film) | C | tap the round gauge |
| Look back, back on the road, pause | B, R, P | |

A gamepad works too. The circuit, the teams, the cars and the names are invented; no real series, team, driver or track is used.

## How it is made

| File | What it does |
| --- | --- |
| `src/action.js` | which file runs which world, the menu's films and pictures |
| `src/vibe.js`, `src/motif.js`, `src/show.js`, `src/garage.js` | the menu in the game's own mood, its moving picture, the four cars' numbers |
| `src/ring.js` | Dhaka, Japan, Italy and the rally: controls, cameras, laps, order, zones, result |
| `src/rr/` | the picture engine of those four roads (from Strada); our circuits are in `src/rr/lands/ring-*.js` and `loop.js`, the road as numbers in `track.js` |
| `src/photo.js` | photo mode (camera button or `F`): free camera, saves an 8K, 4K or QHD JPEG; the Ultra setting |
| `src/wild.js` | the other wild drives: controls, cameras, events, order, result |
| `src/wroute.js`, `src/wdrive.js` | the roads as numbers; how the machines and rivals move (no graphics) |
| `src/wworld.js` with `wsky`, `wland`, `wwater`, `wflora`, `wset`, `wfx` | sky, land and wet road, mirror and waves, plants, buildings, volcano, lava, wave, spray |
| `src/wtown.js`, `src/wbody.js` | Dhaka, the Japanese and the Italian towns; the four car bodies, paint and damage |
| `src/wcar.js`, `src/wcabin.js`, `src/whud.js`, `src/wsound.js` | the cars and the boat, the cockpits, gauges, synthesised sound |
| `src/race.js` | the formula race: grid, lights, controls, cameras, order, lap times, radio, result |
| `src/drive.js` | how the cars move and how the rivals drive (no graphics) |
| `src/track.js` | the circuit as numbers: centre line, racing line, speeds, walls, kerbs (no graphics) |
| `src/circuit.js`, `src/scenery.js` | road, land and barriers; stands, pits, trees, start lights |
| `src/car.js`, `src/fleet.js` | the car model and liveries; drawing all cars together |
| `src/racefx.js`, `src/podium.js` | smoke, dust, sparks, tyre marks, racing line; the podium |
| `src/racehud.js`, `src/racesound.js`, `src/raceteam.js` | graphics, synthesised sound, teams and radio lines |
| `src/engine.js`, `src/board.js`, `src/play.js` | the table version used by the online rooms on the server |

## Credit

The look of Dhaka, Japan, Italy and the rally is built on **[Strada](https://github.com/Leonxlnx/Strada)** by Leonxlnx and the Strada contributors
(MIT, see [LICENSE-STRADA.txt](LICENSE-STRADA.txt)): the renderer, the scenery, the cars and their surfaces. The closed circuits, the race, the driving,
the rivals, the controls and the sound are ours. three.js is MIT, see [THREE-LICENSE.txt](THREE-LICENSE.txt).

The Inferno supercar starts from [Car Concept](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept)
(© Darmstadt Graphics Group GmbH, by Eric Chadwick, based on a CC0 model by Unity Fan), used under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes: logos removed, geometry reduced, new paint, lights and wheels.
The plants, rock, soil, mud and bark of the wild worlds are CC0 scans from [Poly Haven](https://polyhaven.com).

The other cars and buildings and all sounds are made for this game. Surfaces, sky and trees start from CC0 photographs and scans:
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
