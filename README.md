# Bangladesh train finder

**বাংলাদেশের কোন ট্রেন কোথায় যায়, কোথায় থামে, কবে বন্ধ, আর টিকিটে লেখা `F_BERTH` বা `SHOVAN` মানে কী, সব এক জায়গায়, সহজ বাংলায়।**

A free guide to Bangladesh Railway trains, in Bangla first and English second. Pick two stations on a map to see which trains connect them, where they stop, which day they are off, and what each ticket class means.

**[ওয়েবসাইট খুলুন / Open the website](https://intelqong.github.io/bangladesh-railway-seat-classes-3D/)** · [Ticket class guide](https://intelqong.github.io/bangladesh-railway-seat-classes-3D/classes.html)

![Dhaka to Khulna in the train finder: a tilted map with the route in red, next to a list of four trains](img/finder.jpg)

> This is an independent hobby project. It is not run by Bangladesh Railway and does not sell tickets. Check times and fares on the [official ticket site](https://eticket.railway.gov.bd/) before you travel.

## What it does

- **Search your way.** Tap stations on the map, type them in either script, or look up a train by name or number.
- **See the route.** Journeys are drawn along the real tracks on a map that tilts into 3D.
- **Know before you go.** Every train shows its times, all its stops, and its weekly off day in red.
- **Understand the ticket.** Each class code has a plain explanation. `S_CHAIR` and `SNIGDHA` also have a 3D coach to look around in.
- **Works on slow connections.** Search needs about 50 KB plus fonts. The map loads afterwards, and waits for a tap when data saver is on. Search still works if the map can't start.

## Ticket classes

| Code | বাংলা | Meaning |
|---|---|---|
| `SHULOV` | সুলভ | A plain bench, no AC |
| `SHOVAN` | শোভন | A shared padded bench, no AC |
| `S_CHAIR` | শোভন চেয়ার | Your own chair, no AC |
| `F_CHAIR` | প্রথম শ্রেণির চেয়ার | A wider chair, no AC |
| `F_SEAT` | প্রথম শ্রেণির আসন | A roomier seat, no AC |
| `F_BERTH` | প্রথম শ্রেণির বার্থ | A bed in a cabin, no AC |
| `SNIGDHA` | স্নিগ্ধা | Your own chair, with AC |
| `AC_S` | এসি সিট | A seat in an AC cabin |
| `AC_B` | এসি বার্থ | A bed in an AC cabin |

## What the data covers

224 trains and 409 stations, from a community timetable updated in October 2026.

- **Fares** are shown for six routes only. They come from news and travel guides and are not yet confirmed on the official site. Other trips say so instead of guessing.
- **Classes** are not listed for 50 trains, and other lists may be missing one.
- **Times** at eight stops contradict themselves in the source and are shown as unclear.
- **Journeys** are direct trains only, without changes.

## Run it locally

You need Python 3 for the local server, and Node.js 22.18 or newer to change the code.

```bash
git clone https://github.com/intelQong/bangladesh-railway-seat-classes-3D.git
cd bangladesh-railway-seat-classes-3D
python3 -m http.server
```

Open <http://localhost:8000>. To change the finder, edit `src/`, then:

```bash
npm install
npm test         # checks types, search rules and data
npm run build    # compiles src/ into js/
```

Commit `js/` together with `src/`: GitHub Pages serves the files as they are.

## Project layout

| Path | Contents |
|---|---|
| `index.html`, `src/map.ts` | The train finder |
| `src/trips.ts`, `src/trips.test.ts` | Search rules and their tests |
| `classes.html`, `app.js`, `coach.js` | The class guide and its 3D coaches |
| `data/rail.json`, `data/tracks.json` | Trains, stations and track shapes. Generated, so don't edit by hand |
| `data/fares.json`, `data/photos.json` | Fares and photos. Edited by hand |
| `tools/build_data.py` | Makes the generated files. Instructions are at the top |
| `vendor/` | MapLibre GL JS and Three.js |

## Contributing

Corrections are welcome, especially from people who ride these trains. [Open an issue](https://github.com/intelQong/bangladesh-railway-seat-classes-3D/issues) with the train number, what is wrong, and how you know.

**Fares.** Edit `data/fares.json`. Set `confirmed` to `true` and `checkedOn` to the date only after seeing the fare on the official ticket site. Name the source, and only add data you are allowed to share.

**Photos.** Send only pictures you took yourself, and avoid faces. Put the file in `photos/` and add an entry to `data/photos.json`. It stays hidden unless `permission` is `true` and `file`, `credit` and `permissionNote` are filled in:

```json
{
  "class": "SNIGDHA",
  "train": "Suborno Express",
  "date": "2026-12-30",
  "file": "photos/snigdha-suborno-1.jpg",
  "credit": "Name the person wants shown",
  "permission": true,
  "permissionNote": "Said yes by message on December 30, 2026"
}
```

## Roadmap

- [ ] Fares for all trains, once the data owner gives written permission
- [ ] Real photos of every class
- [ ] 3D cabins for `AC_S` and `AC_B`

## Credits

- Timetable: [bd-railway-data](https://github.com/hussain-ahmed2/bd-railway-data) by Hussain Ahmed
- Tracks and station positions: [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors
- Map: [MapLibre GL JS](https://maplibre.org/), [OpenFreeMap](https://openfreemap.org/) and [OpenMapTiles](https://openmaptiles.org/)
- 3D coaches: [Three.js](https://threejs.org/)
- Class details: [Seat 61](https://www.seat61.com/Bangladesh.htm) and [Railway Tickets BD](https://railwayticketsbd.com/bangladesh-railway-seat-information/)
- Fares: [Prothom Alo](https://en.prothomalo.com/bangladesh/5nmvkt098y) and [UnseenBD](https://unseenbd.com/en/train/suborno-express-702)

## License

Free for noncommercial use. **Commercial use needs written permission:** [open an issue](https://github.com/intelQong/bangladesh-railway-seat-classes-3D/issues) to ask.

| Part | License |
|---|---|
| Code | [PolyForm Noncommercial 1.0.0](LICENSE.md) |
| Original text and images | [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) |
| Timetable data | [MIT](data/bd-railway-data-LICENSE.txt), Hussain Ahmed |
| Tracks and positions from OpenStreetMap | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) |
| MapLibre GL JS | [BSD 3-Clause](vendor/maplibre-LICENSE.txt) |
| Three.js | [MIT](vendor/three-LICENSE.txt) |

The noncommercial terms cover only this project's own work. The other parts keep their own licenses.
