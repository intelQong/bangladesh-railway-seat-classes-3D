[বাংলা](README.md) · **English**

# Bangladesh train finder

Which train goes where, where it stops, which day it is off, what it costs, and what `F_BERTH` or `SHOVAN` on a ticket means.

**[Open the website](https://intelqong.github.io/bangladesh-railway-seat-classes-3D/)** · [Ticket class guide](https://intelqong.github.io/bangladesh-railway-seat-classes-3D/classes.html)

![The route from Dhaka to Khulna on the map](img/finder.jpg)

> An independent project. It is not run by Bangladesh Railway and does not sell tickets. Check the [official ticket site](https://eticket.railway.gov.bd/) before you travel.

## Features

- Search by tapping the map, typing a name in Bangla or English, or by train number
- Routes drawn along the real tracks on a 3D map
- Times, every stop, and the weekly off day, corrected on December 25, 2026
- A fare button that opens the official ticket site with your trip filled in
- Each class explained in plain words, compared and priced
- A 3D look inside all nine classes (drawn, with estimated sizes)

## Ticket classes

| Code | Name | What you get | AC |
|---|---|---|---|
| `SHULOV` | সুলভ | A wooden bench | No |
| `SHOVAN` | শোভন | A flat bench | No |
| `S_CHAIR` | শোভন চেয়ার | Your own chair | No |
| `F_CHAIR` | প্রথম শ্রেণির চেয়ার | A wider chair | No |
| `F_SEAT` | প্রথম শ্রেণির আসন | A seat in a cabin for 6, by day | No |
| `F_BERTH` | প্রথম শ্রেণির বার্থ | A bed in the same cabin at night, 4 beds | No |
| `SNIGDHA` | স্নিগ্ধা | Your own chair | Yes |
| `AC_S` | এসি সিট | A seat in a cabin, by day | Yes |
| `AC_B` | এসি বার্থ | A bed in a cabin, at night | Yes |

## Fares

Worked out from the railway's rate: Tk 0.39 per km × the class rate, plus 15% VAT on first class and AC, and Tk 50 bedding for a berth. Prices are matched to the December 2026 e-ticket fares published by Smart Route BD and cover 618 station pairs. Trips between two middle stops show an approximate fare, marked ≈.

## Run it locally

```bash
git clone https://github.com/intelQong/bangladesh-railway-seat-classes-3D.git
cd bangladesh-railway-seat-classes-3D
python3 -m http.server   # http://localhost:8000

npm install              # Node.js 22.18+
npm test
npm run build            # src/ → js/
```

`data/rail.json` and `data/tracks.json` are made by `tools/build_data.py`. The fare rule is in `src/trips.ts`.

## Contributing

Found a mistake, or have your own photo of a coach? [Open an issue](https://github.com/intelQong/bangladesh-railway-seat-classes-3D/issues).

## Credits

- [bd-railway-data](https://github.com/hussain-ahmed2/bd-railway-data), Hussain Ahmed (MIT)
- [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (ODbL), [OpenFreeMap](https://openfreemap.org/), [OpenMapTiles](https://openmaptiles.org/)
- [MapLibre GL JS](https://maplibre.org/), [Three.js](https://threejs.org/)
- [Smart Route BD](https://smartroutebd.com/): Bangladesh Railway e-ticket fares
- [Bangladesh Railway](https://railway.gov.bd/), [Prothom Alo](https://www.prothomalo.com/bangladesh/district/almeh2358j), [UnseenBD](https://unseenbd.com/en/train/suborno-express-702)
- [Seat 61](https://www.seat61.com/Bangladesh.htm), [Railway Tickets BD](https://railwayticketsbd.com/bangladesh-railway-seat-information/)

## License

Free for noncommercial use. **Commercial use needs written permission.** Code: [PolyForm Noncommercial 1.0.0](LICENSE.md). Text and images: [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Third-party data and libraries keep their own licenses.
