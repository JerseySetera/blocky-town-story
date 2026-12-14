// Places and props. All drawn in code, no outside models.
import * as THREE from 'three';
import { mat, rb, at, room, phone, bottle, pizzaBox, suitcase, product } from './models.js';
const grp = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); if (p) p.add(g); return g; };
const cyl = (a, b, h, c, s = 28, o) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, s), mat(c, o)); m.castShadow = m.receiveShadow = true; return m; };
const rnd = (n) => { const x = Math.sin(n * 127.1 + 3.3) * 43758.5453; return x - Math.floor(x); };

export function label(text, w, h, bg = '#fff4e0', fg = '#2a1c24') {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round((512 * h) / w); const g = c.getContext('2d'), L = String(text).split('\n'), font = (s) => `900 ${s}px "Segoe UI Black","Arial Black",sans-serif`;
  g.fillStyle = bg; g.fillRect(0, 0, 512, c.height); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  let s = Math.min(150, (c.height / L.length) * 0.8); g.font = font(s); const m = Math.max(...L.map((l) => g.measureText(l).width)); if (m > 460) s *= 460 / m; g.font = font(s);
  L.forEach((l, i) => g.fillText(l, 256, c.height / 2 + (i - (L.length - 1) / 2) * s * 1.1));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat('#fff', { map: t }));
}
function tree(p, x, z, s = 1) { const g = grp(p, x, 0, z); g.scale.setScalar(s); at(cyl(0.16, 0.22, 1.5, '#8a5a38'), 0, 0.75, 0, g); for (const [a, b, c, d] of [[0, 2.1, 0, 1.5], [0.5, 1.75, 0.2, 1], [-0.5, 1.85, -0.1, 1.05], [0.05, 2.85, 0, 0.95]]) at(rb(d, d * 0.85, d, d > 1.2 ? '#4fa35c' : '#5fb56b', 0.22), a, b, c, g); }
const ground = (g, c, w = 60, d = 40) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(c)); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; at(m, 0, -0.005, 0, g); };
function cloud(g, x, y, z, s) { for (const [a, b, r] of [[0, 0, 2], [1.4, -0.2, 1.4], [-1.4, -0.15, 1.5], [0.4, 0.6, 1.3]]) { const m = rb(r * s, r * 0.6 * s, r * 0.6 * s, '#ffffff', 0.3 * s, { emissive: '#cfe6f5', emissiveIntensity: 0.5 }); m.castShadow = false; at(m, x + a * s, y + b * s, z, g); } }

// The same room at night, with a big ceiling light. A beat's "light" switches it: big, dark, soft (only the little lamp) or fridge.
function night(swap = {}) {
  const r = room(), hex = (c) => '#' + c.getHexString(); r.table.visible = false;
  r.g.traverse((m) => { const c = m.material; if (!c) return; const k = hex(c.color); if (swap[k]) c.color.set(swap[k]); if (k === '#9fdcff') { c.color.set('#1a2858'); c.emissive.set('#2a3f8c'); c.emissiveIntensity = 0.6; } else if (c.emissiveIntensity !== 1) c.emissiveIntensity *= 0.06; });
  for (const [x, y] of [[-2.8, 3.4], [-2.55, 2.95], [-2.1, 3.45], [-1.8, 3.05], [-2.0, 2.3], [-2.7, 2.2]]) at(rb(0.05, 0.05, 0.02, '#fff', 0.01, { emissive: '#fff', emissiveIntensity: 1 }), x, y, -2.88, r.g);
  at(cyl(0.02, 0.02, 2.6, '#3d3d48'), -0.9, 5.55, -1.7, r.g); at(cyl(0.16, 0.46, 0.34, '#3d3d48'), -0.9, 4.25, -1.7, r.g); const bulb = at(new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 18), mat('#fff', { emissive: '#fff6da', emissiveIntensity: 2 })), -0.9, 4.05, -1.7, r.g);
  return { g: r.g, sky: '#1a2240', bounds: [-3.7, 3.7, 12], ground: '#b9794b', night: true, bulb };
}

// Every set returns { g: the 3D group, sky: background colour, bounds: [min x, max x, max z] for the camera }.
// Actors stand around x 0, z 0 and the camera looks from +z, so keep that side clear.
export const SETS = {
  apartment() { const r = room(); r.table.visible = false; return { g: r.g, sky: '#e9b98e', bounds: [-3.7, 3.7, 12], ground: '#b9794b' }; },
  night_room: () => night(), night_next: () => night({ '#f2c9a0': '#a9b8e8', '#eab98c': '#98a8dc', '#e8674f': '#f0b23d', '#f07b5d': '#f7c65a', '#3fa7a0': '#c9567f', '#57c1b5': '#dc7396' }),
  street() {
    const g = new THREE.Group(); ground(g, '#59606e'); at(rb(60, 0.16, 4.2, '#cfc6ba', 0.04), 0, -0.075, 0.2, g);
    for (let i = -14; i <= 14; i++) at(rb(0.03, 0.17, 4.2, '#b3aa9e', 0.01), i * 2, -0.073, 0.2, g);
    at(rb(60, 0.2, 0.2, '#aaa196', 0.05), 0, -0.06, 2.4, g); at(rb(60, 0.03, 0.14, '#ffd35a', 0.01), 0, 0.005, 6, g);
    const C = ['#e8785f', '#f2c14e', '#5fa8a0', '#d88fb2', '#7f93d1', '#c98d5c'], N = ['BAKERY', 'LAUNDRY', 'CAFE', 'BOOKS', 'NOODLES', 'FLOWERS'];
    for (let i = -3; i <= 3; i++) {
      const x = i * 5, h = 6.2 + rnd(i + 9) * 3, c = C[(i + 9) % 6]; at(rb(4.85, h, 3, c, 0.08), x, h / 2, -4, g); at(rb(5, 0.3, 3.2, '#fff3e0', 0.06), x, h, -4, g);
      for (let r = 0; r < 2; r++) for (const s of [-1.35, 0, 1.35]) { at(rb(0.95, 1.15, 0.1, '#fff3e0', 0.03), x + s, 4.1 + r * 1.8, -2.48, g); at(rb(0.78, 0.98, 0.06, '#8fd0f2', 0.02, { emissive: '#5aa9d4', emissiveIntensity: 0.35 }), x + s, 4.1 + r * 1.8, -2.43, g); }
      at(rb(2.1, 1.7, 0.1, '#fff3e0', 0.03), x - 0.9, 1.5, -2.48, g); at(rb(1.9, 1.5, 0.06, '#ffe9bd', 0.02, { emissive: '#ffcf7a', emissiveIntensity: 0.45 }), x - 0.9, 1.5, -2.43, g); at(rb(1.15, 2.4, 0.12, '#4a3a46', 0.04), x + 1.35, 1.2, -2.46, g);
      for (let k = 0; k < 8; k++) { const a = rb(0.58, 0.1, 1, k % 2 ? '#fff8ee' : c, 0.03); a.rotation.x = 0.35; at(a, x - 2.05 + k * 0.585, 2.75, -2.1, g); }
      at(label(N[(i + 9) % 6], 2.6, 0.55, '#2f2732', '#fff4e0'), x, 3.3, -2.44, g);
    }
    for (const x of [-7.4, -2.5, 2.9, 8]) { at(rb(0.9, 0.35, 0.9, '#8a5a38', 0.06), x, 0.17, -1.75, g); tree(g, x, -1.75, 0.95); }
    cloud(g, -6, 13, -14, 1.2); cloud(g, 5, 15, -14, 1.4); return { g, sky: '#9ed8f3', bounds: [-14, 14, 14] };
  },
  park() {
    const g = new THREE.Group(); ground(g, '#78bf62'); at(rb(60, 0.04, 2.6, '#e6cf9d', 0.01), 0, 0.005, 0.6, g); for (let i = 0; i < 22; i++) tree(g, -17 + i * 1.65 + rnd(i) * 0.8, -5 - rnd(i + 40) * 5, 1 + rnd(i + 80) * 0.6);
    const b = grp(g, -2.2, 0, -1.9); for (let i = 0; i < 3; i++) at(rb(2.2, 0.08, 0.2, '#b9794b', 0.03), 0, 0.62, -0.22 + i * 0.22, b); for (let i = 0; i < 2; i++) at(rb(2.2, 0.2, 0.08, '#b9794b', 0.03), 0, 0.95 + i * 0.26, -0.36, b); for (const x of [-0.9, 0.9]) at(rb(0.1, 0.62, 0.6, '#3d3d48', 0.03), x, 0.31, 0, b);
    for (let i = 0; i < 60; i++) { const x = -12 + rnd(i + 3) * 24, z = -4.5 + rnd(i + 200) * 10; if (Math.abs(z - 0.6) < 1.6) continue; at(rb(0.12, 0.12, 0.12, ['#fff', '#ffd35a', '#ff8fc0'][i % 3], 0.04), x, 0.16, z, g); at(rb(0.03, 0.14, 0.03, '#3f8f4c', 0.01), x, 0.07, z, g); }
    cloud(g, -5, 9, -15, 1.1); cloud(g, 6, 11, -15, 1.3); return { g, sky: '#a9def5', bounds: [-14, 14, 14] };
  },
  shop() {
    const g = new THREE.Group(); ground(g, '#e9dfd0', 20, 24);
    for (let i = -6; i <= 6; i++) for (let j = -3; j < 8; j++) if ((i + j) & 1) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat('#d7c8b4')); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; at(m, i, 0, j, g); }
    at(rb(10, 6.6, 0.2, '#7cc0b4', 0.02), 0, 3.3, -3.1, g); for (const s of [-1, 1]) at(rb(0.2, 6.6, 14, '#6cb0a4', 0.02), s * 4.6, 3.3, 3.9, g); at(label('OPEN LATE', 2.4, 0.6, '#e0475b', '#fff8ee'), 0, 4.6, -2.95, g);
    for (const x of [-2.75, 2.75]) for (let r = 0; r < 4; r++) { at(rb(2.8, 0.1, 0.6, '#b9794b', 0.03), x, 0.35 + r * 0.95, -2.7, g); for (let k = 0; k < 8; k++) { const n = k + r * 9 + (x > 0 ? 50 : 0), h = 0.35 + rnd(n) * 0.35; at(rb(0.25, h, 0.3, ['#f2c14e', '#e8785f', '#7f93d1', '#59b06c', '#ff8fc0', '#fff4e0'][Math.floor(rnd(n + 7) * 6)], 0.05), x - 1.2 + k * 0.34, 0.4 + r * 0.95 + h / 2, -2.65, g); } }
    return { g, sky: '#7cc0b4', bounds: [-3.9, 3.9, 12] };
  },
};

// little cubes that float up and fade: green for a bad smell, petals for a nice one
function drift(colors, size, n) {
  return () => { const g = new THREE.Group(), M = []; for (let i = 0; i < n; i++) { const m = rb(size, size, size, colors[i % colors.length], 0.02, { transparent: true, emissive: colors[i % colors.length], emissiveIntensity: 0.25 }); m.castShadow = false; g.add(m); M.push(m); }
    g.userData.tick = (t) => M.forEach((m, i) => { const u = (t * 0.45 + rnd(i + 5)) % 1; m.position.set((rnd(i) - 0.5) * 1.2 + Math.sin(t * 2 + i) * 0.12, u * 2.1, (rnd(i + 20) - 0.5) * 0.5); m.rotation.set(i, t + i, i * 2); m.scale.setScalar(0.4 + u * 0.9); m.material.opacity = Math.min(1, u * 5) * Math.min(1, (1 - u) * 2.2) * 0.95; }); return g; };
}
const bowTie = (g, y, z, s, c = '#ff7a5c') => { for (const d of [-1, 1]) { const l = rb(0.34 * s, 0.22 * s, 0.14 * s, c, 0.07); l.rotation.z = d * 0.45; at(l, d * 0.2 * s, y + 0.1 * s, z, g); } at(rb(0.15 * s, 0.17 * s, 0.17 * s, '#ffd166', 0.05), 0, y + 0.05 * s, z, g); };
export const PROPS = {
  // a made-up stand-in gift box, to be replaced by the real product; "open" is the time the lid comes off
  giftbox() { const g = new THREE.Group(), C = '#1f7f86', R = '#ff7a5c'; at(rb(0.84, 0.05, 0.7, C), 0, 0.025, 0, g); for (const s of [-1, 1]) { at(rb(0.05, 0.5, 0.7, C), s * 0.395, 0.25, 0, g); at(rb(0.84, 0.5, 0.05, C), 0, 0.25, s * 0.325, g); at(rb(0.13, 0.5, 0.02, R), 0, 0.25, s * 0.355, g); }
    for (const [x, z, w, h, c] of [[-0.22, 0, 0.26, 0.5, '#ffd9b8'], [0.06, 0.05, 0.22, 0.58, '#f4ede2'], [0.27, -0.03, 0.18, 0.48, '#ffd166']]) { at(rb(w, h, 0.26, c, 0.04), x, h / 2 + 0.03, z, g); at(rb(w + 0.01, 0.05, 0.27, R), x, h * 0.72, z, g); }
    const lid = grp(g, 0, 0.5, 0); at(rb(0.92, 0.14, 0.78, '#2a979e'), 0, 0.07, 0, lid); at(rb(0.13, 0.15, 0.79, R), 0, 0.072, 0, lid); at(rb(0.93, 0.15, 0.13, R), 0, 0.072, 0, lid); bowTie(lid, 0.15, 0, 1); g.userData.lid = lid; return g; },
  bigbox() { const g = new THREE.Group(), C = '#c9567f', R = '#ffd166'; for (const s of [-1, 1]) { at(rb(0.1, 1.3, 1.7, C), s * 1.25, 0.65, 0, g); at(rb(2.6, 1.3, 0.1, C), 0, 0.65, s * 0.85, g); at(rb(0.16, 0.16, 1.8, '#dc7396'), s * 1.25, 1.28, 0, g); at(rb(2.66, 0.16, 0.16, '#dc7396'), 0, 1.28, s * 0.85, g); } at(rb(0.3, 1.36, 0.04, R), 0, 0.68, 0.92, g); bowTie(g, 1.12, 1, 2.1, '#ffd166'); return g; },
  bow() { const g = new THREE.Group(); bowTie(g, 0, 0, 1.9, '#ff5f7e'); return g; },
  stink: drift(['#8fc24a', '#a9d65c', '#5f8f2c'], 0.24, 16), scent: drift(['#ff9ecb', '#ffd98a', '#ff6fae'], 0.15, 18),
  sock() { const g = new THREE.Group(); at(rb(0.24, 0.44, 0.2, '#f4f0e6'), 0, 0.28, -0.08, g); at(rb(0.24, 0.18, 0.44, '#f4f0e6'), 0, 0.09, 0.06, g); for (const y of [0.34, 0.44]) at(rb(0.25, 0.05, 0.21, '#e0475b'), 0, y, -0.08, g); at(rb(0.25, 0.1, 0.1, '#b9b08a'), 0, 0.09, 0.25, g); return g; },
  phone: () => { const g = phone(); g.scale.setScalar(1.1); return g; }, bottle, pizza_box: pizzaBox, suitcase: () => suitcase().root, product: () => product().g,
  table() { const g = new THREE.Group(); at(cyl(0.62, 0.62, 0.09, '#8a5a38', 48), 0, 0.82, 0, g); at(cyl(0.07, 0.07, 0.8, '#6f4529'), 0, 0.4, 0, g); at(cyl(0.34, 0.38, 0.07, '#6f4529'), 0, 0.04, 0, g); return g; },
  sign(p) { const g = new THREE.Group(); at(rb(0.1, 1.7, 0.1, '#8a5a38', 0.03), 0, 0.85, -0.06, g); at(rb(1.7, 0.95, 0.1, '#8a5a38', 0.05), 0, 1.75, 0, g); at(label(p.text || 'SIGN', 1.56, 0.82), 0, 1.75, 0.055, g); return g; },
  crate() { const g = new THREE.Group(); at(rb(0.9, 0.9, 0.9, '#c98d52', 0.06), 0, 0.45, 0, g); for (const y of [0.12, 0.78]) at(rb(0.96, 0.14, 0.96, '#a86f3b', 0.04), 0, y, 0, g); return g; },
  coin() { const g = new THREE.Group(), c = cyl(0.24, 0.24, 0.07, '#ffd35a', 36, { metalness: 0.5, roughness: 0.3, emissive: '#a86f00', emissiveIntensity: 0.3 }); c.rotation.x = Math.PI / 2; g.add(c); return g; },
  mug() { const g = new THREE.Group(); at(cyl(0.13, 0.12, 0.26, '#e0475b'), 0, 0, 0, g); at(rb(0.05, 0.16, 0.12, '#e0475b', 0.02), 0, 0, 0.16, g); return g; },
  plant() { const g = new THREE.Group(); at(rb(0.5, 0.45, 0.5, '#f7efe2', 0.1), 0, 0.23, 0, g); for (const [x, r] of [[0, 0], [-0.16, 0.5], [0.16, -0.5]]) { const l = rb(0.2, 0.75, 0.14, '#4fa35c', 0.07); l.rotation.z = r; at(l, x, 0.75, 0, g); } return g; },
  balloon(p) { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.SphereGeometry(0.34, 28, 20), mat(p.color || '#e0475b', { roughness: 0.25 })); m.scale.y = 1.15; m.castShadow = true; at(m, 0, 1.3, 0, g); at(cyl(0.008, 0.008, 1, '#fff'), 0, 0.45, 0, g); return g; },
  bed() { const g = new THREE.Group(); at(rb(1.7, 0.4, 2.9, '#8a5a38', 0.08), 0, 0.22, 0, g); at(rb(1.6, 0.28, 2.75, '#fff8ee', 0.12), 0, 0.5, 0, g); at(rb(1.66, 0.2, 1.7, '#5b6fc0', 0.09), 0, 0.62, 0.52, g); at(rb(1.1, 0.22, 0.5, '#ffd166', 0.1), 0, 0.7, -1.05, g); at(rb(1.8, 1.3, 0.16, '#6f4529', 0.07), 0, 0.65, -1.5, g); return g; },
  // a made-up stand-in for the soft evening light, to be replaced by the real product
  bedlamp() { const g = new THREE.Group(); at(cyl(0.2, 0.24, 0.1, '#b98252', 40), 0, 0.05, 0, g); at(cyl(0.055, 0.055, 0.22, '#b98252'), 0, 0.2, 0, g); const s = at(new THREE.Mesh(new THREE.SphereGeometry(0.3, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2), mat('#ffe6bd', { emissive: '#ff9f45', emissiveIntensity: 0.95, side: THREE.DoubleSide })), 0, 0.28, 0, g); s.scale.y = 0.85; at(cyl(0.3, 0.3, 0.03, '#fff0d2', 40, { emissive: '#ffc27a', emissiveIntensity: 1.3 }), 0, 0.285, 0, g); g.userData.glow = { color: '#ffb066', power: 15, y: 0.75, z: 0.75 }; return g; },
  fridge() { // big enough for a surprise; "open" is the time the door swings
    const g = new THREE.Group(), C = '#dfe7ee', W = 2.9, H = 4.1, D = 1.5; at(rb(W, H, 0.12, C), 0, H / 2, -D / 2, g); for (const s of [-1, 1]) at(rb(0.14, H, D, C), s * W / 2, H / 2, 0, g); for (const y of [0.07, H - 0.07]) at(rb(W, 0.14, D, C), 0, y, 0, g);
    at(rb(W - 0.2, H - 0.3, 0.04, '#ffffff', 0.02, { emissive: '#cfeaff', emissiveIntensity: 0.45 }), 0, H / 2, -D / 2 + 0.1, g); for (const s of [-1, 1]) for (const [y, c] of [[2.9, '#e0475b'], [2.1, '#59b06c'], [1.2, '#ffd166']]) { at(rb(0.45, 0.05, 0.7, '#bcd4e2'), s * 1.13, y, -0.25, g); at(rb(0.24, 0.42, 0.24, c), s * 1.16, y + 0.24, -0.2, g); }
    const door = grp(g, -W / 2, 0, D / 2 + 0.07); at(rb(W, H, 0.14, C), W / 2, H / 2, 0, door); at(rb(0.08, 1.2, 0.12, '#8b98a5'), W - 0.22, 2.2, 0.13, door); for (const [x, y, c] of [[0.9, 3, '#ffd166'], [1.3, 2.7, '#ef767a']]) at(rb(0.3, 0.3, 0.03, c), x, y, 0.08, door);
    g.userData.door = door; g.userData.glow = { color: '#e4f5ff', power: 13, y: 2.6, z: 3.6 }; return g; },
  lamp() { const g = new THREE.Group(); at(cyl(0.2, 0.22, 0.06, '#3d3d48'), 0, 0.03, 0, g); at(cyl(0.03, 0.03, 1.6, '#3d3d48'), 0, 0.8, 0, g); at(cyl(0.2, 0.34, 0.42, '#ffe7b3', 28, { emissive: '#ffc873', emissiveIntensity: 0.9 }), 0, 1.75, 0, g); return g; },
};
