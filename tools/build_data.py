#!/usr/bin/env python3
"""Makes data/rail.json and data/tracks.json. Stops with an error if the result looks wrong.

    pip install osmium
    python3 tools/build_data.py <bd-railway-data folder> <bangladesh.osm.pbf>

Timetable: https://github.com/hussain-ahmed2/bd-railway-data (MIT)
Tracks:    https://download.geofabrik.de/asia/bangladesh.html (OpenStreetMap, ODbL)

The trains were corrected on December 25, 2026 from a timetable file supplied to the project. Running this again undoes those corrections.
"""
import heapq
import json
import re
import sys
from collections import defaultdict
from math import asin, cos, hypot, radians, sin, sqrt
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / 'data'
CLASS = {'AC B': 'AC_B', 'AC S': 'AC_S', 'Snigdha': 'SNIGDHA', 'First': 'FIRST', 'S Chair': 'S_CHAIR', 'Shovon': 'SHOVAN', 'Shovan': 'SHOVAN', 'Shulov': 'SHULOV'}
TYPE = {'intercity': 'intercity', 'commuter': 'commuter', 'mail': 'mail', 'express': 'mail', 'mail_express': 'mail'}
REACH = 1.5  # km a station may sit from a track before its position counts as wrong


def km(a, b):
    p, q = radians(a[0]), radians(b[0])
    return 12742 * asin(sqrt(sin((p - q) / 2) ** 2 + cos(p) * cos(q) * sin(radians(a[1] - b[1]) / 2) ** 2))


def plain(name):
    """Station name reduced to letters, so 'Feni Jn' and 'Feni Junction Railway Station' meet."""
    return re.sub(r'\b(railway|rail|station|junction|jn|halt|bazar|bazaar)\b|[^a-z]', '', name.lower())


def read_osm(path):
    import osmium
    graph, where, stations = defaultdict(dict), {}, defaultdict(list)
    for o in osmium.FileProcessor(path).with_locations().with_filter(osmium.filter.KeyFilter('railway')):
        kind = o.tags.get('railway')
        if o.is_node() and kind in ('station', 'halt'):
            for key in ('name:en', 'name', 'old_name:en', 'alt_name:en'):
                if plain(o.tags.get(key, '')):
                    stations[plain(o.tags[key])].append((o.location.lat, o.location.lon))
        elif o.is_way() and kind == 'rail':
            # Sidings are kept so parallel tracks stay joined, but cost more.
            weight = 3 if o.tags.get('service') in ('siding', 'yard', 'spur') else 1
            pts = [(n.ref, (n.location.lat, n.location.lon)) for n in o.nodes if n.location.valid()]
            where.update(pts)
            for (a, pa), (b, pb) in zip(pts, pts[1:]):
                graph[a][b] = graph[b][a] = km(pa, pb) * weight
    return graph, where, stations


class Tracks:
    def __init__(self, graph, where):
        self.graph, self.where, self.grid = graph, where, defaultdict(list)
        for n, (la, lo) in where.items():
            self.grid[int(la * 50), int(lo * 50)].append(n)

    def near(self, p, reach):
        r, cy, cx = int(reach / 2) + 1, int(p[0] * 50), int(p[1] * 50)
        found = ((km(p, self.where[n]), n) for y in range(cy - r, cy + r + 1) for x in range(cx - r, cx + r + 1) for n in self.grid.get((y, x), ()))
        return sorted(f for f in found if f[0] <= reach)

    def path(self, a, b):
        """Shortest way along the rails from near a to near b. Off-track distance costs extra."""
        ends = {n: d * 4 for d, n in self.near(b, REACH)}
        limit = km(a, b) * 3 + 10
        best, prev, heap = {}, {}, []
        for d, n in self.near(a, REACH):
            best[n] = d * 4
            heapq.heappush(heap, (d * 4, n))
        goal, total = None, limit
        while heap:
            d, n = heapq.heappop(heap)
            if d >= total:
                break
            if d > best[n]:
                continue
            if n in ends and d + ends[n] < total:
                goal, total = n, d + ends[n]
            for m, w in self.graph[n].items():
                if d + w < best.get(m, 1e9):
                    best[m], prev[m] = d + w, n
                    heapq.heappush(heap, (d + w, m))
        if goal is None:
            return None
        out = [goal]
        while out[-1] in prev:
            out.append(prev[out[-1]])
        return [self.where[n] for n in reversed(out)]


def between(i, stops, place, off, tracks):
    """A point on the track between a station's neighbours, as far along as the timetable says."""
    for t in stops.values():
        k = sorted(t, key=lambda x: x['stop_order'])
        for a, x, b in zip(k, k[1:], k[2:]):
            if x['station_id'] != i or a['station_id'] in off or b['station_id'] in off:
                continue
            line = tracks.path(place[a['station_id']], place[b['station_id']])
            total = b['km_from_origin'] - a['km_from_origin']
            if not line or total <= 0:
                continue
            left = (x['km_from_origin'] - a['km_from_origin']) / total * sum(km(p, q) for p, q in zip(line, line[1:]))
            for p, q in zip(line, line[1:]):
                left -= km(p, q)
                if left <= 0:
                    return q
    return None


def simplify(pts, tol=0.0004):
    """Douglas-Peucker. 0.0004 degrees is about 40 m."""
    keep, stack = {0, len(pts) - 1}, [(0, len(pts) - 1)]
    while stack:
        i, j = stack.pop()
        (y1, x1), (y2, x2) = pts[i], pts[j]
        dy, dx = y2 - y1, x2 - x1
        size, far, at = hypot(dy, dx), 0, None
        for k in range(i + 1, j):
            y, x = pts[k][0] - y1, pts[k][1] - x1
            d = abs(dx * y - dy * x) / size if size else hypot(y, x)
            if d > far:
                far, at = d, k
        if far > tol:
            keep.add(at)
            stack += [(i, at), (at, j)]
    return [pts[k] for k in sorted(keep)]


def pack(pts):
    """[lat, lng, step, step, ...] in 1/10000 degree, each step counted from the point before."""
    flat = [(round(y * 1e4), round(x * 1e4)) for y, x in pts]
    out = list(flat[0])
    for a, b in zip(flat, flat[1:]):
        if a != b:
            out += [b[0] - a[0], b[1] - a[1]]
    return out


def minutes(t):
    return None if t is None else int(t[:2]) * 60 + int(t[3:5])


def main(source, pbf):
    src = Path(source) / 'extracted'
    trains = json.loads((src / 'trains_by_id.json').read_text())
    stops = json.loads((src / 'schedules_by_train.json').read_text())
    known = {s['id']: s for s in json.loads((src / 'stations.json').read_text())}
    graph, where, osm = read_osm(pbf)
    tracks = Tracks(graph, where)
    print(f'{len(where)} track points, {len(osm)} named OpenStreetMap stations')

    used = {x['station_id'] for t in stops.values() for x in t}
    place, moved, off = {}, [], []
    for i in used:
        s = known[i]
        p = (s['lat'], s['lng'])
        same = [q for n in [s['name_en'], *(s.get('aliases') or [])] for q in osm.get(plain(n), [])]
        if same:
            q = min(same, key=lambda q: km(p, q))
            if 1 < km(p, q) < 60:
                moved.append((s['name_en'], round(km(p, q))))
            if km(p, q) < 60:
                p = q
        if not tracks.near(p, REACH):
            off.append(i)
        place[i] = p
    print('moved to the OpenStreetMap position (km):', moved)
    print('not near any track, placed between their neighbours:', [known[i]['name_en'] for i in off])
    for i in off:
        place[i] = between(i, stops, place, off, tracks) or place[i]

    count = defaultdict(int)
    for t in stops.values():
        for x in t:
            count[x['station_id']] += 1
            # Places where trains start or end matter most: the map labels stations in this order.
            count[x['station_id']] += 10 * (x['stop_order'] in (1, len(t)))
    order = sorted(used, key=lambda i: (-count[i], i))
    index = {i: n for n, i in enumerate(order)}
    stations = [[known[i]['name_en'].replace('_', ' ').strip(), known[i]['name_bn'].replace('_', ' ').strip(), round(place[i][0], 4), round(place[i][1], 4), known[i].get('aliases') or []] for i in order]

    legs, missing, long_way, short, unclear, out = {}, [], [], [], [], []
    for key, t in trains.items():
        k = sorted(stops[key], key=lambda x: x['stop_order'])
        row, clock = [], 0
        for x in k:
            arr, dep = minutes(x['arrival_time']), minutes(x['departure_time'])
            arr = dep if arr is None else arr
            dep = arr if dep is None else dep
            # Minutes since midnight of the day the train sets off, so they only grow.
            back = bool(row) and 0 < (clock - arr) % 1440 <= 120
            if back:  # the source has the train arriving before it left the last stop
                unclear.append((t['number'], known[x['station_id']]['name_en']))
                arr = dep = clock
            while arr < clock:
                arr += 1440
            while dep < arr:
                dep += 1440
            clock = dep
            row.append([index[x['station_id']], arr, dep] + [1] * back)
        assert row[-1][1] - row[0][2] < 1440, f"{t['number']}: longer than a day"
        for a, b, xa, xb in zip(row, row[1:], k, k[1:]):
            pair = tuple(sorted((a[0], b[0])))
            if pair in legs:
                continue
            ends = [tuple(stations[i][2:4]) for i in pair]
            line, far, said = tracks.path(*ends), 0, 0
            if line is None:
                missing.append((stations[pair[0]][0], stations[pair[1]][0]))
                line = ends
            else:
                far = sum(km(p, q) for p, q in zip(line, line[1:]))
                said = (xb['km_from_origin'] or 0) - (xa['km_from_origin'] or 0)
                if said > 0 and far > said * 1.5 + 5:
                    long_way.append((t['number'], stations[pair[0]][0], stations[pair[1]][0], round(far), round(said)))
            if line is not ends and said > 12 and far < said * 0.6:
                short.append((t['number'], stations[pair[0]][0], stations[pair[1]][0], round(far), round(said)))
            legs[pair] = pack(simplify(line))
        out.append({'n': t['number'], 'en': t['name_en'].strip(), 'bn': t['name_bn'].strip(), 'type': TYPE[t['train_type']], 'off': t['off_days'],
                    'cls': [CLASS[c['seat_class']] for c in t['seat_classes']], 'stops': row})
    out.sort(key=lambda t: int(re.sub(r'\D', '', t['n']) or 0))
    print('times that go backwards, marked unclear:', unclear)
    print(f'{len(legs)} legs. No track found: {missing}')
    print('much longer than the timetable says (train, from, to, km drawn, km said):', long_way)
    print('much shorter:', short)

    assert len(unclear) < 40, 'too many times that go backwards'
    assert len(out) > 200 and len({t['n'] for t in out}) == len(out)
    assert len(missing) < len(legs) * 0.05, 'too many legs without a track'
    save = lambda name, d: (OUT / name).write_text(json.dumps(d, ensure_ascii=False, separators=(',', ':')) + '\n')
    save('rail.json', {'about': 'Made by tools/build_data.py. Trains: hussain-ahmed2/bd-railway-data (MIT). Positions: OpenStreetMap contributors (ODbL).',
                       'updated': '2026-10-04', 'stations': stations, 'trains': out})
    save('tracks.json', {'about': 'Made by tools/build_data.py from OpenStreetMap. (c) OpenStreetMap contributors, ODbL.',
                         'legs': {f'{a}-{b}': v for (a, b), v in sorted(legs.items())}})


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(*sys.argv[1:])
