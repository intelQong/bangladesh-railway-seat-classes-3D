[বাংলা](README.md) · **English**

# Bangladesh train finder: schedule, stops and fares

Find train times, stops, weekly off days and ticket fares between two stations in Bangladesh, and see what `SNIGDHA`, `S_CHAIR` or `F_BERTH` on a ticket means. In Bangla and English.

**[Find a train](https://intelqong.github.io/bangladesh-railway-seat-classes-3D/)** · **[See the ticket classes](https://intelqong.github.io/bangladesh-railway-seat-classes-3D/classes.html)**

<p>
<img src="img/map.jpg" width="100%" alt="The train route from Dhaka to Chattogram on the map, with Bangla station names">
<img src="img/fares-en.png" width="49%" alt="Parabat Express from Dhaka to Sylhet: times, off day, the fare for each class and the fare button">
<img src="img/stops-en.png" width="49%" alt="Every stop of the Parabat Express with its time">
</p>

> An independent project. It is not run by Bangladesh Railway and does not sell tickets. Check the [official ticket site](https://eticket.railway.gov.bd/) before you travel.

## What it does

- **Search:** tap two stations on the map, type them in Bangla or English, or enter a train's name or number
- **Map:** the route drawn along the real tracks, in 3D
- **Timetable:** times, every stop and the weekly off day for 246 trains and 428 stations
- **Fares:** a price for each class where we have one
- **Fare button:** opens the official ticket site with your stations, the next running day and a class filled in. You need to be signed in there
- **Ticket classes:** all nine in plain words, compared, with a 3D look inside

## What the ticket classes mean

The pictures are drawings with estimated sizes. Your coach may look different.

| | | |
|---|---|---|
| ![Inside SHULOV](img/shulov.jpg)<br>**`SHULOV`** সুলভ<br>A wooden bench. No AC | ![Inside SHOVAN](img/shovan.jpg)<br>**`SHOVAN`** শোভন<br>A flat bench. No AC | ![Inside S_CHAIR](img/s-chair.jpg)<br>**`S_CHAIR`** শোভন চেয়ার<br>Your own chair. No AC |
| ![Inside F_CHAIR](img/f-chair.jpg)<br>**`F_CHAIR`** প্রথম শ্রেণির চেয়ার<br>A wider chair. No AC | ![Inside F_SEAT](img/f-seat.jpg)<br>**`F_SEAT`** প্রথম শ্রেণির আসন<br>A seat in a cabin for 6, by day. No AC | ![Inside F_BERTH](img/f-berth.jpg)<br>**`F_BERTH`** প্রথম শ্রেণির বার্থ<br>A bed in the same cabin at night, 4 beds. No AC |
| ![Inside SNIGDHA](img/snigdha.jpg)<br>**`SNIGDHA`** স্নিগ্ধা<br>Your own chair. **AC** | ![Inside AC_S](img/ac-s.jpg)<br>**`AC_S`** এসি সিট<br>A seat in a cabin, by day. **AC** | ![Inside AC_B](img/ac-b.jpg)<br>**`AC_B`** এসি বার্থ<br>A bed in a cabin, at night. **AC** |

## How far you can trust the data

- **Trains:** corrected on December 25, 2026. Timetables change, and a time we are not sure of says "time unclear". Four suspended trains, 825 to 828, say "Not running for now".
- **Fares:** worked out from the railway's rate, Tk 0.39 per km × the class rate, plus 15% VAT on first class and AC, and Tk 50 bedding for a berth. They are matched to the December 2026 e-ticket fares published by Smart Route BD, for 618 station pairs.
- **≈ before a price:** an approximate fare for a trip between two middle stops.
- **No price:** we have no confirmed fare, as for the newest trains. Use the fare button.

## Run it locally

```bash
git clone https://github.com/intelQong/bangladesh-railway-seat-classes-3D.git
cd bangladesh-railway-seat-classes-3D
python3 -m http.server   # http://localhost:8000

npm install              # Node.js 22.18+
npm test
npm run build            # src/ → js/
```

| Where | What |
|---|---|
| `index.html`, `src/map.ts` | The finder and its map |
| `src/trips.ts` | Search, fares and the ticket site link |
| `classes.html`, `app.js`, `coach.js` | The class guide and its 3D coaches |
| `data/` | Trains, tracks and fares |

`tools/build_data.py` made the first version of `data/rail.json` and `data/tracks.json`. Running it again undoes the corrections of December 25, 2026.

## Contributing

Found a wrong time or fare, or have your own photo of a coach? [Open an issue](https://github.com/intelQong/bangladesh-railway-seat-classes-3D/issues).

## Credits

- [bd-railway-data](https://github.com/hussain-ahmed2/bd-railway-data), Hussain Ahmed (MIT)
- [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (ODbL), [OpenFreeMap](https://openfreemap.org/), [OpenMapTiles](https://openmaptiles.org/)
- [MapLibre GL JS](https://maplibre.org/), [Three.js](https://threejs.org/), [Octicons](https://github.com/primer/octicons)
- [Smart Route BD](https://smartroutebd.com/): Bangladesh Railway e-ticket fares
- [Bangladesh Railway](https://railway.gov.bd/), [Prothom Alo](https://www.prothomalo.com/bangladesh/district/almeh2358j), [UnseenBD](https://unseenbd.com/en/train/suborno-express-702)
- [Seat 61](https://www.seat61.com/Bangladesh.htm), [Railway Tickets BD](https://railwayticketsbd.com/bangladesh-railway-seat-information/)

## License

Free for noncommercial use. **Commercial use needs written permission.** Code: [PolyForm Noncommercial 1.0.0](LICENSE.md). Text and images: [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Third-party data and libraries keep their own licenses.
