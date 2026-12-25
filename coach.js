// Builds the inside of one coach as a Three.js group. All sizes are ESTIMATES, in metres.
// x = across the coach, y = up, z = along it. Seats face -z.
import * as THREE from './vendor/three.module.min.js';

export const SPEC = {
  S_CHAIR: { width: 2.7, height: 2.3, rows: 12, pitch: 0.92, winLow: 0.84, winHigh: 1.5, rowsPerWindow: 1,
    seat: 0xb3262e, seatDark: 0x7f1a21, wall: 0xeee5cf, floor: 0x8b8d86, trim: 0x8f979c },
  SNIGDHA: { width: 2.7, height: 2.3, rows: 11, pitch: 1.05, winLow: 0.8, winHigh: 1.58, rowsPerWindow: 2,
    seat: 0x1f56a8, seatDark: 0x163f7d, wall: 0xf1f3f4, floor: 0x59636e, trim: 0xb9c2c9 }
};

// A cushion shape seen from the side, pulled out across the seat's width.
function slab(points, width) {
  const s = new THREE.Shape(points.map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(s, { depth: width - 0.05, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.025, bevelSegments: 2, curveSegments: 4 });
  g.rotateY(Math.PI / 2); g.translate(-(width - 0.05) / 2, 0, 0);
  return g;
}

export function buildCoach(kind) {
  const c = SPEC[kind], ac = kind === 'SNIGDHA', half = c.width / 2;
  const length = c.rows * c.pitch + 1.9, group = new THREE.Group(), bins = new Map(), fans = [];
  const mat = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o });
  const M = {
    seat: mat(c.seat), dark: mat(c.seatDark), wall: mat(c.wall), floor: mat(c.floor), trim: mat(c.trim),
    ceil: mat(0xfbfbf8, { emissive: 0x55554f }), frame: mat(0x4a5258), white: mat(0xf7f7f2), black: mat(0x20252a), aisle: mat(ac ? 0x39424c : 0x74766f),
    light: new THREE.MeshBasicMaterial({ color: 0xfffdf0 }), door: mat(ac ? 0xcfd6da : 0xb9a98a),
    glass: mat(0x9cc6dd, { transparent: true, opacity: ac ? 0.22 : 0.1, depthWrite: false })
  };
  const cube = new THREE.BoxGeometry(1, 1, 1), dummy = new THREE.Object3D();
  const put = (geo, m, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0) => {
    const key = geo.uuid + m.uuid;
    if (!bins.has(key)) bins.set(key, { geo, m, list: [] });
    dummy.position.set(x, y, z); dummy.scale.set(sx, sy, sz); dummy.rotation.set(rx, 0, 0); dummy.updateMatrix();
    bins.get(key).list.push(dummy.matrix.clone());
  };
  const box = (m, w, h, d, x, y, z, rx) => put(cube, m, x, y, z, w, h, d, rx);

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

  // Seats, two on each side
  const w = 0.47, tilt = ac ? 0.27 : 0.17, top = ac ? 1.2 : 1.1;
  const cushion = slab([[0.02, 0.36], [0.47, 0.39], [0.49, 0.45], [0.44, 0.49], [0.02, 0.46]], w);
  const back = slab([[0.05, 0.46], [-0.07, 0.42], [-tilt - 0.03, top - 0.03], [-tilt, top], [-tilt + 0.04, top - 0.05], [-tilt * 0.45 + 0.05, 0.78]], w);
  const cover = slab([[-tilt + 0.095, top - 0.2], [-tilt + 0.05, top - 0.04], [-tilt, top + 0.014], [-tilt - 0.042, top - 0.025], [-tilt + 0.0, top - 0.2]], w - 0.08);
  for (let i = 0; i < c.rows; i++) for (const s of [-1, 1]) for (const k of [0, 1]) {
    const x = s * (half - 0.3 - k * 0.5), z = rowZ(i);
    put(cushion, M.seat, x, 0, z); put(back, M.seat, x, 0, z);
    if (ac) put(cover, M.white, x, 0, z);
    box(M.dark, w - 0.08, 0.14, 0.36, x, 0.28, z - 0.23);
    box(M.frame, 0.05, 0.24, 0.3, x, 0.12, z - 0.23);
    for (const e of [-1, 1]) {
      box(ac ? M.dark : M.frame, 0.045, 0.045, 0.4, x + e * 0.25, 0.66, z - 0.18);
      box(M.frame, 0.03, 0.26, 0.04, x + e * 0.25, 0.53, z - 0.3);
    }
    if (ac) box(M.frame, w - 0.1, 0.2, 0.018, x, 0.82, z + 0.17, -0.24); // tray on the seat's back
    box(M.trim, w - 0.06, 0.03, 0.03, x, 0.14, z + 0.06); // foot bar
  }

  // Ceiling fans, only where there is no AC
  if (!ac) {
    const hub = new THREE.CylinderGeometry(0.05, 0.06, 0.09, 10), ring = new THREE.TorusGeometry(0.2, 0.007, 5, 24);
    for (let i = 1; i < c.rows; i += 3) for (const s of [-1, 1]) {
      const f = new THREE.Group(), spin = new THREE.Group();
      f.add(new THREE.Mesh(hub, M.frame));
      for (const y of [-0.05, 0.03]) { const r = new THREE.Mesh(ring, M.frame); r.rotation.x = Math.PI / 2; r.position.y = y; f.add(r); }
      for (let b = 0; b < 3; b++) { const m = new THREE.Mesh(cube, M.trim); m.scale.set(0.17, 0.008, 0.06); const a = b * Math.PI * 2 / 3; m.position.set(Math.cos(a) * 0.1, -0.02, -Math.sin(a) * 0.1); m.rotation.y = a; spin.add(m); }
      f.add(spin); f.position.set(s * 0.72, c.height - 0.11, rowZ(i)); group.add(f); fans.push(spin);
    }
  }
  for (const b of bins.values()) {
    const m = new THREE.InstancedMesh(b.geo, b.m, b.list.length);
    b.list.forEach((x, i) => m.setMatrixAt(i, x)); m.instanceMatrix.needsUpdate = true; m.frustumCulled = false;
    if (b.m.transparent) m.renderOrder = 2;
    group.add(m);
  }
  const zr = rowZ(3), seatX = half - 0.3;
  const spots = {
    aisle: { pos: [0, 1.56, rowZ(0) + 0.15], yaw: 0, pitch: -0.16 },
    window: { pos: [-seatX, 1.22, zr - 0.1], yaw: -0.38, pitch: -0.12 },
    inner: { pos: [-(seatX - 0.5), 1.22, zr - 0.1], yaw: -0.12, pitch: -0.1 }
  };
  return { group, fans, spots, length };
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

export function addLights(scene) {
  scene.background = new THREE.Color(0xc4e2f0);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9b3a6, 2.1));
  const sun = new THREE.DirectionalLight(0xfff3da, 1.5); sun.position.set(-4, 5, 2.5); scene.add(sun);
}
