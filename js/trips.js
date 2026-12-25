// Search rules only, no page code. A stop is [station, arrival, departure] in minutes
// after midnight of the day the train leaves its FIRST station, so 1500 is 1 am the next day.
// A 1 at the end means the source gives this stop a time that can't be right.
const clean = (s) => s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '');
// Text typed in either script -> station number, or -1. An unfinished word counts only if it fits one station.
export function findStation(text, stations) {
    const q = clean(text);
    if (!q)
        return -1;
    const names = stations.map(([en, bn, , , also]) => [en, bn, bn + en, ...also].map(clean));
    const exact = names.findIndex(n => n.includes(q));
    if (exact >= 0)
        return exact;
    const part = names.flatMap((n, i) => n.some(x => x.startsWith(q)) ? [i] : []);
    return part.length === 1 ? part[0] : -1;
}
export function findTrain(text, trains) {
    const number = text.replace(/[০-৯]/g, d => String('০১২৩৪৫৬৭৮৯'.indexOf(d))).match(/\d+/)?.[0];
    if (number)
        return trains.filter(t => t.n === number);
    const q = clean(text);
    return q ? trains.filter(t => clean(t.en).includes(q) || clean(t.bn).includes(q)) : [];
}
// Every train that calls at `from` and later at `to`, earliest in the day first.
export function findTrips(trains, from, to) {
    return trains.flatMap(train => {
        const i = train.stops.findIndex(s => s[0] === from), j = train.stops.findIndex((s, k) => k > i && s[0] === to);
        return i < 0 || j < 0 ? [] : [trip(train, i, j)];
    }).sort((a, b) => a.dep % 1440 - b.dep % 1440);
}
export const trip = (train, i = 0, j = train.stops.length - 1) => ({ train, i, j, dep: train.stops[i][2], arr: train.stops[j][1], unclear: !!(train.stops[i][3] || train.stops[j][3]) });
// Weekdays (0 = Sunday) with no train at the boarding station. The timetable counts off days
// at the first station, so for someone boarding after midnight it is the next day.
export const offDays = ({ train, dep }) => train.off.map(d => (d + Math.floor(dep / 1440)) % 7);
// ---- Fares ----
// Bangladesh Railway: Tk 0.39 per km times the class rate, rounded up to Tk 5, never under the minimum.
// Then 15% VAT on first class and AC, and Tk 50 bedding for a bed. Nonstop trains cost 10% more.
const RATE = {
    SHULOV: [1.5, 35, false, 0], SHOVAN: [2.5, 45, false, 0], S_CHAIR: [3, 50, false, 0], F_CHAIR: [4, 90, true, 0], F_SEAT: [4, 90, true, 0],
    F_BERTH: [6, 110, true, 50], SNIGDHA: [5, 100, true, 0], AC_S: [6, 110, true, 0], AC_B: [9, 130, true, 50]
};
export const NONSTOP = ['701', '702', '787', '788', '791', '792'];
export const hasVat = (code) => !!RATE[code]?.[2], hasBedding = (code) => !!RATE[code]?.[3];
const up = (n, step = 1) => Math.ceil(+(n / step).toFixed(6)) * step; // toFixed hides 0.1 + 0.2 noise
export function price(code, km, nonstop = false) {
    const [times, least, vat, bedding] = RATE[code];
    return up(Math.max(least, up(km * 0.39 * times * (nonstop ? 1.1 : 1), 5)) * (vat ? 1.15 : 1)) + bedding;
}
// Prices for this trip in either direction, or undefined when there is none.
export function findFares({ train, i, j }, stations, pairs, reports) {
    const at = (k) => stations[train.stops[k][0]][0], pair = (a, b) => [a, b].sort().join('|');
    const charged = (a, b) => a === b ? 0 : pairs[pair(at(a), at(b))]?.find(([, trains]) => trains.includes(train.n))?.[0];
    const all = (km, approx = false) => ({ prices: Object.fromEntries(Object.keys(RATE).map(c => [c, price(c, km, NONSTOP.includes(train.n))])), approx });
    const km = charged(i, j);
    if (km)
        return all(km);
    const report = train.type === 'intercity' && reports.find(r => r.from && pair(r.from, r.to) === pair(at(i), at(j)) && (!r.only || r.only.includes(train.n)) && !r.except?.includes(train.n));
    if (report)
        return { prices: report.fares, report };
    // Charged distances add up along a line, so a trip between two middle stops is the difference. Can be a step off.
    for (const end of [0, train.stops.length - 1]) {
        const a = charged(end, i), b = charged(end, j);
        if (a !== undefined && b !== undefined && a !== b)
            return all(Math.abs(a - b), true);
    }
    return undefined;
}
