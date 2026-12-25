// Search rules only, no page code. A stop is [station, arrival, departure] in minutes
// after midnight of the day the train leaves its FIRST station, so 1500 is 1 am the next day.
// A 1 at the end means the source gives this stop a time that can't be right.

export type Station = [en: string, bn: string, lat: number, lng: number, also: string[]];
export type Stop = [station: number, arrive: number, depart: number, unclear?: 1];
export type Train = { n: string; en: string; bn: string; type: 'intercity' | 'commuter' | 'mail'; off: number[]; cls: string[]; stops: Stop[] };
export type Trip = { train: Train; i: number; j: number; dep: number; arr: number; unclear: boolean };
export type Fare = { en: string; bn: string; from: string; to: string; only?: string[]; except?: string[]; confirmed: boolean; sourceName: string; sourceUrl: string; fares: Record<string, number> };

const clean = (s: string) => s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '');

// Text typed in either script -> station number, or -1. An unfinished word counts only if it fits one station.
export function findStation(text: string, stations: Station[]): number {
  const q = clean(text); if (!q) return -1;
  const names = stations.map(([en, bn, , , also]) => [en, bn, bn + en, ...also].map(clean));
  const exact = names.findIndex(n => n.includes(q)); if (exact >= 0) return exact;
  const part = names.flatMap((n, i) => n.some(x => x.startsWith(q)) ? [i] : []);
  return part.length === 1 ? part[0] : -1;
}

export function findTrain(text: string, trains: Train[]): Train[] {
  const number = text.replace(/[০-৯]/g, d => String('০১২৩৪৫৬৭৮৯'.indexOf(d))).match(/\d+/)?.[0];
  if (number) return trains.filter(t => t.n === number);
  const q = clean(text); return q ? trains.filter(t => clean(t.en).includes(q) || clean(t.bn).includes(q)) : [];
}

// Every train that calls at `from` and later at `to`, earliest in the day first.
export function findTrips(trains: Train[], from: number, to: number): Trip[] {
  return trains.flatMap(train => {
    const i = train.stops.findIndex(s => s[0] === from), j = train.stops.findIndex((s, k) => k > i && s[0] === to);
    return i < 0 || j < 0 ? [] : [trip(train, i, j)];
  }).sort((a, b) => a.dep % 1440 - b.dep % 1440);
}
export const trip = (train: Train, i = 0, j = train.stops.length - 1): Trip => ({ train, i, j, dep: train.stops[i][2], arr: train.stops[j][1], unclear: !!(train.stops[i][3] || train.stops[j][3]) });

// Weekdays (0 = Sunday) with no train at the boarding station. The timetable counts off days
// at the first station, so for someone boarding after midnight it is the next day.
export const offDays = ({ train, dep }: { train: Pick<Train, 'off'>; dep: number }) => train.off.map(d => (d + Math.floor(dep / 1440)) % 7);

// The fare entry for this trip, either direction, or undefined. Reports cover intercity trains only.
export function findFare({ train, i, j }: Trip, stations: Station[], routes: Fare[]): Fare | undefined {
  if (train.type !== 'intercity') return undefined;
  const ends = [i, j].map(k => stations[train.stops[k][0]][0]).sort().join();
  return routes.find(r => r.from && [r.from, r.to].sort().join() === ends && (!r.only || r.only.includes(train.n)) && !r.except?.includes(train.n));
}
