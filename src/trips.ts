// Search rules only, no page code. A stop is [station, arrival, departure] in minutes
// after midnight of the day the train leaves its FIRST station, so 1500 is 1 am the next day.
// A 1 at the end means the source gives this stop a time that can't be right.

export type Station = [en: string, bn: string, lat: number, lng: number, also: string[], ticket?: string]; // ticket: its name on the ticket site, if it is there
export type Stop = [station: number, arrive: number, depart: number, unclear?: 1];
export type Train = { n: string; en: string; bn: string; type: 'intercity' | 'commuter' | 'mail'; off: number[]; cls: string[]; stops: Stop[]; paused?: true; online?: boolean };
export type Trip = { train: Train; i: number; j: number; dep: number; arr: number; unclear: boolean };
export type Fare = { en: string; bn: string; from: string; to: string; only?: string[]; except?: string[]; confirmed: boolean; sourceName: string; sourceUrl: string; fares: Record<string, number> };

const clean = (s: string) => s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '');

// Normalize aliases once per immutable timetable.
const stationNames = new WeakMap<Station[], string[][]>();

// Text typed in either script -> station number, or -1. An unfinished word counts only if it fits one station.
export function findStation(text: string, stations: Station[]): number {
  const q = clean(text); if (!q) return -1;
  let names = stationNames.get(stations);
  if (!names) {
    names = stations.map(([en, bn, , , also]) => [en, bn, bn + en, ...also].map(clean));
    stationNames.set(stations, names);
  }
  const exact = names.findIndex(n => n.includes(q)); if (exact >= 0) return exact;
  const part = names.flatMap((n, i) => n.some(x => x.startsWith(q)) ? [i] : []);
  return part.length === 1 ? part[0] : -1;
}

export function findTrain(text: string, trains: Train[]): Train[] {
  // T1 to T4 are the Turag commuters, which have no ticket number.
  const number = text.replace(/[০-৯]/g, d => String('০১২৩৪৫৬৭৮৯'.indexOf(d))).match(/\bT?\d+/i)?.[0].toUpperCase();
  if (number) return trains.filter(t => t.n === number);
  const q = clean(text); return q ? trains.filter(t => clean(t.en).includes(q) || clean(t.bn).includes(q)) : [];
}

// Every running train that calls at `from` and later at `to`, earliest in the day first.
export function findTrips(trains: Train[], from: number, to: number): Trip[] {
  return trains.filter(t => !t.paused).flatMap(train => {
    const i = train.stops.findIndex(s => s[0] === from), j = train.stops.findIndex((s, k) => k > i && s[0] === to);
    return i < 0 || j < 0 ? [] : [trip(train, i, j)];
  }).sort((a, b) => a.dep % 1440 - b.dep % 1440);
}
export const trip = (train: Train, i = 0, j = train.stops.length - 1): Trip => ({ train, i, j, dep: train.stops[i][2], arr: train.stops[j][1], unclear: !!(train.stops[i][3] || train.stops[j][3]) });

// Weekdays (0 = Sunday) with no train at the boarding station. The timetable counts off days
// at the first station, so for someone boarding after midnight it is the next day.
export const offDays = ({ train, dep }: { train: Pick<Train, 'off'>; dep: number }) => train.off.map(d => (d + Math.floor(dep / 1440)) % 7);

// The ticket site's search with this trip filled in, for the next day the train leaves (Dhaka time).
// Undefined when tickets for this train or these stations are not sold there.
export function ticketSearch(t: Trip, stations: Station[], now = Date.now()): { url: string; day: Date; code: string } | undefined {
  const from = stations[t.train.stops[t.i][0]][5], to = stations[t.train.stops[t.j][0]][5], code = t.train.cls.includes('S_CHAIR') ? 'S_CHAIR' : t.train.cls[0];
  if (!t.train.online || t.train.paused || !from || !to || !code) return undefined;
  const day = new Date(now + 6 * 36e5), off = offDays(t); // read with the UTC functions, this is the clock in Dhaka
  if (day.getUTCHours() * 60 + day.getUTCMinutes() >= t.dep % 1440) day.setUTCDate(day.getUTCDate() + 1);
  while (off.includes(day.getUTCDay())) day.setUTCDate(day.getUTCDate() + 1);
  const doj = [String(day.getUTCDate()).padStart(2, '0'), day.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }), day.getUTCFullYear()].join('-');
  return { url: 'https://eticket.railway.gov.bd/booking/train/search?' + Object.entries({ fromcity: from, tocity: to, doj, class: code }).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&'), day, code };
}

// ---- Fares ----
// Bangladesh Railway: Tk 0.39 per km times the class rate, rounded up to Tk 5, never under the minimum.
// Then 15% VAT on first class and AC, and Tk 50 bedding for a bed. Nonstop trains cost 10% more.
const RATE: Record<string, [times: number, least: number, vat: boolean, bedding: number]> = {
  SHULOV: [1.5, 35, false, 0], SHOVAN: [2.5, 45, false, 0], S_CHAIR: [3, 50, false, 0], F_CHAIR: [4, 90, true, 0], F_SEAT: [4, 90, true, 0],
  F_BERTH: [6, 110, true, 50], SNIGDHA: [5, 100, true, 0], AC_S: [6, 110, true, 0], AC_B: [9, 130, true, 50]
};
export const NONSTOP = ['701', '702', '787', '788', '791', '792'];
export const hasVat = (code: string) => !!RATE[code]?.[2], hasBedding = (code: string) => !!RATE[code]?.[3];
const up = (n: number, step = 1) => Math.ceil(+(n / step).toFixed(6)) * step; // toFixed hides 0.1 + 0.2 noise
export function price(code: string, km: number, nonstop = false): number {
  const [times, least, vat, bedding] = RATE[code];
  return up(Math.max(least, up(km * 0.39 * times * (nonstop ? 1.1 : 1), 5)) * (vat ? 1.15 : 1)) + bedding;
}

const OWN_RATE: Record<string, string[]> = { '803': ['AC_B'] }; // sold at a price this rule does not give, so no price is shown

export type FareKm = Record<string, [km: number, trains: string[]][]>;
export type Fares = { prices: Record<string, number>; report?: Fare; approx?: boolean };
// Prices for this trip in either direction, or undefined when there is none.
export function findFares({ train, i, j }: Trip, stations: Station[], pairs: FareKm, reports: Fare[]): Fares | undefined {
  const at = (k: number) => stations[train.stops[k][0]][0], pair = (a: string, b: string) => [a, b].sort().join('|');
  const charged = (a: number, b: number) => a === b ? 0 : pairs[pair(at(a), at(b))]?.find(([, trains]) => trains.includes(train.n))?.[0];
  const all = (km: number, approx = false): Fares => ({ prices: Object.fromEntries(Object.keys(RATE).filter(c => !OWN_RATE[train.n]?.includes(c)).map(c => [c, price(c, km, NONSTOP.includes(train.n))])), approx });
  const km = charged(i, j); if (km) return all(km);
  const report = train.type === 'intercity' && reports.find(r => r.from && pair(r.from, r.to) === pair(at(i), at(j)) && (!r.only || r.only.includes(train.n)) && !r.except?.includes(train.n));
  if (report) return { prices: report.fares, report };
  // Charged distances add up along a line, so a trip between two middle stops is the difference. Can be a step off.
  const ends = train.stops.flatMap((_, k) => train.stops.some((_, m) => charged(k, m)) ? [k] : []);
  if (ends.length) for (const end of [ends[0], ends.at(-1)!]) {
    const a = charged(end, i), b = charged(end, j); if (a !== undefined && b !== undefined && a !== b) return all(Math.abs(a - b), true);
  }
  return undefined;
}
