// Run: node src/trips.test.ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Station, Train } from './trips.ts';
import { findStation, findTrain, findTrips, offDays, findFare, trip } from './trips.ts';
const read = (f: string) => JSON.parse(readFileSync(new URL(f, import.meta.url)));
const { stations, trains } = read('../data/rail.json'), { legs } = read('../data/tracks.json'), { routes } = read('../data/fares.json');
const at = (s: string) => { const i = findStation(s, stations); assert.ok(i >= 0, 'station not found: ' + s); return i; };

// Names in both scripts, old spellings, nonsense
assert.equal(at('dhaka'), at('ঢাকা')); assert.equal(at('Chattogram'), at('চট্টগ্রাম')); assert.equal(at("cox's bazar"), at('Coxs Bazar'));
assert.equal(findStation('zzz', stations), -1); assert.equal(findStation('', stations), -1);
for (const [i, s] of (stations as Station[]).entries()) assert.equal(findStation(s[1] + ' · ' + s[0], stations), i, 'the suggestion for ' + s[0] + ' must lead back to it');

// Trains
assert.equal(findTrain('৭০৯', trains)[0].n, '709'); assert.equal(findTrain('709 পারাবত এক্সপ্রেস · Parabat Express', trains).length, 1);
const parabat = findTrips(trains, at('Dhaka'), at('Sylhet')).find(t => t.train.n === '709');
assert.equal(parabat.dep, 6 * 60 + 30); assert.deepEqual(parabat.train.off, [1]);
assert.ok(!findTrips(trains, at('Sylhet'), at('Dhaka')).some(t => t.train.n === '709'), 'direction matters');
const bijoy = findTrips(trains, at('Chattogram'), at('Mymensingh')).find(t => t.train.n === '785');
assert.deepEqual([bijoy.dep, bijoy.arr], [555, 983]);

// Off days: Monday for Parabat; boarding after midnight moves it to the next day
assert.deepEqual(offDays(parabat), [1]); assert.deepEqual(offDays({ train: { off: [6] }, dep: 1500 }), [0]); assert.deepEqual(offDays({ train: { off: [] }, dep: 60 }), []);

// Fares: right entry per train, none for mail trains or other stations
const fare = (n: string, a: string, b: string) => { const t = findTrips(trains, at(a), at(b)).find(x => x.train.n === n); assert.ok(t, n); return findFare(t, stations, routes)?.fares.S_CHAIR; };
assert.equal(fare('702', 'Dhaka', 'Chattogram'), 495); assert.equal(fare('709', 'Dhaka', 'Sylhet'), 410);
assert.equal(findFare(bijoy, stations, routes), undefined);
assert.ok((trains as Train[]).filter(t => t.type !== 'intercity').every(t => !findFare(trip(t), stations, routes)));
for (const r of routes) assert.ok(at(r.from) >= 0 && at(r.to) >= 0);

// Data: times only grow, every leg has a shape inside Bangladesh that starts and ends near its stations
for (const t of trains) for (let k = 1; k < t.stops.length; k++) {
  const [a, , dep] = t.stops[k - 1], [b, arr] = t.stops[k];
  assert.ok(arr >= dep, `${t.n} goes back in time at ${stations[b][0]}`); assert.ok(legs[Math.min(a, b) + '-' + Math.max(a, b)], `${t.n} leg ${a}-${b}`);
}
for (const [key, v] of Object.entries(legs as Record<string, number[]>)) {
  let y = 0, x = 0; const ends = key.split('-').map(Number);
  for (let k = 0; k < v.length; k += 2) { y += v[k]; x += v[k + 1]; assert.ok(y > 205000 && y < 267000 && x > 880000 && x < 928000, key); if (!k) near(ends[0], y, x); }
  near(ends[1], y, x);
}
function near(s: number, y: number, x: number) { const d = Math.hypot(stations[s][2] * 1e4 - y, stations[s][3] * 1e4 - x); assert.ok(d < 200, stations[s][0] + ' is off its line by ' + d); }
console.log(`ok: ${trains.length} trains, ${stations.length} stations, ${Object.keys(legs).length} legs`);
