// Page behaviour: language, fares, seat plans, photos and the 3D view.
import { NONSTOP, price } from './js/trips.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, SVG = 'http://www.w3.org/2000/svg';
const store = { get: k => { try { return localStorage.getItem('seatguide.' + k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('seatguide.' + k, v); } catch { /* private mode */ } } };
const lang = () => root.dataset.lang, say = (en, bn) => lang() === 'bn' ? bn : en;
const taka = n => say('Tk ' + n.toLocaleString('en-US'), n.toLocaleString('bn-BD') + ' টাকা');
const day = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(say('en-GB', 'bn-BD'), { day: 'numeric', month: 'long', year: 'numeric' }); };
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const ORDER = ['SHULOV', 'SHOVAN', 'S_CHAIR', 'F_CHAIR', 'F_SEAT', 'SNIGDHA', 'AC_S', 'F_BERTH', 'AC_B'];
const state = { code: 'SNIGDHA', spot: 'aisle', routes: null, route: null, photos: [] };

// ---- Seat plans, seen from above ----
const PLANS = {
  open: { en: 'From above: two chairs, aisle, two chairs', bn: 'ওপর থেকে: দুটি চেয়ার, মাঝের পথ, দুটি চেয়ার' },
  cabseat: { en: 'From above: people sit facing each other in a cabin', bn: 'ওপর থেকে: কেবিনে মুখোমুখি বসার আসন' },
  cabbed: { en: 'From the side: beds one above the other in a cabin', bn: 'পাশ থেকে: কেবিনে একটির ওপর আরেকটি বিছানা' },
  bench: { en: 'From above: benches shared by several people', bn: 'ওপর থেকে: কয়েকজন মিলে বসার বেঞ্চ' }
};
function drawPlan(box) {
  const kind = box.dataset.plan, caption = say(PLANS[kind].en, PLANS[kind].bn);
  if (box.querySelector('svg')) {
    box.querySelector('p').textContent = caption;
    return;
  }
  const s = document.createElementNS(SVG, 'svg');
  s.setAttribute('viewBox', '0 0 300 170'); s.setAttribute('aria-hidden', 'true');
  const r = (x, y, w, h, o = 1, rx = 5) => { const e = document.createElementNS(SVG, 'rect'); for (const [k, v] of Object.entries({ x, y, width: w, height: h, rx, opacity: o, fill: 'currentColor' })) e.setAttribute(k, v); s.append(e); };
  if (kind === 'open') for (let c = 0; c < 6; c++) for (const y of [14, 47, 96, 129]) { r(18 + c * 46, y, 30, 27); r(18 + c * 46, y, 7, 27, .55); }
  if (kind === 'bench') for (let c = 0; c < 3; c++) for (const y of [14, 98]) { r(18 + c * 94, y, 20, 58); r(62 + c * 94, y, 20, 58); }
  if (kind === 'cabseat') for (const c of [0, 1]) { const x = 14 + c * 140; r(x, 12, 132, 4, .5, 0); r(x, 12, 4, 112, .5, 0); r(x + 128, 12, 4, 112, .5, 0); r(x, 120, 44, 4, .5, 0); r(x + 88, 120, 44, 4, .5, 0); for (const y of [22, 53, 84]) { r(x + 10, y, 32, 27); r(x + 90, y, 32, 27); } }
  if (kind === 'cabbed') { r(20, 10, 4, 150, .5, 0); r(276, 10, 4, 150, .5, 0); for (const x of [30, 164]) for (const y of [48, 118]) { r(x, y, 106, 17); r(x + (x < 100 ? 4 : 80), y - 11, 22, 10, .55); } r(149, 22, 3, 138, .3, 0); }
  box.replaceChildren(s, el('p', caption));
}

// ---- Fares ----
// Uses the train finder's distances and fare rule where it has them, so both pages show the same price.
function currentFares(r, km) {
  const sells = n => (!r.only || r.only.includes(n)) && !r.except?.includes(n);
  const row = km.pairs[[r.from, r.to].sort().join('|')]?.find(([, trains]) => trains.some(sells));
  if (!row) return r;
  const trains = row[1].filter(sells), codes = new Set([...Object.keys(r.fares), ...trains.flatMap(n => km.classes[n] || [])]);
  return { ...r, current: true, sourceName: 'Smart Route BD', sourceUrl: 'https://smartroutebd.com/', fares: Object.fromEntries([...codes].map(c => [c, price(c, row[0], trains.every(n => NONSTOP.includes(n)))])) };
}
function showFares() {
  const big = $('#bigfare'), sel = $('#route');
  if (!state.routes) { big.replaceChildren(el('small', say('Fares could not be loaded.', 'ভাড়া লোড করা যায়নি।'))); return; }
  const r = state.routes.find(x => x.id === state.route) || state.routes[0], name = say(r.en, r.bn);
  sel.replaceChildren(...state.routes.map(x => { const o = el('option', say(x.en, x.bn)); o.value = x.id; o.selected = x === r; return o; }));
  const status = r.current ? say('Bangladesh Railway fare, December 2026.', 'বাংলাদেশ রেলওয়ের ভাড়া, ডিসেম্বর ২০২৬।') : r.confirmed && r.checkedOn ? say('Checked on the official ticket site on ', 'সরকারি টিকিট সাইটে দেখা হয়েছে: ') + day(r.checkedOn) : say('Reported fare from ', 'সংবাদ বা গাইডে প্রকাশিত ভাড়া, কার্যকর ') + day(r.effective) + say('. Not yet confirmed.', '। এখনো নিশ্চিত করা হয়নি।');
  const f = r.fares[state.code];
  big.replaceChildren(document.createTextNode(taka(f || price(state.code, 200))), el('small', f ? status : say('Example for 200 km. We have no fare for this class on the route below.', '২০০ কিমির উদাহরণ। নিচের পথে এই শ্রেণির ভাড়া আমাদের কাছে নেই।')));
  $('#routename').textContent = name;
  const list = ORDER.filter(c => r.fares[c]).sort((a, b) => r.fares[a] - r.fares[b]), max = Math.max(...list.map(c => r.fares[c]));
  $('#bars').replaceChildren(...list.map(c => { const d = el('div', '', 'bar'), v = el('span', taka(r.fares[c])); d.dataset.c = c; v.style.width = Math.max(28, r.fares[c] / max * 100) + '%'; d.append(el('b', c), v); return d; }));
  const src = $('#faresource'); src.replaceChildren(document.createTextNode(status + ' ' + say('Source: ', 'সূত্র: ')));
  if (/^https:\/\//.test(r.sourceUrl || '')) { const a = el('a', r.sourceName); a.href = r.sourceUrl; src.append(a); } else src.append(r.sourceName || '');
  for (const art of $$('article')) { const v = r.fares[art.dataset.code]; $('[data-fare]', art).replaceChildren(el('span', (v ? name : say('Example for 200 km', '২০০ কিমির উদাহরণ')) + ':'), ' ', el('span', taka(v || price(art.dataset.code, 200)))); }
}

// ---- Photos: shown only with permission written down ----
function showPhotos() {
  for (const art of $$('article')) {
    const ok = state.photos.filter(p => p.class === art.dataset.code && p.permission === true && p.credit && p.permissionNote && /^photos\/[\w-]+\.(jpe?g|png|webp)$/i.test(p.file || ''));
    const box = $('[data-photo]', art); box.replaceChildren();
    for (const p of ok) {
      const f = el('figure'), i = el('img'); i.src = p.file; i.loading = 'lazy'; i.alt = say('Inside ', 'ভেতরের ছবি: ') + art.dataset.code + (p.train ? ', ' + p.train : '');
      f.append(i, el('figcaption', [p.train, p.date && /^\d{4}-\d\d-\d\d$/.test(p.date) ? day(p.date) : '', say('Photo: ', 'ছবি: ') + p.credit].filter(Boolean).join(' · '))); box.append(f);
    }
  }
}

// ---- Language ----
function setLang(l) {
  root.dataset.lang = root.lang = l; store.set('lang', l);
  for (const b of $$('[data-set-lang]')) b.setAttribute('aria-pressed', b.dataset.setLang === l);
  for (const b of $$('[data-label-bn]')) b.setAttribute('aria-label', say(b.dataset.labelEn, b.dataset.labelBn));
  $$('[data-plan]').forEach(drawPlan); showFares(); showPhotos(); still(); if (view) view.hint();
}

// ---- Choosing a class and a place to look from ----
const SPOTS = { open: ['aisle', 'window', 'inner'], bench: ['aisle', 'window', 'inner'], cabseat: ['cabin', 'window', 'corridor'], cabbed: ['cabin', 'lower', 'upper'] };
const article = code => $(`article[data-code=${code}]`);
let view = null;
function still() { // the drawing behind the 3D view, for when 3D can't start
  const art = article(state.code), i = $('#still'), src = `img/${art.id}.jpg`; if (i.getAttribute('src') !== src) i.src = src;
  i.alt = say('Drawing of the inside: ', 'ভেতরের আঁকা ছবি: ') + state.code + ', ' + $('.short .' + lang(), art).textContent;
}
function pick(code, spot = state.spot) {
  const art = article(code), spots = SPOTS[$('[data-plan]', art).dataset.plan];
  if (!spots.includes(spot)) spot = spots[0];
  const changed = state.code !== code;
  state.code = code; state.spot = spot;
  for (const b of $$('[data-class]')) b.setAttribute('aria-pressed', b.dataset.class === code);
  for (const b of $$('[data-spot]')) { b.hidden = !spots.includes(b.dataset.spot); b.setAttribute('aria-pressed', b.dataset.spot === spot); }
  $('#classname').replaceChildren(...$$('h3 span', art).flatMap(s => [s.cloneNode(true), ' ']));
  $('#classshort').replaceChildren(...$$('.short span', art).map(s => s.cloneNode(true)));
  $('#viewer').dataset.code = code; still();
  if (changed) showFares();
  view?.go();
}

$$('[data-set-lang]').forEach(b => b.onclick = () => setLang(b.dataset.setLang));
$$('[data-class]').forEach(b => b.onclick = () => pick(b.dataset.class));
$$('[data-spot]').forEach(b => b.onclick = () => pick(state.code, b.dataset.spot));
$$('[data-look]').forEach(b => b.onclick = () => { pick(b.dataset.look); $('#viewer').scrollIntoView({ block: 'start' }); });
$('#route').onchange = e => { state.route = e.target.value; store.set('route', state.route); showFares(); };

const saved = store.get('lang');
state.route = store.get('route');
setLang(saved === 'bn' || saved === 'en' ? saved : 'bn');
const load = f => fetch(f).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
const linked = $$('article').find(x => '#' + x.id === location.hash);
if (linked) { // came from a class link in the train finder
  pick(linked.dataset.code);
  if (performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') { // stay on that class while fonts and drawings load
    const hold = new ResizeObserver(() => linked.scrollIntoView({ behavior: 'instant' })), stop = () => hold.disconnect();
    hold.observe(document.body); setTimeout(stop, 3000);
    for (const e of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(e, stop, { once: true, passive: true });
  }
}
Promise.all([load('data/fares.json'), load('data/fare-km.json').catch(() => ({ pairs: {}, classes: {} }))])
  .then(([d, km]) => { state.routes = d.routes.map(r => currentFares(r, km)); showFares(); }).catch(() => showFares());
load('data/photos.json').then(d => { state.photos = d.photos || []; showPhotos(); }).catch(() => {});

// ---- 3D view. If it can't start, the still drawing stays. ----
async function start3D() {
  const stage = $('#stage'), hint = $('#hint');
  const [THREE, { buildCoach, buildOutside, addLights }] = await Promise.all([import('./vendor/three.module.min.js'), import('./coach.js')]);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, 0.05, 300);
  const setNight = addLights(scene); cam.rotation.order = 'YXZ';
  const outside = buildOutside(); scene.add(outside.group);
  const coaches = {}, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const look = { yaw: 0, pitch: 0, ty: 0, tp: 0 }, target = new THREE.Vector3();
  const motion = $('#motion');
  let paused = calm;
  motion.hidden = calm;
  motion.onclick = () => {
    paused = !paused;
    $('.en', motion).textContent = paused ? 'Resume motion' : 'Pause motion';
    $('.bn', motion).textContent = paused ? 'গতি চালু করুন' : 'গতি থামান';
    wake();
  };
  let used = false, seen = true, last = 0, shown = '', raf = 0;
  const wake = () => { if (!raf && seen && !document.hidden) raf = requestAnimationFrame(frame); };
  const clamp = () => { look.tp = Math.max(-1.1, Math.min(0.9, look.tp)); };
  const turn = (y, p) => { look.ty += y; look.tp += p; clamp(); if (!used) { used = true; hint.hidden = true; } wake(); };
  function go() {
    const c = coaches[state.code] ||= buildCoach(state.code);
    for (const [k, v] of Object.entries(coaches)) { if (!v.group.parent) scene.add(v.group); v.group.visible = k === state.code; }
    const s = c.spots[state.spot]; target.set(...s.pos);
    look.yaw = Math.atan2(Math.sin(look.yaw), Math.cos(look.yaw)); look.ty = s.yaw; look.tp = s.pitch;
    if (shown !== state.code || paused) { cam.position.copy(target); look.yaw = look.ty; look.pitch = look.tp; } // a new coach starts at once, a new place glides
    if (shown !== state.code) { shown = state.code; setNight(!!c.night, outside.group); }
    wake();
  }
  function frame(t) {
    raf = 0; const dt = Math.min(0.05, (t - last) / 1000 || 0.016), k = paused ? 1 : 1 - Math.exp(-dt * 7); last = t;
    cam.position.lerp(target, k); look.yaw += (look.ty - look.yaw) * k; look.pitch += (look.tp - look.pitch) * k;
    cam.rotation.set(look.pitch, look.yaw, 0);
    if (!paused) { outside.move.position.z = (outside.move.position.z + dt * 13) % outside.loop; for (const f of coaches[state.code].fans) f.rotation.y += dt * 9; }
    renderer.render(scene, cam); if (!paused) wake();
  }
  function size() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h * 1.2 ? 72 : 62; cam.updateProjectionMatrix(); wake(); }
  stage.insertBefore(renderer.domElement, hint);
  renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); seen = false; stage.classList.remove('on'); });
  let drag = null;
  stage.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; drag = { x: e.clientX, y: e.clientY }; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener('pointermove', e => { if (!drag) return; turn((e.clientX - drag.x) * 0.0052, e.pointerType === 'mouse' ? (e.clientY - drag.y) * 0.004 : 0); drag = { x: e.clientX, y: e.clientY }; });
  for (const n of ['pointerup', 'pointercancel']) stage.addEventListener(n, () => { drag = null; });
  const STEP = { left: [0.45, 0], right: [-0.45, 0], up: [0, 0.25], down: [0, -0.25] };
  $$('[data-turn]').forEach(b => b.onclick = () => turn(...STEP[b.dataset.turn]));
  stage.addEventListener('keydown', e => { const s = STEP[e.key.replace('Arrow', '').toLowerCase()]; if (s && e.key.startsWith('Arrow')) { e.preventDefault(); turn(...s); } });
  new ResizeObserver(size).observe(stage);
  new IntersectionObserver(x => { seen = x[0].isIntersecting; last = 0; wake(); }).observe(stage);
  document.addEventListener('visibilitychange', wake);
  view = { go, hint: () => { hint.textContent = say('Drag to look around', 'চারপাশ দেখতে টেনে ঘোরান'); } };
  view.hint(); go(); size(); $('#turn').hidden = false; stage.classList.add('on');
}
// Wait for fragment navigation so readers jumping to a class skip the WebGL download.
const viewerObserver = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return;
  viewerObserver.disconnect();
  start3D().catch(() => {
    $('.spots').hidden = true;
    $('#motion').hidden = true;
    $('#stage').removeAttribute('tabindex');
    $('#stage').removeAttribute('role');
    $('#stage').removeAttribute('aria-label');
    $('#hint').textContent = say('3D is not available here, so this is a still drawing.', 'এখানে থ্রিডি চলছে না, তাই স্থির ছবি দেখানো হচ্ছে।');
  });
});
if (location.hash) {
  window.addEventListener('load', () => viewerObserver.observe($('#stage')), { once: true });
} else {
  viewerObserver.observe($('#stage'));
}
