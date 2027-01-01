var __rewriteRelativeImportExtension = (this && this.__rewriteRelativeImportExtension) || function (path, preserveJsx, extraExtensions, ignoreCase) {
    if (typeof path === "string" && /^\.\.?\//.test(path)) {
        if (extraExtensions) {
            for (var extension in extraExtensions) {
                var suffix = path.slice(-extension.length);
                if (suffix === extension || ignoreCase && suffix.toLowerCase() === extension.toLowerCase()) {
                    var output = extraExtensions[extension];
                    return output === extension ? path : path.slice(0, -extension.length) + output;
                }
            }
        }
        return path.replace(/\.(tsx)$|((?:\.d)?)((?:\.[^./]+?)?)\.([cm]?)ts$/i, function (m, tsx, d, ext, cm) {
            return tsx ? preserveJsx ? ".jsx" : ".js" : d && (!ext || !cm) ? m : (d + ext + "." + cm.toLowerCase() + "js");
        });
    }
    return path;
};
import { findStation, findTrain, findTrips, findFares, hasBedding, hasVat, offDays, ticketSearch, trip } from './trips.js';
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], field = (id) => $('#' + id);
const root = document.documentElement;
const store = { get: (k) => { try {
        return localStorage.getItem('seatguide.' + k);
    }
    catch {
        return null;
    } }, set: (k, v) => { try {
        localStorage.setItem('seatguide.' + k, v);
    }
    catch { /* private mode */ } } };
const bn = () => root.dataset.lang === 'bn', say = (e, b) => bn() ? b : e;
const digits = new Intl.NumberFormat('bn-BD', { useGrouping: false });
const num = (n) => bn() ? digits.format(n) : String(n);
const taka = (n) => say('Tk ' + n.toLocaleString('en-US'), n.toLocaleString('bn-BD') + ' টাকা');
const el = (tag, text = '', cls = '') => { const e = document.createElement(tag); if (text)
    e.textContent = text; if (cls)
    e.className = cls; return e; };
const load = (f) => fetch(f).then(r => { if (!r.ok)
    throw new Error(f + ' ' + r.status); return r.json(); });
const DAYS = [['Sunday', 'রবিবার'], ['Monday', 'সোমবার'], ['Tuesday', 'মঙ্গলবার'], ['Wednesday', 'বুধবার'], ['Thursday', 'বৃহস্পতিবার'], ['Friday', 'শুক্রবার'], ['Saturday', 'শনিবার']];
const TYPES = { intercity: ['Intercity', 'আন্তঃনগর'], commuter: ['Commuter', 'কমিউটার'], mail: ['Mail or express', 'মেইল বা এক্সপ্রেস'] };
const CLASSES = {
    SHULOV: ['A wooden bench seat, no AC', 'কাঠের বেঞ্চের আসন, এসি নেই'], SHOVAN: ['A flat bench seat, no AC', 'সমতল বেঞ্চের আসন, এসি নেই'],
    S_CHAIR: ['Your own chair, no AC', 'নিজের চেয়ার, এসি নেই'], F_CHAIR: ['A wider chair, no AC', 'একটু চওড়া চেয়ার, এসি নেই'],
    F_SEAT: ['A seat in a 6-person cabin by day, no AC', 'দিনে ৬ জনের কেবিনে আসন, এসি নেই'], F_BERTH: ['A bed in a 4-bed cabin at night, no AC', 'রাতে ৪ বিছানার কেবিনে একটি বিছানা, এসি নেই'],
    SNIGDHA: ['Your own chair, with AC', 'নিজের চেয়ার, এসি আছে'], AC_S: ['A seat in an AC cabin by day', 'দিনে এসি কেবিনে বসার আসন'], AC_B: ['A bed in an AC cabin at night', 'রাতে এসি কেবিনে বিছানা']
};
const ORDER = Object.keys(CLASSES);
const state = { from: -1, to: -1, trips: null, open: null, one: false };
let stations = [], trains = [], routes = [], pairs = {}, map = null;
const name = (i) => stations[i][bn() ? 1 : 0], label = (i) => stations[i][1] + ' · ' + stations[i][0], trainLabel = (t) => `${t.n} ${t.bn} · ${t.en}`;
function clock(m) {
    const h = Math.floor(m / 60) % 24, mm = String(m % 60).padStart(2, '0'), h12 = h % 12 || 12;
    if (!bn())
        return `${h12}:${mm} ${h < 12 ? 'AM' : 'PM'}`;
    const part = h < 4 || h >= 20 ? 'রাত' : h < 6 ? 'ভোর' : h < 12 ? 'সকাল' : h < 15 ? 'দুপুর' : h < 18 ? 'বিকাল' : 'সন্ধ্যা';
    return `${part} ${num(h12)}:${[...mm].map(d => num(+d)).join('')}`;
}
const lasts = (m) => { const h = Math.floor(m / 60), r = m % 60; return [h ? say(`${h} h`, `${num(h)} ঘণ্টা`) : '', r || !h ? say(`${r} min`, `${num(r)} মিনিট`) : ''].filter(Boolean).join(' '); };
const between = (n) => n ? say(`${n} ${n === 1 ? 'stop' : 'stops'} on the way`, `পথে ${num(n)}টি স্টেশনে থামে`) : say('No stops on the way', 'পথে কোথাও থামে না');
const nextDay = (dep, m) => Math.floor(m / 1440) > Math.floor(dep / 1440) ? say(' (next day)', ' (পরের দিন)') : '';
// ---- Results ----
function card(t) {
    const { train, dep, arr, i, j } = t, box = el('details', '', 'trip'), top = el('summary'), off = offDays(t).map(x => say(...DAYS[x])).join(', ');
    box.name = 'trip';
    const head = el('span', '', 'head');
    head.append(el('b', `${say(train.en, train.bn)} `), el('span', [...train.n].map(d => /\d/.test(d) ? num(+d) : d).join(''), 'no'));
    top.append(head, el('span', `${clock(dep)} → ${clock(arr)}${nextDay(dep, arr)}`, 'when'), el('span', `${lasts(arr - dep)} · ${between(j - i - 1)} · ${say(...TYPES[train.type])}`, 'soft'));
    if (t.unclear)
        top.append(el('span', say('One of these times is unclear in our source', 'এই সময়গুলোর একটি আমাদের সূত্রে স্পষ্ট নয়'), 'off'));
    top.append(train.paused ? el('span', say('Not running for now', 'আপাতত চলছে না'), 'off') : off ? el('span', say(`Off every ${off}`, `প্রতি ${off} বন্ধ`), 'off') : el('span', say('Runs every day', 'প্রতিদিন চলে'), 'soft'));
    box.append(top);
    box.addEventListener('toggle', () => {
        if (!box.isConnected)
            return;
        if (!box.open) {
            if (state.open === t) {
                state.open = null;
                map?.draw();
            }
            return;
        }
        if (box.childElementCount === 1) {
            box.append(body(t));
            fit();
        }
        state.open = t;
        save();
        map?.draw(true);
    });
    return box;
}
function body(t) {
    const { train, i, j, dep } = t, d = el('div', '', 'body'), fares = findFares(t, stations, pairs, routes);
    d.append(el('h3', say('Classes and fares', 'শ্রেণি ও ভাড়া')));
    // The source writes "First" for both kinds, so both are shown. With no list at all, every class with a price is.
    const listed = train.cls.flatMap(c => c === 'FIRST' ? ['F_SEAT', 'F_BERTH'] : [c]), codes = ORDER.filter(c => listed.length ? listed.includes(c) : fares?.prices[c]);
    if (!listed.length)
        d.append(el('p', codes.length ? say('We could not confirm which classes this train has. These are the fares for each class on this trip.', 'এই ট্রেনে কোন কোন শ্রেণি আছে, তা নিশ্চিত করা যায়নি। এই পথে প্রতিটি শ্রেণির ভাড়া নিচে দেওয়া হলো।') : say('We could not confirm the classes on this train.', 'এই ট্রেনে কোন কোন শ্রেণি আছে, তা নিশ্চিত করা যায়নি।')));
    const dl = el('dl');
    for (const c of codes) {
        const row = el('div'), dt = el('dt'), a = el('a', c), n = fares?.prices[c];
        a.href = 'classes.html#' + c.toLowerCase().replace('_', '-');
        dt.append(a);
        row.append(dt, el('dd', say(...CLASSES[c])));
        if (n) {
            const p = el('dd', (fares.approx ? '≈ ' : '') + taka(n), 'price');
            if (hasVat(c))
                p.append(el('small', hasBedding(c) ? say('with VAT and bedding', 'ভ্যাট ও বেডিংসহ') : say('with VAT', 'ভ্যাটসহ')));
            row.append(p);
        }
        dl.append(row);
    }
    if (codes.length)
        d.append(dl);
    if (train.cls.includes('FIRST'))
        d.append(el('p', say('Our source says only "first class" for this train, which is F_SEAT by day and F_BERTH at night.', 'আমাদের সূত্রে শুধু “প্রথম শ্রেণি” লেখা আছে, যা দিনে F_SEAT আর রাতে F_BERTH।'), 'soft'));
    const note = el('p', '', 'soft');
    if (!codes.some(c => fares?.prices[c]))
        note.textContent = say('We do not have a confirmed current fare for this trip. See it on the official ticket site.', 'এই পথের বর্তমান ভাড়া আমরা নিশ্চিত করতে পারিনি। সরকারি টিকিট সাইটে দেখে নিন।');
    else if (fares.report) {
        const a = el('a', fares.report.sourceName);
        a.href = fares.report.sourceUrl;
        note.append(say('Reported fare, not confirmed yet. Source: ', 'প্রকাশিত ভাড়া, এখনো নিশ্চিত নয়। সূত্র: '), a);
    }
    else {
        const a = el('a', 'Smart Route BD');
        a.href = 'https://smartroutebd.com/';
        note.append(fares.approx ? say('Approximate: worked out from this train\'s fares to other stops, so it can be a little off. ', 'কাছাকাছি হিসাব: এই ট্রেনের অন্য স্টেশনের ভাড়া থেকে বের করা, তাই সামান্য কমবেশি হতে পারে। ') : '', say('Bangladesh Railway fare, December 2026. One adult, one way. Buying online adds a Tk 20 service charge. Thanks to ', 'বাংলাদেশ রেলওয়ের ভাড়া, ডিসেম্বর ২০২৬। একজন প্রাপ্তবয়স্কের এক দিকের। অনলাইনে কিনলে ২০ টাকা সার্ভিস চার্জ যোগ হয়। কৃতজ্ঞতা: '), a, say('.', '।'));
    }
    d.append(note);
    const go = ticketSearch(t, stations), book = el('a', go ? say('Check the fare on the ticket site', 'টিকিট সাইটে ভাড়া দেখুন') : say('Open the official ticket site', 'সরকারি টিকিট সাইট খুলুন'), 'book');
    book.href = go?.url ?? 'https://eticket.railway.gov.bd/';
    if (go)
        book.append(el('small', `${go.day.toLocaleDateString(say('en-US', 'bn-BD'), { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' })} · ${go.code}`));
    book.target = '_blank';
    book.rel = 'noopener';
    d.append(book);
    if (go)
        d.append(el('p', say('The ticket site needs you to be signed in. If it shows the login page, sign in and press this button again.', 'টিকিট সাইটে আগে লগইন করা থাকতে হয়। লগইনের পাতা এলে লগইন করে এই বোতামে আবার চাপ দিন।'), 'soft'));
    const ol = el('ol');
    d.append(el('h3', say('Where it stops', 'যেখানে যেখানে থামে')), ol);
    for (const [s, a, b, unclear] of train.stops.slice(i, j + 1)) {
        const li = el('li', name(s));
        li.append(el('span', unclear ? say('time unclear', 'সময় স্পষ্ট নয়') : clock(s === train.stops[i][0] ? b : a) + nextDay(dep, a), 'soft'));
        ol.append(li);
    }
    return d;
}
function show() {
    const h = $('#summary'), t = state.trips;
    $('#quick').hidden = !!t;
    if (!t) {
        h.textContent = map
            ? say('Tap two stations on the map, or type them.', 'মানচিত্রে দুটি স্টেশনে চাপ দিন, অথবা নাম লিখুন।')
            : say('Enter two stations or choose a common trip.', 'দুটি স্টেশনের নাম লিখুন বা নিচের তালিকা থেকে একটি পথ বেছে নিন।');
        $('#list').replaceChildren();
        map?.draw();
        return;
    }
    if (state.one)
        h.textContent = t.length ? say('Whole route', 'পুরো পথ') : say('No train found with that name or number.', 'এই নাম বা নম্বরে কোনো ট্রেন পাওয়া যায়নি।');
    else if (t.length)
        h.replaceChildren(el('span', say(`${name(state.from)} to ${name(state.to)}:`, `${name(state.from)} থেকে ${name(state.to)}:`), 'fit'), ' ', el('span', say(`${t.length} direct ${t.length === 1 ? 'train' : 'trains'}`, `সরাসরি ${num(t.length)}টি ট্রেন`)));
    else
        h.textContent = say(`No direct train from ${name(state.from)} to ${name(state.to)} in our list. Try a bigger station nearby.`, `আমাদের তালিকায় ${name(state.from)} থেকে ${name(state.to)} সরাসরি কোনো ট্রেন নেই। কাছের বড় স্টেশন দিয়ে দেখুন।`);
    const keep = state.open, cards = t.map(card);
    state.open = null;
    $('#list').replaceChildren(...cards);
    const k = t.findIndex(x => keep ? x.train === keep.train : t.length === 1);
    if (k >= 0)
        cards[k].open = true;
    fit();
    map?.draw(true);
}
// Names and times stay on one line. One that is too long for the screen gets smaller letters, and only a very long one may break.
function fit() {
    const h = $('#summary'), route = $$('#summary .fit'), lines = $$('.trip > summary > span, .body li');
    h.classList.remove('two');
    for (const e of [h, ...route, ...lines])
        e.style.fontSize = e.style.whiteSpace = '';
    if (route.length) {
        const two = h.clientWidth / h.scrollWidth < 0.72;
        h.classList.toggle('two', two);
        lines.push(...(two ? route : [h]));
    } // a long route puts the number of trains below it
    const found = lines.map(e => ({ e, k: e.clientWidth / e.scrollWidth, size: parseFloat(getComputedStyle(e).fontSize) })).filter(x => x.k < 1);
    for (const { e, k, size } of found) {
        e.style.fontSize = size * Math.max(k * 0.99, 0.7) + 'px';
        if (k < 0.7)
            e.style.whiteSpace = 'normal';
    }
}
let wide = 0;
new ResizeObserver(([x]) => { if (x.contentRect.width !== wide) {
    wide = x.contentRect.width;
    fit();
} }).observe($('.results'));
document.fonts?.ready.then(fit);
function save() {
    const q = new URLSearchParams();
    if (state.one)
        q.set('train', state.open?.train.n || field('train').value);
    else if (state.from >= 0 && state.to >= 0) {
        q.set('from', stations[state.from][0]);
        q.set('to', stations[state.to][0]);
    }
    history.replaceState(null, '', '#' + q);
}
function search() {
    field('from').setCustomValidity('');
    field('to').setCustomValidity('');
    state.one = false;
    state.open = null;
    field('train').value = '';
    state.trips = state.from >= 0 && state.to >= 0 && state.from !== state.to ? findTrips(trains, state.from, state.to) : null;
    show();
    save();
}
function searchTrain(text) { state.one = true; state.open = null; state.from = state.to = -1; field('from').value = field('to').value = ''; state.trips = findTrain(text, trains).map(t => trip(t)); show(); save(); }
function pick(i) {
    mode(false); // a tap on the map: first From, then To, then start again
    if (state.from >= 0 && state.to < 0 && i !== state.from) {
        state.to = i;
        field('to').value = label(i);
    }
    else {
        state.from = i;
        state.to = -1;
        field('from').value = label(i);
        field('to').value = '';
    }
    search();
    if (state.trips)
        $('#summary').scrollIntoView({ block: 'nearest' });
    else
        $('#summary').textContent = say(`From ${name(i)}. Now tap where you are going.`, `${name(i)} থেকে। এবার গন্তব্যে চাপ দিন।`);
}
function readEnds(strict) {
    let ok = true;
    for (const k of ['from', 'to']) {
        const box = field(k);
        state[k] = findStation(box.value, stations);
        const wrong = strict && state[k] < 0 ? say('Pick a station from the list.', 'তালিকা থেকে একটি স্টেশন বেছে নিন।') : strict && k === 'to' && state.to === state.from ? say('Pick two different stations.', 'দুটি আলাদা স্টেশন বেছে নিন।') : '';
        box.setCustomValidity(wrong);
        if (wrong && ok) {
            ok = false;
            box.reportValidity();
        }
    }
    return ok;
}
$('#form').onsubmit = e => { e.preventDefault(); if (!$('#bytrain').hidden) {
    if (field('train').value.trim()) {
        searchTrain(field('train').value);
        goTo();
    }
    else
        field('train').focus();
}
else if (readEnds(true)) {
    search();
    goTo();
} };
for (const k of ['from', 'to'])
    field(k).oninput = e => { const box = e.target; box.setCustomValidity(''); field('train').value = ''; if (box.value.includes(' · ')) {
        readEnds(false);
        if (state.from >= 0 && state.to >= 0)
            search();
    } };
$('#train').oninput = () => { for (const k of ['from', 'to'])
    field(k).setCustomValidity(''); if (field('train').value.includes(' · '))
    searchTrain(field('train').value); };
$('#swap').onclick = () => { const a = field('from').value; field('from').value = field('to').value; field('to').value = a; readEnds(false); if (state.from >= 0 && state.to >= 0)
    search(); };
const goTo = () => { if (matchMedia('(max-width: 860px), (max-height: 500px)').matches)
    $('.results').scrollIntoView({ block: 'start' }); };
$$('[data-trip]').forEach(b => b.onclick = () => { mode(false); const [a, z] = b.dataset.trip.split('|'); state.from = findStation(a, stations); state.to = findStation(z, stations); field('from').value = label(state.from); field('to').value = label(state.to); search(); });
function mode(one) {
    field('from').disabled = field('to').disabled = one;
    field('train').disabled = !one;
    $('#byplace').hidden = one;
    $('#bytrain').hidden = !one;
    $$('[data-mode]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.mode === 'train') === one)));
}
$$('[data-mode]').forEach(b => b.onclick = () => { mode(b.dataset.mode === 'train'); field(b.dataset.mode === 'train' ? 'train' : 'from').focus(); });
// ---- Language and start ----
function setLang(l) { root.dataset.lang = root.lang = l; store.set('lang', l); $$('[data-set-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.setLang === l))); $$('[data-label-bn]').forEach(b => b.setAttribute('aria-label', say(b.dataset.labelEn, b.dataset.labelBn))); if (stations.length)
    show(); }
$$('[data-set-lang]').forEach(b => b.onclick = () => setLang(b.dataset.setLang));
const saved = store.get('lang');
setLang(saved === 'bn' || saved === 'en' ? saved : 'bn');
const option = (v) => { const o = el('option'); o.value = v; return o; };
try {
    const [rail, fares, fareKm] = await Promise.all([load('data/rail.json'), load('data/fares.json').catch(() => ({ routes: [] })), load('data/fare-km.json').catch(() => ({ pairs: {} }))]);
    ({ stations, trains } = rail);
    routes = fares.routes;
    pairs = fareKm.pairs;
    for (const t of trains) {
        t.online = !!fareKm.classes?.[t.n];
        t.cls = fareKm.classes?.[t.n] ?? t.cls;
    } // classes on sale in December 2026 beat the older timetable list
    $('#stations').append(...stations.map((_, i) => option(label(i))));
    $('#trains').append(...trains.map(t => option(trainLabel(t))));
    $('.go').removeAttribute('disabled');
    const q = new URLSearchParams(location.hash.slice(1));
    if (q.get('train')) {
        mode(true);
        field('train').value = q.get('train');
        searchTrain(field('train').value);
        field('train').value = state.trips?.length === 1 ? trainLabel(state.trips[0].train) : q.get('train');
    }
    else {
        for (const k of ['from', 'to']) {
            const i = findStation(q.get(k) || '', stations);
            if (i >= 0) {
                state[k] = i;
                field(k).value = label(i);
            }
        }
        search();
    }
    const net = navigator.connection, slow = net?.saveData || /2g/.test(net?.effectiveType || ''), go = () => { $('#startmap').hidden = true; startMap(); };
    $('#startmap').onclick = go;
    if (slow)
        $('#startmap').hidden = false;
    else
        (window.requestIdleCallback ?? setTimeout)(go);
}
catch (e) {
    console.error(e);
    $('#summary').textContent = say('The train list could not be loaded. Check your connection and reload the page.', 'ট্রেনের তালিকা লোড করা যায়নি। ইন্টারনেট সংযোগ দেখে পাতাটি আবার খুলুন।');
}
const LIB = '../vendor/maplibre-gl.mjs';
// ---- Map. The search above works without it. ----
async function startMap() {
    let instance;
    const hint = $('#maphint');
    hint.textContent = say('Loading the map', 'মানচিত্র লোড হচ্ছে');
    try {
        const css = el('link');
        css.rel = 'stylesheet';
        css.href = 'vendor/maplibre-gl.css';
        document.head.append(css);
        const [ml, { legs }, style] = await Promise.all([import(__rewriteRelativeImportExtension(LIB)), load('data/tracks.json'), load('https://tiles.openfreemap.org/styles/liberty')]);
        // The map would break Bangla letters apart, so its own labels go and the browser draws ours.
        style.layers = style.layers.filter(l => l.type !== 'symbol' && l.type !== 'raster');
        const line = (a, b) => { const v = legs[Math.min(a, b) + '-' + Math.max(a, b)], out = []; let y = 0, x = 0; for (let k = 0; k < v.length; k += 2) {
            y += v[k];
            x += v[k + 1];
            out.push([x / 1e4, y / 1e4]);
        } return a > b ? out.reverse() : out; };
        const route = (stops, i, j) => { const out = []; for (let k = i; k < j; k++)
            out.push(...line(stops[k][0], stops[k + 1][0])); return out; };
        const shape = (lines) => ({ type: 'Feature', properties: {}, geometry: { type: 'MultiLineString', coordinates: lines.filter(l => l.length > 1) } });
        const pos = (i) => [stations[i][3], stations[i][2]], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const m = new ml.Map({ container: 'map', style, bounds: [[88.4, 21.6], [92.2, 25.9]], pitch: 50, maxPitch: 65, maxBounds: [[84, 18], [97, 29]], cooperativeGestures: matchMedia('(pointer: coarse)').matches, attributionControl: { compact: true }, locale: { 'CooperativeGesturesHandler.MobileHelpText': say('Use two fingers to move the map', 'মানচিত্র সরাতে দুই আঙুল ব্যবহার করুন') } });
        instance = m;
        m.addControl(new ml.NavigationControl(), 'top-right');
        await new Promise((ok, no) => {
            const timer = setTimeout(() => no(new Error('map took too long')), 30000);
            m.once('load', () => { clearTimeout(timer); ok(); });
        });
        m.addSource('net', { type: 'geojson', data: shape(Object.keys(legs).map(k => line(...k.split('-').map(Number)))) });
        m.addSource('rest', { type: 'geojson', data: shape([]) });
        m.addSource('way', { type: 'geojson', data: shape([]) });
        m.addSource('dots', { type: 'geojson', data: { type: 'FeatureCollection', features: stations.map((_, i) => ({ type: 'Feature', id: i, properties: { i }, geometry: { type: 'Point', coordinates: pos(i) } })) } });
        const layer = (id, color, width, opacity = 1) => m.addLayer({ id, source: id, type: 'line', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': color, 'line-width': width, 'line-opacity': opacity } });
        layer('net', '#5b6b80', 1.5);
        layer('rest', '#1f56a8', 3, 0.45);
        layer('way', '#b3262e', 6);
        m.addLayer({ id: 'dots', source: 'dots', type: 'circle', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 6, 2.5, 10, 6], 'circle-color': ['case', ['boolean', ['feature-state', 'on'], false], '#b3262e', '#fff'], 'circle-stroke-color': '#163f7d', 'circle-stroke-width': 1.5 } });
        let lit = [], marks = [];
        const shown = () => state.open ?? state.trips?.[0]; // the opened train, or the first result
        // Update once after all synchronous fit, pan and zoom events.
        let pending = false;
        function scheduleNames() {
            if (pending)
                return;
            pending = true;
            requestAnimationFrame(() => { pending = false; names(); });
        }
        function names() {
            const { clientWidth: width, clientHeight: height } = m.getContainer();
            marks.forEach(x => x.remove());
            marks = [];
            const taken = [], t = shown(), ends = t ? [t.train.stops[t.i][0], t.train.stops[t.j][0]] : [state.from, state.to].filter(i => i >= 0);
            for (const i of new Set([...ends, ...lit, ...stations.keys()])) {
                if (marks.length >= 30)
                    break;
                const p = m.project(pos(i)), w = name(i).length * 8 + 24;
                if (p.x < w / 2 || p.y < 34 || p.x + w / 2 > width || p.y > height || (p.x + w / 2 > width - 60 && p.y < 225) || taken.some(q => Math.abs(q.x - p.x) < (q.w + w) / 2 && Math.abs(q.y - p.y) < 34))
                    continue;
                taken.push({ x: p.x, y: p.y, w });
                const b = el('button', name(i), 'pin' + (ends.includes(i) ? ' end' : ''));
                b.type = 'button';
                b.tabIndex = -1;
                b.onclick = e => { e.stopPropagation(); pick(i); };
                marks.push(new ml.Marker({ element: b, anchor: 'bottom', offset: [0, -7] }).setLngLat(pos(i)).addTo(m));
            }
        }
        function draw(fit = false) {
            const t = shown(), s = t?.train.stops, way = t && s ? route(s, t.i, t.j) : [];
            const source = (id) => m.getSource(id);
            source('way').setData(shape([way]));
            source('rest').setData(shape(t && s ? [route(s, 0, t.i), route(s, t.j, s.length - 1)] : []));
            lit.forEach(id => m.setFeatureState({ source: 'dots', id }, { on: false }));
            lit = t && s ? s.slice(t.i, t.j + 1).map(x => x[0]) : [state.from, state.to].filter(i => i >= 0);
            lit.forEach(id => m.setFeatureState({ source: 'dots', id }, { on: true }));
            const pts = way.length ? way : lit.length > 1 ? lit.map(pos) : [];
            if (fit && pts.length) {
                const b = new ml.LngLatBounds(), box = m.getContainer();
                pts.forEach(p => b.extend(p));
                m.fitBounds(b, { padding: 50, pitch: m.getPitch(), bearing: m.getBearing(), maxZoom: 13, animate: false });
                for (let n = 0; n < 12; n++) { // fitBounds ignores the tilt, so centre and step back until it all shows
                    const p = pts.map(q => m.project(q)), xs = p.map(q => q.x), ys = p.map(q => q.y), l = Math.min(...xs), r = Math.max(...xs), u = Math.min(...ys), d = Math.max(...ys);
                    if (l > 40 && r < box.clientWidth - 60 && u > 50 && d < box.clientHeight - 30)
                        break;
                    m.panBy([(l + r - box.clientWidth) / 2, (u + d - box.clientHeight - 20) / 2], { animate: false });
                    if (r - l > box.clientWidth - 110 || d - u > box.clientHeight - 90)
                        m.zoomTo(m.getZoom() - 0.2, { animate: false });
                }
            }
            scheduleNames();
        }
        m.on('moveend', scheduleNames);
        m.on('mouseenter', 'dots', () => m.getCanvas().style.cursor = 'pointer');
        m.on('mouseleave', 'dots', () => m.getCanvas().style.cursor = '');
        m.on('click', e => { const near = m.queryRenderedFeatures([[e.point.x - 14, e.point.y - 14], [e.point.x + 14, e.point.y + 14]], { layers: ['dots'] }).map(f => f.properties.i); const d = (i) => { const p = m.project(pos(i)); return Math.hypot(p.x - e.point.x, p.y - e.point.y); }; if (near.length)
            pick(near.sort((a, b) => d(a) - d(b))[0]); });
        const tilt = $('#tilt');
        tilt.hidden = false;
        tilt.onclick = () => { const on = tilt.getAttribute('aria-pressed') !== 'true'; tilt.setAttribute('aria-pressed', String(on)); m.easeTo({ pitch: on ? 50 : 0, bearing: 0, animate: !calm }); };
        map = { draw };
        if (state.trips)
            draw(true);
        else
            show();
        hint.textContent = '';
    }
    catch (e) {
        map = null;
        instance?.remove();
        $('.find').classList.add('nomap');
        console.error(e);
        hint.textContent = say('The map is not available here. The search still works.', 'এখানে মানচিত্র চালু হচ্ছে না। খোঁজা ঠিকই যাবে।');
    }
}
