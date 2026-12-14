// Original blocky characters, room and props. Nothing here uses Roblox assets, names or avatars.
import * as THREE from 'three';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { drawFace } from './face.js';
import { buildHair } from './hair.js';
export { drawFace };

export const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.72, metalness: 0, ...o });
const EDGE = 0.018; // how soft every block's edge may be: small = crisp cubes
export function rb(w, h, d, c, r = 0.06, o = {}, edge = EDGE) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, edge, w / 2.01, h / 2.01, d / 2.01)), c.isMaterial ? c : mat(c, o));
  m.userData.box = [w, h, d, Math.min(r, edge, w / 2.01, h / 2.01, d / 2.01)]; m.castShadow = m.receiveShadow = true; return m;
}
export const at = (m, x, y, z, p) => { m.position.set(x, y, z); if (p) p.add(m); return m; };
const G = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); if (p) p.add(g); return g; };
const cyl = (r1, r2, h, c, s = 32, o = {}) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, s), mat(c, o)); m.castShadow = m.receiveShadow = true; return m; };

// ---------- faces are drawn on a small canvas every frame ----------
export function makeFace(size = 0.9) {
  const c = document.createElement('canvas'); c.width = c.height = 768;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.userData = { ctx: c.getContext('2d'), tex }; return m;
}
// a small pixel heart made of cubes
export function heart3(u = 0.05, c = '#e8394f') { const g = new THREE.Group(), m = mat(c, { emissive: '#8f1428', emissiveIntensity: 0.4 }); ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'].forEach((r, j) => [...r].forEach((v, i) => { if (v === '1') { const b = new THREE.Mesh(new THREE.BoxGeometry(u, u, u * 1.6), m); at(b, (i - 3) * u, (2.5 - j) * u, 0, g); } })); return g; }

// ---------- head: a soft cylinder. ROUND 2 = true cylinder, higher = squarer ----------
const RX = 0.5, RZ = 0.46, ROUND = 2.35, HH = 0.94;
const surf = (x) => RZ * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(x) / RX), ROUND)), 1 / ROUND);
function skull(c) {
  const b = 0.13, pts = [[0.001, 0]]; for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; pts.push([1 - (b / RX) * (1 - Math.sin(a)), b * (1 - Math.cos(a))]); }
  const g = new THREE.LatheGeometry([...pts, ...pts.slice().reverse().map(([x, y]) => [x, HH - y])].map(([x, y]) => new THREE.Vector2(x, y - HH / 2)), 64, Math.PI), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z) || 1, k = r / Math.pow(Math.pow(Math.abs(x / r), ROUND) + Math.pow(Math.abs(z / r), ROUND), 1 / ROUND); p.setX(i, (x / r) * k * RX); p.setZ(i, (z / r) * k * RZ); }
  g.computeVertexNormals(); const m = new THREE.Mesh(g, mat(c)); m.castShadow = m.receiveShadow = true; return m;
}

// ---------- people: straight square blocks. Knees and elbows still bend, so they can act ----------
// Body proportions follow the author's own skeleton (wide torso, long legs, small head); head kept a little bigger so faces read on a phone.
export const HIP = 1.0, HEAD = 0.78, TORSO = 0.97;
export function person(o) {
  const root = new THREE.Group(), hip = G(root, 0, HIP, 0), w = o.wide || 1;
  const torso = G(hip);
  at(rb(0.98 * w, 0.86, 0.46 * w, o.top, 0.14), 0, 0.43, 0, torso);
  if (o.hoodie) { at(rb(1.02 * w, 0.15, 0.5, o.top2, 0.1), 0, 0.82, -0.02, torso); at(rb(0.42, 0.2, 0.06, o.top2, 0.05), 0, 0.24, 0.23, torso); for (const s of [-1, 1]) at(rb(0.035, 0.24, 0.035, '#fff8ec', 0.015), s * 0.09, 0.66, 0.245, torso); }
  if (o.tee) { // our own drawing: a cat face and three pixel hearts
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    const heart = (px, py, u, col) => { x.fillStyle = col; ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'].forEach((r, j) => [...r].forEach((v, i) => { if (v === '1') x.fillRect(px + i * u, py + j * u, u + 0.5, u + 0.5); })); };
    heart(14, 26, 8, '#e8394f'); heart(186, 14, 8, '#e8394f'); heart(196, 182, 6, '#ff7d92');
    x.fillStyle = '#fff4e6'; x.beginPath(); x.moveTo(62, 70); x.lineTo(100, 98); x.lineTo(156, 98); x.lineTo(194, 70); x.lineTo(198, 160); x.quadraticCurveTo(198, 218, 128, 218); x.quadraticCurveTo(58, 218, 58, 160); x.fill();
    x.fillStyle = '#1d1620'; for (const a of [96, 160]) { x.beginPath(); x.ellipse(a, 148, 9, 13, 0, 0, 7); x.fill(); } x.fillStyle = '#e8394f'; x.beginPath(); x.moveTo(118, 168); x.lineTo(138, 168); x.lineTo(128, 180); x.fill();
    x.strokeStyle = '#1d1620'; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.arc(117, 182, 11, 0, Math.PI); x.moveTo(150, 182); x.arc(139, 182, 11, 0, Math.PI); x.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.56), mat('#fff', { map: t, transparent: true })); at(m, 0, 0.44, 0.2315, torso);
  }
  if (o.cardigan) { for (const s of [-1, 1]) at(rb(0.31 * w, 0.8, 0.5 * w, o.cardigan, 0.09), s * 0.342 * w, 0.45, 0.02, torso); for (let i = 0; i < 3; i++) at(rb(0.06, 0.06, 0.03, '#fff2cf', 0.02), 0, 0.3 + i * 0.18, 0.25 * w, torso); }
  if (o.skirt) at(rb(1.06 * w, 0.46, 0.56 * w, o.skirt, 0.14), 0, -0.12, 0, hip);
  const neck = G(torso, 0, TORSO, 0), head = G(neck); /* no neck: the head sits right on the body */ head.scale.setScalar(HEAD);
  if (o.emblem) at(rb(0.18, 0.18, 0.04, o.emblem), 0.28, 0.6, 0.235, torso);
  if (o.pouch) at(rb(0.24, 0.22, 0.15, o.pouch), 0.32, 0.02, 0.28, torso);
  const skullMesh = at(skull(o.skin), 0, 0.47, 0, head);

  const face = makeFace(0.86); { const g = new THREE.PlaneGeometry(0.86, 0.86, 40, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, surf(p.getX(i)) - RZ); g.computeVertexNormals(); face.geometry = g; } at(face, 0, 0.43, RZ + 0.006, head); face.receiveShadow = false;
  face.userData.skin = o.skin; buildHair(head, o, heart3);
  if (o.tie) { const l = rb(0.15, 0.5, 0.05, '#1d1b22', 0.02); l.rotation.z = 0.16; at(l, 0.12, 0.5, 0.25, torso); for (const s of [-1, 1]) { const k = rb(0.09, 0.3, 0.05, '#1d1b22', 0.02); k.rotation.z = -s * 0.5; at(k, s * 0.14, 0.76, 0.24, torso); } for (let i = -3; i <= 3; i++) at(rb(0.035, 0.035, 0.03, '#dfe3ee', 0.012, { metalness: 0.8, roughness: 0.25 }), i * 0.05 - 0.08, 0.46 + i * i * 0.017, 0.245, torso); }
  if (o.bag) { const st = rb(0.07, 1.0, 0.03, '#1d1b22', 0.012); st.rotation.z = 0.72; at(st, -0.04, 0.5, 0.24, torso); at(rb(0.36, 0.24, 0.16, '#1d1b22', 0.08), 0.18, 0.14, 0.3, torso); at(rb(0.25, 0.2, 0.14, '#f3a552', 0.06), 0.18, 0.31, 0.3, torso); for (const s of [-1, 1]) { const e = rb(0.06, 0.07, 0.06, '#f3a552'); at(e, 0.18 + s * 0.075, 0.44, 0.3, torso); at(rb(0.025, 0.035, 0.01, '#1d1b22', 0.004), 0.18 + s * 0.05, 0.33, 0.372, torso); } }
  for (const c of torso.children) if (c !== neck) { c.position.y *= TORSO / 0.86; if (c.userData.box?.[1] > 0.7) c.scale.y = TORSO / 0.86; }
  const arms = {}, legs = {};
  for (const [k, s] of [['L', -1], ['R', 1]]) {
    const sh = G(torso, s * (0.49 * w + 0.24), TORSO - 0.1, 0), top = o.sleeve || o.top;
    at(rb(0.45, 0.54, 0.42, top), 0, -0.17, 0, sh); if (o.patch) at(rb(0.24, 0.19, 0.04, o.patch), 0, -0.04, 0.22, sh);
    const el = G(sh, 0, -0.42, 0); at(rb(0.446, 0.42, 0.416, o.fore || top), 0, -0.16, 0, el); if (o.cuff) at(rb(0.46, 0.12, 0.43, o.cuff), 0, -0.31, 0, el);
    const hand = G(el, 0, -0.46, 0); at(rb(0.44, 0.2, 0.41, o.skin), 0, 0, 0, hand);
    arms[k] = { sh, el, hand, s };
    const th = G(hip, s * 0.247 * w, 0.02, 0); at(rb(0.46 * w, 0.6, 0.4, o.leg || o.pants), 0, -0.26, 0, th);
    const kn = G(th, 0, -0.51, 0); at(rb(0.456 * w, 0.41, 0.396, o.shin || o.leg || o.pants), 0, -0.12, 0, kn);
    at(rb(0.47 * w, 0.17, 0.5, o.shoe), 0, -0.375, 0.045, kn); at(rb(0.472 * w, 0.05, 0.505, o.sole || '#fff'), 0, -0.485, 0.045, kn);
    legs[k] = { th, kn };
  }
  return { root, hip, torso, neck, head, face, arms, legs };
}
// f = raise forward, s = raise sideways, e = elbow bend, t = twist
export function arm(p, k, f = 0, s = 0.08, e = 0.15, t = 0) { const a = p.arms[k]; a.sh.rotation.set(-f, t * a.s, a.s * s); a.el.rotation.set(-e, 0, 0); }
export function leg(p, k, f = 0, kn = 0) { p.legs[k].th.rotation.x = -f; p.legs[k].kn.rotation.x = kn; }

export function dog() {
  const root = new THREE.Group(), C = '#a86a3d', C2 = '#f1d9b5', body = G(root, 0, 0.42, 0);
  at(rb(0.56, 0.48, 0.86, C, 0.16), 0, 0, 0, body); at(rb(0.4, 0.3, 0.2, C2, 0.09), 0, -0.04, 0.38, body);
  for (const x of [-0.17, 0.17]) for (const z of [-0.28, 0.28]) { at(rb(0.17, 0.34, 0.19, C, 0.06), x, -0.26, z, body); at(rb(0.18, 0.11, 0.22, C2, 0.045), x, -0.37, z + 0.02, body); }
  const tail = G(body, 0, 0.14, -0.42); at(rb(0.13, 0.4, 0.13, C, 0.055), 0, 0.17, -0.04, tail);
  const head = G(body, 0, 0.36, 0.42); at(rb(0.64, 0.54, 0.52, C, 0.16), 0, 0.12, 0, head); at(rb(0.36, 0.26, 0.26, C2, 0.1), 0, 0.02, 0.32, head); at(rb(0.15, 0.11, 0.08, '#231a1a', 0.04, { roughness: 0.25 }), 0, 0.12, 0.45, head);
  const tongue = at(rb(0.13, 0.17, 0.05, '#f07d86', 0.025), 0.04, -0.14, 0.4, head);
  const eyes = []; for (const s of [-1, 1]) { const e = G(head, s * 0.17, 0.2, 0.262); at(rb(0.13, 0.16, 0.03, '#fff', 0.015), 0, 0, 0, e); at(rb(0.085, 0.11, 0.03, '#1d1414', 0.015), 0, -0.01, 0.012, e); eyes.push(e); }
  const ears = [-1, 1].map((s) => { const e = G(head, s * 0.31, 0.34, 0); at(rb(0.13, 0.4, 0.26, '#7b4828', 0.06), s * 0.04, -0.15, 0, e); return e; });
  at(rb(0.6, 0.08, 0.5, '#35b7c9', 0.035), 0, 0.2, 0.3, body);
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.44, 24), mat('#ff5fa2')); at(hat, 0, 0.6, 0, head); at(rb(0.12, 0.12, 0.12, '#ffe14d', 0.05), 0, 0.84, 0, head).name = 'pom'; hat.castShadow = true;
  return { root, body, head, tail, ears, eyes, tongue, hat, pom: head.getObjectByName('pom') };
}
export function cat() {
  const root = new THREE.Group(), C = '#6f7688';
  at(rb(0.46, 0.5, 0.36, C, 0.14), 0, 0.2, 0, root); const head = G(root, 0, 0.62, 0.03);
  at(rb(0.6, 0.48, 0.46, C, 0.15), 0, 0, 0, head); at(rb(0.28, 0.17, 0.1, '#e9ebf1', 0.05), 0, -0.1, 0.22, head); at(rb(0.08, 0.06, 0.05, '#f48ca0', 0.02), 0, -0.04, 0.28, head);
  for (const s of [-1, 1]) { at(rb(0.17, 0.12, 0.14, C), s * 0.2, 0.29, 0, head); at(rb(0.09, 0.1, 0.14, C), s * 0.24, 0.39, 0, head); at(rb(0.15, 0.15, 0.03, '#f7d154', 0.015), s * 0.15, 0.05, 0.232, head); at(rb(0.05, 0.14, 0.03, '#191318', 0.012), s * 0.15, 0.05, 0.246, head); const p = at(rb(0.15, 0.13, 0.2, '#e9ebf1', 0.055), s * 0.17, 0.2, 0.24, root); p.name = 'paw'; }
  const lids = [-1, 1].map((s) => at(rb(0.17, 0.08, 0.04, C, 0.015), s * 0.15, 0.12, 0.243, head));
  return { root, head, lids };
}

// ---------- props ----------
export function product() { // a made-up stand-in, to be replaced by the real product
  const g = new THREE.Group(); at(cyl(0.3, 0.34, 0.26, '#f4ede2', 48, { roughness: 0.4 }), 0, 0.13, 0, g);
  const ring = at(cyl(0.305, 0.305, 0.035, '#ffcf7a', 48, { emissive: '#ffb347', emissiveIntensity: 1.5 }), 0, 0.275, 0, g);
  at(cyl(0.28, 0.3, 0.12, '#b98252', 48), 0, 0.35, 0, g); at(cyl(0.11, 0.11, 0.02, '#5a3a22', 32), 0, 0.415, 0, g);
  return { g, ring };
}
export function phone() { const g = new THREE.Group(); at(rb(0.3, 0.56, 0.05, '#20242f', 0.03), 0, 0, 0, g); at(rb(0.26, 0.5, 0.02, '#bfe4ff', 0.01, { emissive: '#8fd0ff', emissiveIntensity: 0.9 }), 0, 0, 0.022, g); return g; }
export function bottle() { const g = new THREE.Group(); at(rb(0.26, 0.34, 0.18, '#ff8fc0', 0.06, { roughness: 0.2 }), 0, 0, 0, g); at(rb(0.12, 0.1, 0.12, '#ffe9a8', 0.03, { metalness: 0.5, roughness: 0.3 }), 0, 0.22, 0, g); at(rb(0.09, 0.07, 0.16, '#fff', 0.02), 0, 0.3, 0.02, g); return g; }
export function pizzaBox() {
  const g = new THREE.Group(); at(rb(0.95, 0.95, 0.1, '#e2b179', 0.03), 0, 0, 0, g);
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#e2b179'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#d8402f'; x.font = '900 62px "Segoe UI Black"'; x.textAlign = 'center'; x.fillText('PIZZA', 128, 90); x.beginPath(); x.moveTo(128, 225); x.lineTo(70, 125); x.lineTo(186, 125); x.fill(); x.fillStyle = '#ffd35a'; for (const [a, b] of [[110, 145], [146, 148], [128, 180]]) { x.beginPath(); x.arc(a, b, 11, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.88), mat('#fff', { map: t })); p.rotation.y = s > 0 ? 0 : Math.PI; at(p, 0, 0, s * 0.053, g); }
  return g;
}
export function suitcase() {
  const root = new THREE.Group(), C = '#e0475b'; at(rb(1.25, 1.36, 0.62, C, 0.12), 0, 0.8, 0, root);
  for (const x of [-0.32, 0, 0.32]) at(rb(0.07, 1.2, 0.66, '#c43349', 0.03), x, 0.8, 0, root);
  for (const x of [-0.46, 0.46]) at(rb(0.16, 0.16, 0.5, '#2a2b33', 0.07), x, 0.08, 0, root);
  const lid = G(root, 0, 1.47, -0.3); at(rb(1.25, 0.12, 0.62, C, 0.055), 0, 0.03, 0.3, lid); at(rb(0.5, 0.07, 0.07, '#2a2b33', 0.03), 0, 0.2, 0.3, lid); for (const x of [-0.22, 0.22]) at(rb(0.06, 0.16, 0.07, '#2a2b33', 0.025), x, 0.14, 0.3, lid);
  return { root, lid };
}

export function room() {
  const g = new THREE.Group(), W = '#f2c9a0', H = 6.6, Z = -3;
  const wall = (x0, x1, y0, y1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, 0.2), mat(W)); m.receiveShadow = true; at(m, (x0 + x1) / 2, (y0 + y1) / 2, Z - 0.1, g); };
  wall(-4.2, 1.45, 0, H); wall(1.45, 2.95, 3.3, H); wall(2.95, 4.2, 0, H);
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, H, 14), mat('#eab98c')); m.receiveShadow = true; at(m, s * 4.3, H / 2, 3.9, g); }
  for (let i = 0; i < 14; i++) at(rb(0.6, 0.1, 14, i % 2 ? '#b9794b' : '#c38556', 0.015), -3.9 + i * 0.6, -0.05, 3.9, g);
  at(rb(5.6, 0.22, 0.08, '#fff3e0', 0.02), -1.38, 0.11, Z + 0.04, g); at(rb(1.2, 0.22, 0.08, '#fff3e0', 0.02), 3.6, 0.11, Z + 0.04, g);
  // rug
  const rug = at(cyl(1.9, 1.9, 0.04, '#3fa7a0', 48), 0.1, 0.02, 0.5, g); rug.castShadow = false; const r2 = at(cyl(1.5, 1.5, 0.045, '#57c1b5', 48), 0.1, 0.022, 0.5, g); r2.castShadow = false;
  // window and curtains
  at(rb(1.7, 2.0, 0.1, '#fff8ee', 0.04), -2.35, 2.75, Z + 0.04, g); at(rb(1.5, 1.8, 0.06, '#9fdcff', 0.01, { emissive: '#7cc9ff', emissiveIntensity: 0.65 }), -2.35, 2.75, Z + 0.08, g); at(rb(0.08, 1.8, 0.1, '#fff8ee', 0.02), -2.35, 2.75, Z + 0.1, g); at(rb(1.5, 0.08, 0.1, '#fff8ee', 0.02), -2.35, 2.75, Z + 0.1, g);
  at(rb(2.6, 0.08, 0.08, '#8a5a38', 0.03), -2.35, 3.95, Z + 0.3, g);
  const cur = []; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const p = G(g, -2.35 + s * (1.12 - i * 0.17), 3.92, Z + 0.28); at(rb(0.17, 2.75, 0.13, i % 2 ? '#e8674f' : '#f07b5d', 0.05), 0, -1.38, 0, p); cur.push(p); }
  // shelf
  at(rb(1.8, 0.1, 0.5, '#8a5a38', 0.03), 0.15, 2.5, Z + 0.26, g); at(rb(1.8, 0.1, 0.5, '#8a5a38', 0.03), 0.15, 3.55, Z + 0.26, g);
  [['#4d7dd8', 0.52], ['#f0b23d', 0.44], ['#59b06c', 0.56], ['#d95454', 0.48]].forEach(([c, h], i) => at(rb(0.13, h, 0.34, c, 0.02), -0.6 + i * 0.145, 2.55 + h / 2, Z + 0.27, g));
  at(rb(0.3, 0.28, 0.3, '#f7efe2', 0.08), 0.8, 2.69, Z + 0.27, g); for (const [x, y, r] of [[0, 0.3, 0], [-0.13, 0.24, 0.5], [0.13, 0.24, -0.5]]) { const l = rb(0.15, 0.4, 0.1, '#4fa35c', 0.05); l.rotation.z = r; at(l, 0.8 + x, 2.69 + y, Z + 0.27, g); }
  at(rb(0.55, 0.42, 0.06, '#fff', 0.02), -0.3, 3.82, Z + 0.3, g); at(rb(0.46, 0.33, 0.03, '#7fc6a4', 0.01), -0.3, 3.82, Z + 0.33, g); at(rb(0.34, 0.5, 0.34, '#6f8ee0', 0.1), 0.6, 3.85, Z + 0.26, g);
  // sofa on the left, floor lamp
  const sofa = G(g, -3.05, 0, -0.9); sofa.rotation.y = Math.PI / 2; at(rb(2.4, 0.5, 1.1, '#5b6fc0', 0.14), 0, 0.42, 0, sofa); at(rb(2.4, 0.95, 0.34, '#5b6fc0', 0.14), 0, 0.95, -0.46, sofa); for (const s of [-1, 1]) { at(rb(0.32, 0.8, 1.15, '#4d60ad', 0.13), s * 1.2, 0.6, 0, sofa); at(rb(0.5, 0.5, 0.2, s > 0 ? '#ffd166' : '#ef7d6a', 0.1), s * 0.7, 0.9, -0.2, sofa); }
  at(cyl(0.3, 0.34, 0.08, '#3d3d48'), 3.55, 0.04, -1.4, g); at(cyl(0.035, 0.035, 3.1, '#3d3d48'), 3.55, 1.6, -1.4, g); at(cyl(0.28, 0.46, 0.55, '#ffe7b3', 32, { emissive: '#ffc873', emissiveIntensity: 0.9 }), 3.55, 3.3, -1.4, g);
  // fairy lights
  const bulbs = []; for (let i = 0; i < 17; i++) { const u = i / 16, x = -3.9 + u * 7.8, y = 5.35 - Math.sin((u * 3 % 1) * Math.PI) * 0.5, c = ['#ffd166', '#ef767a', '#7bdff2', '#b2f7a0'][i % 4]; bulbs.push(at(rb(0.13, 0.17, 0.13, c, 0.05, { emissive: c, emissiveIntensity: 0.8 }), x, y, Z + 0.2, g)); }
  // door and hallway
  for (const x of [1.4, 3.0]) at(rb(0.14, 3.42, 0.28, '#fff3e0', 0.03), x, 1.68, Z, g); at(rb(1.74, 0.14, 0.28, '#fff3e0', 0.03), 2.2, 3.37, Z, g);
  const hall = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), mat('#c99a72', { emissive: '#5a3a22', emissiveIntensity: 0.4 })); at(hall, 2.2, 2.6, Z - 2.6, g); const hf = new THREE.Mesh(new THREE.PlaneGeometry(6, 2.8), mat('#a56d45')); hf.rotation.x = -Math.PI / 2; at(hf, 2.2, -0.01, Z - 1.3, g);
  const door = G(g, 2.93, 0, Z); at(rb(1.44, 3.26, 0.12, '#3f8f86', 0.03), -0.73, 1.64, 0, door); for (const y of [0.95, 2.4]) at(rb(1.0, 1.1, 0.05, '#51a69c', 0.02), -0.73, y, 0.06, door); at(rb(0.14, 0.14, 0.16, '#ffd166', 0.06, { metalness: 0.6, roughness: 0.3 }), -1.28, 1.62, 0.12, door);
  // little table
  const table = G(g, -0.2, 0, 1.0); at(cyl(0.62, 0.62, 0.09, '#8a5a38', 48), 0, 0.82, 0, table); at(cyl(0.07, 0.07, 0.8, '#6f4529'), 0, 0.4, 0, table); at(cyl(0.34, 0.38, 0.07, '#6f4529'), 0, 0.04, 0, table);
  return { g, cur, door, table, bulbs };
}
