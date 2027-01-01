// Run: node src/trips.test.ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { FareKm, Station, Train } from './trips.ts';
import { findStation, findTrain, findTrips, offDays, findFares, price, ticketSearch, trip } from './trips.ts';
const read = (f: string) => JSON.parse(readFileSync(new URL(f, import.meta.url)));
const { stations, trains } = read('../data/rail.json'), { legs } = read('../data/tracks.json'), { routes } = read('../data/fares.json'), { pairs, classes } = read('../data/fare-km.json');
const at = (s: string) => { const i = findStation(s, stations); assert.ok(i >= 0, 'station not found: ' + s); return i; };

// Names in both scripts, old spellings, nonsense
assert.equal(at('dhaka'), at('ঢাকা')); assert.equal(at('Chattogram'), at('চট্টগ্রাম')); assert.equal(at("cox's bazar"), at('Coxs Bazar'));
assert.equal(findStation('zzz', stations), -1); assert.equal(findStation('', stations), -1);
for (const [i, s] of (stations as Station[]).entries()) assert.equal(findStation(s[1] + ' · ' + s[0], stations), i, 'the suggestion for ' + s[0] + ' must lead back to it');

const sample: Station[] = [['North', '', 0, 0, []], ['North End', '', 0, 0, []]];
assert.equal(findStation('Nor', sample), -1);
assert.equal(findStation('North', sample), 0);
assert.equal(findStation('North E', sample), 1);
assert.equal(findStation('North', [...sample].reverse()), 1);

// Trains
assert.equal(findTrain('৭০৯', trains)[0].n, '709'); assert.equal(findTrain('709 পারাবত এক্সপ্রেস · Parabat Express', trains).length, 1);
const parabat = findTrips(trains, at('Dhaka'), at('Sylhet')).find(t => t.train.n === '709');
assert.equal(parabat.dep, 6 * 60 + 30); assert.deepEqual(parabat.train.off, [1]);
assert.ok(!findTrips(trains, at('Sylhet'), at('Dhaka')).some(t => t.train.n === '709'), 'direction matters');
const bijoy = findTrips(trains, at('Chattogram'), at('Mymensingh')).find(t => t.train.n === '785');
assert.deepEqual([bijoy.dep, bijoy.arr], [555, 983]);

// Off days: Monday for Parabat; boarding after midnight moves it to the next day
assert.deepEqual(offDays(parabat), [1]); assert.deepEqual(offDays({ train: { off: [6] }, dep: 1500 }), [0]); assert.deepEqual(offDays({ train: { off: [] }, dep: 60 }), []);

// Fares: the rule gives the prices Prothom Alo printed for December 20, 2025
const row = (km: number, nonstop = false) => ['S_CHAIR', 'SNIGDHA', 'AC_S', 'AC_B'].map(c => price(c, km, nonstop));
assert.deepEqual(row(381), [450, 857, 1030, 1591]); assert.deepEqual(row(350), [410, 788, 943, 1465]); assert.deepEqual(row(464), [545, 1041, 1254, 1925]);
assert.deepEqual([price('F_BERTH', 403), price('S_CHAIR', 381, true), price('SNIGDHA', 381, true), price('S_CHAIR', 9), price('SHOVAN', 9)], [1137, 495, 943, 50, 45]);
const fares = (n: string, a: string, b: string) => { const t = findTrips(trains, at(a), at(b)).find(x => x.train.n === n); assert.ok(t, n); return findFares(t, stations, pairs, routes); };
assert.equal(fares('702', 'Dhaka', 'Chattogram')?.prices.S_CHAIR, 495); assert.equal(fares('709', 'Dhaka', 'Sylhet')?.prices.S_CHAIR, 410);
assert.equal(fares('759', 'Dhaka', 'Rajshahi')?.prices.S_CHAIR, 450); // includes the Jamuna bridge charge of March 2025
assert.equal(fares('785', 'Chattogram', 'Mymensingh')?.prices.F_SEAT, 736); assert.equal(fares('814', 'Dhaka', "Cox's Bazar")?.prices.S_CHAIR, 754);
assert.deepEqual([fares('709', 'Dhaka', 'Bhairab Bazar Jn')?.prices.S_CHAIR, fares('709', 'Dhaka', 'Srimangal')?.prices.SNIGDHA], [125, 570]);
const middle = fares('709', 'Bhairab Bazar Jn', 'Srimangal'); assert.ok(middle?.approx && middle.prices.S_CHAIR > 100 && middle.prices.S_CHAIR < 300); assert.ok(!fares('709', 'Dhaka', 'Sylhet')?.approx);
for (const r of routes) assert.ok(at(r.from) >= 0 && at(r.to) >= 0);
for (const [k, v] of Object.entries(pairs as FareKm)) { k.split('|').forEach(s => assert.ok((stations as Station[]).some(x => x[0] === s), s)); for (const [km, ns] of v) assert.ok(km > 0 && km < 700 && ns.length, k); }

// Corrections of December 25, 2026
const run = (n: string, a: string, b: string) => { const t = findTrips(trains, at(a), at(b)).find(x => x.train.n === n); assert.ok(t, `${n} ${a} to ${b}`); return [t.dep, t.arr]; };
assert.deepEqual(run('721', "Cox's Bazar", 'Dhaka'), [540, 1110]); assert.deepEqual(run('722', 'Dhaka', "Cox's Bazar"), [1230, 1800]);
assert.deepEqual(run('807', 'Dhaka', 'Pabna'), [925, 1275]); assert.deepEqual(run('810', 'Lalmonirhat', 'Dhaka'), [1270, 1830]); assert.deepEqual(run('1001', 'Narayanganj', 'Dhaka'), [365, 410]);
assert.equal(fares('721', "Cox's Bazar", 'Dhaka'), undefined); assert.equal(fares('803', 'Natore', 'Panchagarh')?.prices.AC_B, undefined); assert.equal(fares('721', 'Feni Jn', 'Narsingdi')?.prices.S_CHAIR, 250);
assert.deepEqual([findTrain('787', trains)[0].off, findTrain('788', trains)[0].off], [[3], [4]]);
assert.ok(!findTrips(trains, at('Khulna'), at('Dhaka')).some(t => t.train.n === '825'), 'a paused train is not offered'); assert.ok(findTrain('825', trains)[0].paused);
assert.equal(findTrain('T1 তুরাগ', trains)[0].n, 'T1'); assert.equal(findTrain('1', trains)[0].n, '1'); assert.equal(at('SH M Monsur Ali'), at('Sadanandapur'));

// The ticket site link: the user's own format, the next running day, and no link where tickets are not sold there
const link = (n: string, a: string, b: string, now: string) => { const t = findTrips(trains, at(a), at(b)).find(x => x.train.n === n)!; return ticketSearch({ ...t, train: { ...t.train, online: !!classes[n], cls: classes[n] ?? t.train.cls } }, stations, Date.parse(now))?.url.split('?')[1]; };
assert.equal(link('702', 'Dhaka', 'Chattogram', '2026-12-25T09:00:00+06:00'), 'fromcity=Dhaka&tocity=Chattogram&doj=25-Dec-2026&class=S_CHAIR');
assert.equal(link('709', 'Dhaka', 'Sylhet', '2026-12-27T07:00:00+06:00'), 'fromcity=Dhaka&tocity=Sylhet&doj=29-Dec-2026&class=S_CHAIR'); // left at 6:30, and Monday is its off day
assert.equal(link('814', 'Dhaka Airport', "Cox's Bazar", '2026-12-31T23:59:00+06:00')?.replace(/doj.*/, ''), "fromcity=Biman_Bandar&tocity=Cox's%20Bazar&");
assert.equal(link('5', 'Dhaka', 'Rajshahi', '2026-12-25T09:00:00+06:00'), undefined);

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
