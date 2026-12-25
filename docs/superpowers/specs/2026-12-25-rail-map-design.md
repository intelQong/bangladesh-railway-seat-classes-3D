# Train finder map: design

Approved in conversation on December 25, 2026.

## Why
Booking a train in Bangladesh is hard for many people: they don't know which trains connect two places, and the ticket codes (F_BERTH, SHOVAN, S_CHAIR) explain nothing. This page answers "which train, when, and what does that class mean", in Bangla and English. It does not sell tickets.

## Goals
- Pick From and To on a map or by typing in either script, or look up one train by name or number.
- Draw the journey along the real track on a tilted map.
- Show times, off day, stops, and a plain meaning for each class, linked to the existing class guide.
- Show a fare only where we have one we may publish, with its source and status.

## Not goals
- Selling tickets, seats left, live train position, journeys with a change of train.
- Any call from the page to a fare or ticket service.

## Must not happen
- A guess shown as a fact. Missing fares and unclear classes are labelled as such.
- Private research notes or keys in this public repository.

## Approaches
| Way | Trade-off |
|---|---|
| **MapLibre + OpenFreeMap (picked)** | Open source, no key, tilts into 3D. About 1.6 MB unpacked, so it lives on its own page |
| Leaflet | Lighter, but flat |
| Own map in Three.js | Full control, but streets, labels and zoom would all be ours to build |

## Shape
- `index.html` + `src/map.ts`: the finder, Bangla first. TypeScript is compiled by `tsc` into `js/`, which is committed so GitHub Pages can serve it. The old page moves to `classes.html`.
- `src/trips.ts`: search rules with no page code, tested by `src/trips.test.ts`.
- `data/rail.json`: stations, trains, stops. `data/tracks.json`: track shape for each pair of neighbouring stops.
- `tools/build_data.py` makes both files and stops if a check fails. After editing `src/`, run `npm run build` and `npm test`.
- Everything is static. The list still works when the map can't start.

## Weight
- Search, train list and text work before the map starts: under 150 KB compressed, fonts not counted.
- The map library and `tracks.json` load after that. With data saver or a 2G connection they wait for a tap.
- No framework, no package install, one library for the map and the existing one for the coaches, never on the same page.

## Data
| Data | Source | Licence |
|---|---|---|
| Trains, stops, times, off days, classes | hussain-ahmed2/bd-railway-data, the `extracted` timetable | MIT |
| Tracks, station position fixes | OpenStreetMap | ODbL |
| Fares | the six routes already in `data/fares.json` | newspaper and guide reports |

Two timetables in the first source disagree. The `extracted` one is used because it matched an independent check (Parabat 709: 06:30, off Monday). That project's fares are out of date and its photos have no clear owner, so neither is used.

## Rules
- No travel date: this is a guide, not a booking site. Each train shows "Runs every day" or its off day in red. The timetable counts off days at the first station, so for someone boarding after midnight the page shows the next day.
- "First" in the source does not say seat or berth, so the page says so.
- MapLibre doesn't join Bangla letters correctly, so station names are drawn by the browser instead of by the map.

## Later
Fares for all trains, once the owner of that data gives written permission. Then the README is rewritten.
