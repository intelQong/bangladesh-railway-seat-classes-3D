// Builds the inside of one coach as a Three.js group. All sizes are ESTIMATES, in metres.
// x = across the coach, y = up, z = along it. Seats face -z.
import * as THREE from './vendor/three.module.min.js';

// Open coaches: rows of chairs, or benches in facing pairs (two rows make one pair).
const CHAIR = { width: 2.7, height: 2.3, rows: 12, pitch: 0.92, winLow: 0.84, winHigh: 1.5, rowsPerWindow: 1, seatW: 0.47, tilt: 0.17, top: 1.1 };
const BENCH = { ...CHAIR, pitch: 0.88, bench: true };
// Cabin coaches: cabins on the left, a corridor on the right. Beds are made up at night and folded by day.
const CABIN = { width: 2.8, height: 2.3, cabins: 5, cabin: 1.95, corridor: 0.72, winLow: 0.84, winHigh: 1.56 };
const BLUE = { seat: 0x1f56a8, seatDark: 0x163f7d, wall: 0xf1f3f4, floor: 0x59636e, trim: 0xb9c2c9 };
const GREEN = { seat: 0x2f6f5e, seatDark: 0x1f4d41, wall: 0xeee8d6, floor: 0x7d7f78, trim: 0x8f979c };
export const SPEC = {
  SHULOV: { ...BENCH, wood: true, seat: 0xb98148, seatDark: 0x7a5230, wall: 0xdde4d3, floor: 0x85877f, trim: 0x8f979c },
  SHOVAN: { ...BENCH, seat: 0xa8483c, seatDark: 0x6f2f28, wall: 0xe9e4d2, floor: 0x85877f, trim: 0x8f979c },
  S_CHAIR: { ...CHAIR, seat: 0xb3262e, seatDark: 0x7f1a21, wall: 0xeee5cf, floor: 0x8b8d86, trim: 0x8f979c },
  F_CHAIR: { ...CHAIR, ...GREEN, rows: 11, pitch: 1.02, seatW: 0.54, tilt: 0.24, top: 1.18, covers: true },
  SNIGDHA: { ...CHAIR, ...BLUE, ac: true, rows: 11, pitch: 1.05, winLow: 0.8, winHigh: 1.58, rowsPerWindow: 2, tilt: 0.27, top: 1.2, covers: true },
  F_SEAT: { ...CABIN, ...GREEN }, F_BERTH: { ...CABIN, ...GREEN, night: true },
  AC_S: { ...CABIN, ...BLUE, ac: true }, AC_B: { ...CABIN, ...BLUE, ac: true, night: true }
};

// A cushion shape seen from the side, pulled out across the seat's width.
function slab(points, width) {
  const s = new THREE.Shape(points.map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(s, { depth: width - 0.05, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.025, bevelSegments: 2, curveSegments: 4 });
  g.rotateY(Math.PI / 2); g.translate(-(width - 0.05) / 2, 0, 0);
  return g;
}

// Materials, plus a way to add many copies of a shape cheaply.
function kit(c, group) {
  const bins = new Map(), mat = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o });
  const M = {
    seat: mat(c.seat), dark: mat(c.seatDark), wall: mat(c.wall), floor: mat(c.floor), trim: mat(c.trim),
    ceil: mat(0xfbfbf8, { emissive: 0x55554f }), frame: mat(0x4a5258), white: mat(0xf7f7f2), black: mat(0x20252a), aisle: mat(c.ac ? 0x39424c : 0x74766f),
    light: new THREE.MeshBasicMaterial({ color: 0xfffdf0 }), door: mat(c.ac ? 0xcfd6da : 0xb9a98a),
    glass: mat(c.night ? 0x1b2c44 : 0x9cc6dd, { transparent: true, opacity: c.ac ? 0.22 : 0.1, depthWrite: false })
  };
  const cube = new THREE.BoxGeometry(1, 1, 1), dummy = new THREE.Object3D();
  const put = (geo, m, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0) => {
    const key = geo.uuid + m.uuid;
    if (!bins.has(key)) bins.set(key, { geo, m, list: [] });
    dummy.position.set(x, y, z); dummy.scale.set(sx, sy, sz); dummy.rotation.set(rx, ry, 0); dummy.updateMatrix();
    bins.get(key).list.push(dummy.matrix.clone());
  };
  const box = (m, w, h, d, x, y, z, rx) => put(cube, m, x, y, z, w, h, d, rx);
  const hub = new THREE.CylinderGeometry(0.05, 0.06, 0.09, 10), ring = new THREE.TorusGeometry(0.2, 0.007, 5, 24);
  const fan = (x, y, z) => { // returns the part that turns
    const f = new THREE.Group(), spin = new THREE.Group();
    f.add(new THREE.Mesh(hub, M.frame));
    for (const h of [-0.05, 0.03]) { const r = new THREE.Mesh(ring, M.frame); r.rotation.x = Math.PI / 2; r.position.y = h; f.add(r); }
    for (let b = 0; b < 3; b++) { const m = new THREE.Mesh(cube, M.trim); m.scale.set(0.17, 0.008, 0.06); const a = b * Math.PI * 2 / 3; m.position.set(Math.cos(a) * 0.1, -0.02, -Math.sin(a) * 0.1); m.rotation.y = a; spin.add(m); }
    f.add(spin); f.position.set(x, y, z); group.add(f); return spin;
  };
  const finish = () => {
    for (const b of bins.values()) {
      const m = new THREE.InstancedMesh(b.geo, b.m, b.list.length);
      b.list.forEach((x, i) => m.setMatrixAt(i, x)); m.instanceMatrix.needsUpdate = true; m.frustumCulled = false;
      if (b.m.transparent) m.renderOrder = 2;
      group.add(m);
    }
  };
  return { M, put, box, fan, finish };
}

export const buildCoach = kind => SPEC[kind].cabins ? buildCabins(SPEC[kind]) : buildOpen(SPEC[kind]);

function buildOpen(c) {
  const ac = c.ac, half = c.width / 2, length = c.rows * c.pitch + 1.9, group = new THREE.Group(), fans = [];
  const { M, put, box, fan, finish } = kit(c, group);

  // Shell
  box(M.floor, c.width, 0.05, length, 0, -0.025, 0);
  box(M.aisle, 0.5, 0.012, length, 0, 0.006, 0);
  box(M.ceil, c.width, 0.05, length, 0, c.height + 0.025, 0);
  const frontZ = -length / 2, wx = half + 0.03;
  const first = length / 2 - 0.75, rowZ = i => first - i * c.pitch;
  for (const s of [-1, 1]) {
    box(M.wall, 0.06, c.winLow, length, s * wx, c.winLow / 2, 0);
    box(M.wall, 0.06, c.height - c.winHigh, length, s * wx, (c.height + c.winHigh) / 2, 0);
    box(M.trim, 0.035, 0.03, length, s * (half - 0.015), c.winLow, 0);
    const span = c.rowsPerWindow * c.pitch, n = Math.floor((length - 0.5) / span), start = n * span / 2, post = ac ? 0.26 : 0.2;
    const h = c.winHigh - c.winLow, my = (c.winHigh + c.winLow) / 2;
    for (let i = 0; i <= n; i++) {
      const z = start - i * span;
      box(M.wall, 0.06, h, post, s * wx, my, z);
      for (const e of [-1, 1]) box(M.frame, 0.045, h, 0.025, s * (half + 0.01), my, z + e * post / 2);
      if (ac) for (const e of [-1, 1]) box(M.dark, 0.05, h + 0.1, 0.1, s * (half - 0.04), my, z + e * (post / 2 - 0.02));
      if (i < n) {
        box(M.glass, 0.01, h, span - post, s * wx, my, z - span / 2);
        if (!ac) { // rails and a half-open shutter
          for (const y of [0.18, 0.34]) box(M.trim, 0.018, 0.018, span - post, s * half, c.winLow + y, z - span / 2);
          for (let k = 0; k < 4; k++) box(M.trim, 0.02, 0.032, span - post, s * (half + 0.012), c.winHigh - 0.02 - k * 0.042, z - span / 2);
        }
      }
    }
    for (const e of [-1, 1]) box(M.wall, 0.06, h, (length - n * span) / 2 + 0.02, s * wx, my, e * (length + n * span) / 4);
    // Luggage rack
    for (let k = 0; k < 4; k++) box(ac ? M.white : M.trim, ac ? 0.1 : 0.022, 0.022, length - 0.3, s * (half - 0.05 - k * 0.11), 1.76 + k * 0.012, 0);
    for (let i = 0; i < c.rows; i += 2) box(M.trim, 0.4, 0.03, 0.03, s * (half - 0.2), 1.74, rowZ(i));
    // Lights
    if (ac) box(M.light, 0.1, 0.02, length - 0.6, s * 0.36, c.height - 0.008, 0);
    else for (let i = 0; i < c.rows; i += 3) box(M.light, 0.09, 0.05, 0.62, s * 0.3, c.height - 0.03, rowZ(i) - c.pitch / 2);
  }
  if (ac) { // cool-air slot down the middle of the ceiling
    box(M.white, 0.34, 0.05, length - 0.5, 0, c.height - 0.025, 0);
    for (let z = frontZ + 0.5; z < -frontZ - 0.4; z += 0.3) box(M.frame, 0.22, 0.008, 0.05, 0, c.height - 0.054, z);
  }
  // End walls, doors
  for (const e of [-1, 1]) {
    const z = e * length / 2;
    box(M.wall, c.width, c.height, 0.06, 0, c.height / 2, z + e * 0.03);
    box(M.frame, 0.78, 1.96, 0.02, 0, 0.98, z - e * 0.008);
    box(M.door, 0.7, 1.9, 0.03, 0, 0.95, z - e * 0.018);
    box(M.black, 0.34, 0.6, 0.02, 0, 1.36, z - e * 0.035);
    box(M.trim, 0.03, 0.2, 0.04, 0.27, 0.98, z - e * 0.045);
  }
  if (ac) { box(M.black, 0.62, 0.36, 0.05, -0.86, 1.78, frontZ + 0.04); box(M.frame, 0.56, 0.3, 0.01, -0.86, 1.78, frontZ + 0.07); }

  if (c.bench) benches(c, { M, put, box }, rowZ); else chairs(c, { M, put, box }, rowZ);
  if (!ac) for (let i = 1; i < c.rows; i += 3) for (const s of [-1, 1]) fans.push(fan(s * 0.72, c.height - 0.11, rowZ(i)));
  finish();

  const seatX = half - c.seatW / 2 - 0.065, eye = c.bench ? rowZ(4) + 0.18 : rowZ(3) - 0.1;
  const spots = {
    aisle: { pos: [0, 1.56, rowZ(0) + 0.15], yaw: 0, pitch: -0.16 },
    window: { pos: [-seatX, 1.22, eye], yaw: -0.38, pitch: c.bench ? -0.2 : -0.12 },
    inner: { pos: [-(seatX - 0.5), 1.22, eye], yaw: -0.12, pitch: c.bench ? -0.2 : -0.1 }
  };
  return { group, fans, spots, length };
}

// Chairs, two on each side of the aisle.
function chairs(c, { M, put, box }, rowZ) {
  const w = c.seatW, tilt = c.tilt, top = c.top, half = c.width / 2;
  const cushion = slab([[0.02, 0.36], [0.47, 0.39], [0.49, 0.45], [0.44, 0.49], [0.02, 0.46]], w);
  const back = slab([[0.05, 0.46], [-0.07, 0.42], [-tilt - 0.03, top - 0.03], [-tilt, top], [-tilt + 0.04, top - 0.05], [-tilt * 0.45 + 0.05, 0.78]], w);
  const cover = slab([[-tilt + 0.095, top - 0.2], [-tilt + 0.05, top - 0.04], [-tilt, top + 0.014], [-tilt - 0.042, top - 0.025], [-tilt + 0.0, top - 0.2]], w - 0.08);
  for (let i = 0; i < c.rows; i++) for (const s of [-1, 1]) for (const k of [0, 1]) {
    const x = s * (half - w / 2 - 0.065 - k * (w + 0.03)), z = rowZ(i);
    put(cushion, M.seat, x, 0, z); put(back, M.seat, x, 0, z);
    if (c.covers) put(cover, M.white, x, 0, z);
    box(M.dark, w - 0.08, 0.14, 0.36, x, 0.28, z - 0.23);
    box(M.frame, 0.05, 0.24, 0.3, x, 0.12, z - 0.23);
    for (const e of [-1, 1]) {
      box(c.covers ? M.dark : M.frame, 0.045, 0.045, 0.4, x + e * (w / 2 + 0.015), 0.66, z - 0.18);
      box(M.frame, 0.03, 0.26, 0.04, x + e * (w / 2 + 0.015), 0.53, z - 0.3);
    }
    if (c.ac) box(M.frame, w - 0.1, 0.2, 0.018, x, 0.82, z + 0.17, -0.24); // tray on the seat's back
    box(M.trim, w - 0.06, 0.03, 0.03, x, 0.14, z + 0.06); // foot bar
  }
}

// Benches for two, in pairs that face each other.
function benches(c, { M, put, box }, rowZ) {
  const w = 1.0, half = c.width / 2, pad = slab([[0.0, 0.4], [0.46, 0.41], [0.47, 0.46], [0.0, 0.46]], w), rest = slab([[0.0, 0.5], [0.05, 0.5], [0.0, 1.06], [-0.05, 1.06]], w);
  for (let i = 0; i < c.rows; i += 2) for (const s of [-1, 1]) for (const f of [1, -1]) { // f = 1 faces forward
    const x = s * (half - w / 2 - 0.04), z = rowZ(i) - c.pitch / 2 + f * 0.72;
    if (c.wood) {
      for (let k = 0; k < 4; k++) box(M.seat, w, 0.03, 0.092, x, 0.445, z - f * (0.06 + k * 0.112));
      for (let k = 0; k < 4; k++) box(M.seat, w, 0.1, 0.026, x, 0.6 + k * 0.135, z + f * (0.01 + k * 0.012), f * 0.09);
      for (const e of [-1, 1]) box(M.dark, 0.05, 0.62, 0.04, x + e * (w / 2 - 0.05), 0.78, z + f * 0.05, f * 0.09);
    } else {
      put(pad, M.seat, x, 0, z, 1, 1, 1, 0, f > 0 ? 0 : Math.PI); put(rest, M.seat, x, 0, z, 1, 1, 1, 0, f > 0 ? 0 : Math.PI);
      box(M.trim, w, 0.03, 0.03, x, 1.09, z + f * 0.035);
    }
    box(M.frame, w - 0.04, 0.035, 0.4, x, 0.39, z - f * 0.23);
    for (const e of [-1, 1]) for (const d of [0.06, 0.4]) box(M.frame, 0.035, 0.38, 0.035, x + e * (w / 2 - 0.06), 0.19, z - f * d);
    box(M.frame, 0.035, 0.66, 0.05, x - s * (w / 2 - 0.0), 0.76, z + f * 0.03, f * 0.07); // end post by the aisle
  }
  if (!c.wood) return;
  const length = c.rows * c.pitch + 1.2; // rails with hand straps, for people standing
  for (const s of [-1, 1]) {
    box(M.trim, 0.025, 0.025, length, s * 0.27, 1.98, 0);
    for (let z = -length / 2 + 0.3; z < length / 2; z += 0.55) { box(M.dark, 0.022, 0.16, 0.03, s * 0.27, 1.89, z); box(M.white, 0.02, 0.025, 0.13, s * 0.27, 1.8, z); }
  }
}

// Closed cabins along a side corridor. By day six people sit; at night there are four beds.
function buildCabins(c) {
  const half = c.width / 2, L = c.cabin, n = c.cabins, length = n * L, group = new THREE.Group(), fans = [];
  const { M, box, fan, finish } = kit(c, group);
  const inner = half - c.corridor, room = inner + half, midX = (inner - half) / 2, H = c.height, winH = c.winHigh - c.winLow, winY = (c.winHigh + c.winLow) / 2;
  box(M.floor, c.width, 0.05, length, 0, -0.025, 0); box(M.ceil, c.width, 0.05, length, 0, H + 0.025, 0);
  box(M.aisle, 0.44, 0.012, length, half - c.corridor / 2, 0.006, 0);
  for (const e of [-1, 1]) { box(M.wall, c.width, H, 0.06, 0, H / 2, e * (length / 2 + 0.03)); box(M.door, 0.56, 1.9, 0.03, half - c.corridor / 2, 0.95, e * (length / 2 - 0.02)); box(M.black, 0.3, 0.55, 0.02, half - c.corridor / 2, 1.36, e * (length / 2 - 0.04)); }
  const W = 1.05, side = (L - W) / 2; // window width, and the wall on each side of it
  for (let k = 0; k < n; k++) {
    const z0 = (k - (n - 1) / 2) * L;
    for (const s of [-1, 1]) { // outer walls with one window per cabin, on both sides of the coach
      const x = s * (half + 0.03), face = s * (half - 0.012);
      box(M.wall, 0.06, c.winLow, L, x, c.winLow / 2, z0); box(M.wall, 0.06, H - c.winHigh, L, x, (H + c.winHigh) / 2, z0);
      for (const e of [-1, 1]) { box(M.wall, 0.06, winH, side, x, winY, z0 + e * (W + side) / 2); box(M.frame, 0.03, winH + 0.05, 0.035, face, winY, z0 + e * W / 2); }
      for (const y of [c.winLow, c.winHigh]) box(M.frame, 0.03, 0.035, W, face, y, z0);
      box(M.glass, 0.01, winH, W, x, winY, z0);
      if (!c.ac) { // rails, and a shutter rolled half up
        for (const y of [0.18, 0.34]) box(M.trim, 0.018, 0.018, W, s * half, c.winLow + y, z0);
        for (let j = 0; j < 4; j++) box(M.trim, 0.02, 0.032, W, face, c.winHigh - 0.03 - j * 0.042, z0);
      }
    }
    if (c.ac) { // curtains and a cool-air grille
      for (const e of [-1, 1]) for (let j = 0; j < 3; j++) box(j % 2 ? M.dark : M.seat, 0.045, winH + 0.16, 0.055, -half + 0.04 + (j % 2) * 0.012, winY, z0 + e * (W / 2 + 0.03 - j * 0.055));
      box(M.trim, 0.03, 0.03, W + 0.3, -half + 0.045, c.winHigh + 0.1, z0);
      box(M.white, 0.5, 0.04, 0.34, midX, H - 0.02, z0); for (let j = 0; j < 5; j++) box(M.frame, 0.42, 0.008, 0.03, midX, H - 0.044, z0 - 0.12 + j * 0.06);
    } else fans.push(fan(midX - 0.1, H - 0.11, z0));
    box(M.light, 0.34, 0.03, 0.1, inner - 0.35, H - 0.02, z0); box(M.light, 0.09, 0.03, 0.4, half - c.corridor / 2, H - 0.02, z0);
    // Wall between the cabin and the corridor. The middle cabin's door is open.
    const D = 0.66, open = k === (n - 1) / 2, wing = (L - D) / 2;
    for (const e of [-1, 1]) { box(M.wall, 0.045, H, wing, inner, H / 2, z0 + e * (D + wing) / 2); box(M.frame, 0.06, 1.98, 0.035, inner, 0.99, z0 + e * D / 2); }
    box(M.wall, 0.045, H - 1.96, D, inner, (H + 1.96) / 2, z0); box(M.frame, 0.06, 0.035, D, inner, 1.97, z0);
    const dz = z0 + (open ? D - 0.04 : 0), dx = inner + 0.04;
    box(M.door, 0.025, 1.92, D, dx, 0.97, dz); box(M.black, 0.03, 0.62, 0.34, dx, 1.42, dz); box(M.trim, 0.045, 0.2, 0.03, dx + 0.01, 1.0, dz + D / 2 - 0.08);
    // Folding table under the window
    box(M.white, 0.42, 0.028, 0.44, -half + 0.22, 0.74, z0); box(M.trim, 0.03, 0.32, 0.03, -half + 0.05, 0.57, z0);
    for (const e of [-1, 1]) { // one long bench or bed on each side; e = 1 faces forward
      const wall = z0 + e * (L / 2 - 0.025), len = room - 0.1, x = midX - 0.01, at = d => wall - e * d;
      box(M.wall, room, H, 0.05, midX, H / 2, z0 + e * L / 2);
      box(M.dark, len, 0.3, 0.52, x, 0.17, at(0.28)); box(M.seat, len, 0.13, 0.62, x, 0.4, at(0.32));
      if (c.night) {
        for (const y of [0.465, 1.5]) { // lower and upper bed: sheet, pillow at the window end, folded blanket at the foot
          if (y > 1) { box(M.frame, len, 0.04, 0.64, x, 1.38, at(0.33)); box(M.seat, len, 0.1, 0.62, x, 1.45, at(0.32)); box(M.trim, 0.9, 0.025, 0.025, x + 0.1, 1.72, at(0.64)); for (const q of [-0.35, 0.55]) box(M.trim, 0.025, 0.24, 0.025, x + q, 1.61, at(0.64)); }
          box(M.white, len - 0.06, 0.022, 0.58, x, y + 0.008, at(0.32)); box(M.white, 0.32, 0.1, 0.46, -half + 0.3, y + 0.06, at(0.32));
          box(M.seat, 0.42, 0.07, 0.5, inner - 0.36, y + 0.05, at(0.32)); box(M.dark, 0.42, 0.012, 0.5, inner - 0.36, y + 0.09, at(0.32));
        }
        for (const q of [0, 0.26]) box(M.trim, 0.028, 1.5, 0.028, inner - 0.32 + q, 0.75, at(0.69)); // ladder
        for (let j = 0; j < 4; j++) box(M.trim, 0.26, 0.028, 0.028, inner - 0.19, 0.3 + j * 0.3, at(0.69));
      } else {
        for (let j = 0; j < 3; j++) { // three places, marked by the back pads
          const w = len / 3, px = x - len / 2 + w * (j + 0.5);
          box(M.seat, w - 0.03, 0.56, 0.09, px, 0.78, at(0.07), e * 0.1); box(M.white, w * 0.62, 0.15, 0.012, px, 0.98, at(0.1), e * 0.1); if (j) box(M.dark, 0.014, 0.012, 0.6, px - w / 2, 0.468, at(0.32));
        }
        box(M.dark, len, 0.58, 0.1, x, 1.62, at(0.09), e * 0.12); box(M.trim, len, 0.03, 0.03, x, 1.34, at(0.08)); // upper bed, folded away
        for (const q of [-0.6, 0.6]) box(M.trim, 0.03, 0.62, 0.02, x + q, 1.62, at(0.15), e * 0.12);
      }
    }
  }
  finish();
  const cabin = { pos: [inner - 0.1, 1.5, 0], yaw: Math.PI / 2, pitch: -0.2 };
  const sit = { pos: [-half + 0.55, 1.16, L / 2 - 0.42], yaw: 0.3, pitch: -0.12 };
  return { group, fans, length, night: !!c.night, spots: c.night
    ? { cabin, lower: { ...sit, yaw: 0.12, pitch: -0.02 }, upper: { pos: [-half + 0.7, 1.95, L / 2 - 0.36], yaw: -0.3, pitch: -0.42 } }
    : { cabin, window: sit, corridor: { pos: [half - c.corridor / 2, 1.55, length / 2 - 0.35], yaw: -0.08, pitch: -0.06 } } };
}

// Fields and trees passing outside.
export function buildOutside() {
  const g = new THREE.Group(), move = new THREE.Group();
  const flat = (color, w, d, x, y, z, p) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ color })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); p.add(m); };
  flat(0x86b45a, 400, 400, 0, -1.32, 0, g);
  const greens = [0x9cc75f, 0x6fa24a, 0xb6cf6a, 0x7fb556], N = 8, LEN = 160;
  for (let i = 0; i < N * 3; i++) for (const s of [-1, 1]) flat(greens[(i * 3 + (s > 0 ? 1 : 0)) % 4], 24, LEN / N - 1.6, s * 19, -1.28, -LEN * 2 + i * LEN / N, move);
  const tree = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: 0x3f7d3a }), 144);
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.16, 1, 5), new THREE.MeshLambertMaterial({ color: 0x6b4f35 }), 144);
  const d = new THREE.Object3D(); let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 48; i++) {
    const x = (i % 2 ? 1 : -1) * (30 + rnd() * 30), z = rnd() * LEN, r = 1.6 + rnd() * 1.8;
    for (const k of [0, 1, 2]) {
      d.position.set(x, 1 + r, z - LEN * 2 + k * LEN); d.scale.set(r, r * 1.15, r); d.updateMatrix(); tree.setMatrixAt(i * 3 + k, d.matrix);
      d.position.set(x, 0, z - LEN * 2 + k * LEN); d.scale.set(1.6, 3, 1.6); d.updateMatrix(); trunk.setMatrixAt(i * 3 + k, d.matrix);
    }
  }
  tree.frustumCulled = trunk.frustumCulled = false; move.add(tree, trunk); g.add(move);
  return { group: g, move, loop: LEN };
}

const DAY = 0xc4e2f0, NIGHT = 0x0b1626;
export function addLights(scene) {
  scene.background = new THREE.Color(DAY);
  const sky = new THREE.HemisphereLight(0xffffff, 0xb9b3a6, 2.1), sun = new THREE.DirectionalLight(0xfff3da, 1.5);
  sun.position.set(-4, 5, 2.5); scene.add(sky, sun);
  // Night trains: no sun, warmer light inside, and dark fields outside.
  return (night, outside) => {
    scene.background.set(night ? NIGHT : DAY); sun.intensity = night ? 0.35 : 1.5;
    sky.intensity = night ? 1.9 : 2.1; sky.color.set(night ? 0xfff1d6 : 0xffffff);
    outside.traverse(m => { if (!m.isMesh) return; m.userData.day ??= m.material.color.clone(); m.material.color.copy(m.userData.day).multiplyScalar(night ? 0.04 : 1); });
  };
}
