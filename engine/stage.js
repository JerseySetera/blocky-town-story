// Acts out a plan. Every frame depends only on the time t, so renders are repeatable.
import * as THREE from 'three';
import { FACE } from './face.js';
import { HIP, person, drawFace, arm, leg, dog, cat } from './models.js';
import { SETS, PROPS } from './world.js';
const { sin, cos, PI, abs, min, max, exp, hypot } = Math, W = 1080, H = 1920, RAD = PI / 180;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, u) => a + (b - a) * u, ss = (a, b, t) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); };
const spring = (x) => (x <= 0 ? 0 : 1 - exp(-13 * x) * cos(17 * x)); // quick change with a small overshoot
const hash = (n) => { const x = sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

const gl = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); gl.setSize(W, H, false); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.1;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, W / H, 0.1, 80); scene.background = new THREE.Color();
const hemi = new THREE.HemisphereLight('#fff4e2', '#a8785a', 1.6), sun = new THREE.DirectionalLight('#ffe9c9', 2.5); scene.add(hemi, sun, sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 8, bottom: -6, far: 30 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 5;

// ---------- poses: arm L/R [forward, sideways, elbow, twist], leg lL/lR [forward, knee], torso, neck, hip height ----------
const REST = { L: [0, 0.08, 0.15, 0], R: [0, 0.08, 0.15, 0], lL: [0, 0], lR: [0, 0], to: [0, 0, 0], ne: [0, 0, 0], y: 0 };
const P = (o) => ({ ...REST, ...o });
const POSE = {
  rest: () => REST,
  wave: (t) => P({ R: [2.7, 0.45 + sin(t * 13) * 0.28, 0.35, 0], ne: [0, 0, 0.08] }),
  point: () => P({ R: [1.5, 0.05, 0.05, 0], to: [0.06, 0, 0] }),
  cheer: (t) => P({ L: [2.8, 0.45 + sin(t * 12) * 0.12, 0.2, 0], R: [2.8, 0.45 - sin(t * 12) * 0.12, 0.2, 0], y: abs(sin(t * 9)) * 0.16 }),
  shock: () => P({ L: [2.3, 0.7, 1.4, -0.3], R: [2.3, 0.7, 1.4, -0.3], to: [-0.12, 0, 0], ne: [-0.06, 0, 0] }),
  think: () => P({ R: [1.75, -0.35, 1.75, 0.2], L: [0.75, -0.5, 1.35, 0], ne: [0.05, 0.12, 0.12] }),
  shrug: () => P({ L: [0.6, 0.55, 1.5, -0.9], R: [0.6, 0.55, 1.5, -0.9], ne: [0, 0, 0.14] }),
  plead: (t) => P({ L: [1.35, -0.32, 1.55, 0], R: [1.35, -0.32, 1.55, 0], to: [0.12, 0, 0], y: sin(t * 26) * 0.008 }),
  dance: (t) => { const b = t * 13, s = sin(b), u = max(0, s), v = max(0, -s); return P({ L: [2.6 + s * 0.3, 0.5, 0.35, 0], R: [2.6 - s * 0.3, 0.5, 0.35, 0], to: [0, 0, s * 0.12], ne: [0, 0, -s * 0.14], lL: [u * 0.5, u * 0.8], lR: [v * 0.5, v * 0.8], y: abs(s) * 0.14 }); },
  hold: () => P({ R: [1.15, 0.05, 0.95, 0.35] }), hold_both: () => P({ L: [1.2, -0.12, 0.6, 0], R: [1.2, -0.12, 0.6, 0] }),
  sit: () => P({ lL: [1.5, 1.45], lR: [1.5, 1.45], y: -0.45, L: [0.5, 0.05, 0.6, 0], R: [0.5, 0.05, 0.6, 0] }),
  flail: (t) => P({ L: [2.6 + sin(t * 31) * 0.6, 0.8, 0.3, 0], R: [2.6 - sin(t * 31) * 0.6, 0.8, 0.3, 0], lL: [sin(t * 27) * 0.7, 0.5], lR: [-sin(t * 27) * 0.7, 0.5] }),
  flat: () => P({ L: [2.7, 0.5, 0.15, 0], R: [2.5, 0.6, 0.3, 0], lL: [-0.1, 0.2], lR: [0.08, 0.5], ne: [0, 0, 0.12] }),
};
const lerpPose = (a, b, u) => { const o = {}; for (const k in REST) o[k] = k === 'y' ? mix(a.y, b.y, u) : a[k].map((v, i) => mix(v, b[k][i], u)); return o; };
const gait = (t, run) => { const v = run ? 17 : 11, a = run ? 1 : 0.55, s = sin(t * v), c = cos(t * v); return P({ lL: [s * a, max(0, -c) * a], lR: [-s * a, max(0, c) * a], L: [-s * a, 0.12, run ? 1.3 : 0.4, 0], R: [s * a, 0.12, run ? 1.3 : 0.4, 0], to: [run ? 0.2 : 0.04, 0, 0], y: abs(c) * (run ? 0.12 : 0.05) }); };
const LEAD = { fall: 0.34, drop: 0.5 }, TWO_HANDS = ['pizza_box', 'suitcase', 'crate', 'product', 'bedlamp', 'giftbox']; // fall and drop land ON their word

// ---------- one character's whole state at time t ----------
function state(b, who, t) {
  const pl = b.place[who], s = { x: pl[0], z: pl[1], y: 0, yaw: (pl[2] || 0) * RAD, pitch: 0, spin: 0, squash: 1, scale: 1, vis: true, pose: REST, face: pl[3] || null, look: null, item: null, shake: 0, hit: [], moving: false, flat: false };
  const A = b.acts.filter((a) => a.who === who);
  for (let i = 0; i < A.length; i++) {
    const a = A[i], lead = LEAD[a.do] || 0, t0 = a.t - lead;
    if (t < t0) { if (!i && ['drop', 'pop', 'show'].includes(a.do)) s.vis = false; continue; }
    const u = t - t0, k = spring(u * 1.15); s.moving = false;
    switch (a.do) {
      case 'run': case 'walk': {
        const nx = A.slice(i + 1).find((q) => ['run', 'walk', 'fall', 'drop', 'launch', 'sit'].includes(q.do)), T = min(t, nx ? nx.t - (LEAD[nx.do] || 0) : 1e9), run = a.do === 'run', dx = a.to[0] - s.x, dz = a.to[1] - s.z, dur = a.end ? a.end - a.t : max(0.2, hypot(dx, dz) / (run ? 6 : 2.4)), q = clamp((T - a.t) / dur), dir = Math.atan2(dx, dz), y0 = s.yaw, done = a.t + dur;
        s.x += dx * q; s.z += dz * q; s.moving = q < 1 && T === t;
        if (q < 1) { s.yaw = mix(y0, dir, ss(0, 0.15, u)); s.pose = gait(T, run); } else { s.yaw = mix(dir, a.then != null ? a.then * RAD : dir * 0.25, ss(0, 0.25, t - done)); s.pose = lerpPose(gait(done, run), REST, spring(t - done)); } break; }
      case 'fall': { const q = clamp(u / lead), v = t - a.t; s.pitch = (PI / 2) * q * q - (v > 0 ? 0.16 * exp(-v * 7) * abs(sin(v * 14)) : 0); s.y = 0.3 * q + 0.3 * sin(q * PI); s.pose = lerpPose(s.pose, v < 0 ? POSE.flail(t) : POSE.flat(), clamp(u * 8)); s.hit.push(a.t); s.yaw *= 0.5; s.flat = v > -0.1; if (!a.face) s.face = v < 0.5 ? 'shock' : 'flat'; break; }
      case 'drop': { const q = clamp(u / lead), v = t - a.t, feet = a.land === 'feet'; s.vis = true; s.hit.push(a.t); s.y = (a.height || 8) * (1 - q * q) + (feet ? 0 : 0.3 * q); if (v >= 0) { s.y += 0.5 * exp(-v * 6) * abs(sin(v * 11)); s.squash = 1 - 0.35 * exp(-v * 9) * cos(v * 20); } s.pitch = feet ? 0 : PI / 2 - (1 - q) * 0.9; s.pose = v < 0 ? POSE.flail(t) : lerpPose(POSE.flail(a.t), feet ? REST : POSE.flat(), spring(v)); s.flat = !feet; if (!a.face) s.face = v < 0.5 ? 'shock' : 'flat'; break; }
      case 'get_up': s.pitch *= 1 - ss(0, 0.32, u); s.y = mix(s.y, 0, ss(0, 0.32, u)) + 0.15 * sin(clamp(u / 0.4) * PI); s.pose = lerpPose(s.pose, REST, k); s.flat = u < 0.15; break;
      case 'jump': { const q = clamp(u / 0.5); s.y += (a.height || 0.8) * 4 * q * (1 - q); if (u > 0.5) s.squash = 1 - 0.18 * exp(-(u - 0.5) * 12); if (q < 1) s.pose = lerpPose(s.pose, P({ L: [2.4, 0.6, 0.3, 0], R: [2.4, 0.6, 0.3, 0], lL: [0.5, 0.9], lR: [0.3, 0.9] }), sin(q * PI)); break; }
      case 'launch': s.y += 1.5 * u + 8 * u * u; s.spin = u * 7; s.pose = POSE.flail(t); if (!a.face) s.face = 'shock'; if (s.y > 14) s.vis = false; break;
      case 'sink': s.y -= ss(0, a.dur || 0.9, u) * (a.by || 3); s.pose = POSE.flail(t * 0.5); break;
      case 'pop': s.vis = true; s.scale *= max(0.01, k); s.y += 0.5 * sin(clamp(u / 0.3) * PI); break;
      case 'grow': s.scale *= mix(1, a.by || 1.8, k); break;
      case 'spin': s.yaw += ss(0, a.dur || 0.6, u) * PI * 2 * (a.turns || 1); break;
      case 'shake': if (!a.end || t < a.end) s.shake = ss(0, 0.1, u); break;
      case 'turn': s.yaw = mix(s.yaw, (a.yaw || 0) * RAD, ss(0, 0.22, u)); break;
      case 'look': s.look = a.dir || [0.7, 0]; break;
      case 'face': s.face = a.face; break;
      case 'nod': s.pose = { ...s.pose, ne: [u < 0.8 ? sin(u * 16) * 0.2 : 0, 0, 0] }; break;
      case 'no': s.pose = { ...s.pose, ne: [0, u < 0.9 ? sin(u * 18) * 0.4 : 0, 0] }; break;
      case 'hide': s.vis = false; break;
      case 'show': s.vis = true; break;
      case 'hold': if (a.end && t > a.end) { s.item = null; break; } s.item = a.item; s.pose = lerpPose(s.pose, POSE[TWO_HANDS.includes(a.item) ? 'hold_both' : 'hold'](t), k); break;
      default: if (POSE[a.do]) s.pose = a.end && t > a.end ? lerpPose(POSE[a.do](a.end), REST, spring(t - a.end)) : lerpPose(s.pose, POSE[a.do](t), k);
    }
    if (a.face && a.do !== 'face') s.face = a.face;
  }
  return s;
}

// ---------- build the cast, places and props this story needs ----------
const json = async (u) => { const r = await fetch(u); return r.ok ? r.json() : null; };
const PLAN = await json('/story/plan.json'), CAST = await json('/skill/cast.json'), TM = await json('/story/timings.json'), TL = TIMELINE.load(PLAN, TM);
const actors = {};
for (const [role, name] of Object.entries(PLAN.cast)) { const c = CAST[name]; if (!c) throw new Error(`no character "${name}" in cast.json`); const o = { c, animal: c.animal, k: c.height || 1, items: {}, m: c.animal ? (c.animal === 'dog' ? dog() : cat()) : person(c.look) }; o.m.root.rotation.order = 'YXZ'; if (o.m.hat) o.m.hat.visible = o.m.pom.visible = false; scene.add(o.m.root); actors[role] = o; }
const sets = {}; for (const b of TL.beats) if (!sets[b.set]) { sets[b.set] = SETS[b.set](); scene.add(sets[b.set].g); }
const props = TL.beats.map((b) => b.props.map((p) => { const g = PROPS[p.prop](p); scene.add(g); return { p, g }; }));
const XC = [['#c98d62', '#5fa8a0', '#34343e', '#3a2a2c', 'mop'], ['#ecc4a4', '#d88fb2', '#41557f', '#65432c', 'bun'], ['#8f5d3f', '#f2c14e', '#33313d', '#17141b', 'mop'], ['#d8a077', '#7f93d1', '#5d4a3c', '#241a1c', 'bun'], ['#e2ab82', '#e8785f', '#2f4a5f', '#8d5a34', 'swept']];
const extras = XC.map(([skin, top, pants, hair, hairStyle], i) => { const m = person({ skin, top, pants, hair, hair2: hair, hairStyle, shoe: '#f4f0ea' }); drawFace(m.face, FACE[['chill', 'smirk', 'joy', 'flat', 'content'][i]]); scene.add(m.root); return m; });
const dust = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#fff3df', transparent: true, opacity: 0.9, roughness: 0.9 }), 60); dust.frustumCulled = false; scene.add(dust); const o3 = new THREE.Object3D();

function holdItem(o, item) {
  for (const i in o.items) o.items[i].visible = false; if (!item) return;
  if (!o.items[item]) { const g = PROPS[item]({}), m = o.m; if (TWO_HANDS.includes(item)) { g.position.set(0, item === 'pizza_box' ? 0.42 : item === 'bedlamp' ? 0.36 : 0.1, 0.85); if (item === 'suitcase') g.scale.setScalar(0.6); m.torso.add(g); } else { g.position.set(0, -0.12, 0.14); g.rotation.set(item === 'phone' ? 1.5 : PI / 2, item === 'phone' ? PI : 0, 0); m.arms.R.hand.add(g); } o.items[item] = g; }
  o.items[item].visible = true;
}
function applyPerson(o, s, t, role, b) {
  const m = o.m, p = s.pose, k = s.scale * o.k; m.root.visible = s.vis; if (!s.vis) return;
  const lie = sin(s.pitch); m.root.position.set(s.x - 1.33 * k * lie, s.y + 0.16 * k * lie, s.z); m.root.rotation.set(0, (s.yaw + s.spin) * (1 - lie), -s.pitch + (s.shake ? sin(t * 60) * 0.05 * s.shake : 0)); // falls flop sideways, so the face stays on camera
  m.root.scale.set(k / Math.sqrt(s.squash), k * s.squash, k / Math.sqrt(s.squash));
  const br = sin(t * 2.6 + o.k * 9 + role.length) * 0.02; m.hip.position.y = HIP + p.y + br * 0.25; for (const q of 'LR') { arm(m, q, p[q][0], p[q][1] + br, p[q][2], p[q][3]); leg(m, q, p['l' + q][0], p['l' + q][1]); } m.torso.rotation.set(...p.to); m.neck.rotation.set(p.ne[0] + br * 0.6, p.ne[1], p.ne[2] + br); holdItem(o, s.item);
  const f = { ...(o.c.face || {}), ...FACE[s.face || 'happy'], t }; if (s.look) f.look = s.look;
  if (b.speaker === role && TM) { const e = TM.env[Math.round(t * 30)] || 0; if (e > 0.06) { f.mo = e; f.mouth = 'talk'; } }
  if ((t * 0.33 + role.length * 0.21) % 1 < 0.03 && !b.shotList.some((q) => q.meme && t >= q.t - 1e-6)) f.eye = 0.1; drawFace(m.face, f);
}
function applyAnimal(o, s, t) {
  const m = o.m, mv = s.moving, k = s.scale * o.k, w = ['shock', 'scared'].includes(s.face); m.root.visible = s.vis; if (!s.vis) return;
  m.root.position.set(s.x, s.y * 0.8 + (mv ? abs(sin(t * 15)) * 0.14 : 0) + (s.flat ? 0.2 : 0), s.z); m.root.rotation.set(0, s.yaw + s.spin, s.flat ? min(PI / 2, s.pitch) : 0); m.root.scale.set(k, k * s.squash, k);
  if (o.animal === 'dog') { const q = t * 42; m.body.rotation.z = sin(q) * 0.45 * s.shake; m.head.rotation.set(0, sin(t * 1.3) * 0.1, -sin(q + 0.8) * 0.7 * s.shake + (s.look ? 0.25 : 0)); m.ears.forEach((e, i) => (e.rotation.z = (i ? 1 : -1) * (0.1 + s.shake * (0.9 + sin(q) * 0.5) + (mv ? abs(sin(t * 15)) * 0.5 : 0)))); m.tail.rotation.z = sin(t * 15) * 0.5; m.eyes.forEach((e) => e.scale.set(w ? 1.2 : 1, s.shake > 0.3 || (t * 0.5) % 1 < 0.03 ? 0.14 : w ? 1.35 : 1, 1)); }
  else { m.head.rotation.set(0, sin(t * 0.9) * 0.15, sin(t * 2) * 0.06 + (s.look ? 0.2 : 0)); m.lids.forEach((l) => (l.visible = !w)); }
}

// ---------- camera ----------
const beatAt = (t) => TL.beats.find((b) => t < b.t1 - 1e-6) || TL.beats[TL.beats.length - 1];
const DIST = { xclose: 2.5, close: 3.5, medium: 6.1, wide: 8.6, full: 11 }, LOOK = { xclose: 2.1, close: 2.06, medium: 1.62, wide: 1.4, full: 1.5 };
function camera(b, t, st) {
  let s = b.shotList[0]; for (const x of b.shotList) if (t >= x.t - 1e-6) s = x;
  const n = b.shotList[b.shotList.indexOf(s) + 1]?.t ?? b.t1, u = clamp((t - s.t) / max(0.01, n - s.t)), ids = [].concat(s.on || Object.keys(b.place));
  const S = ids.map((r) => { if (r.startsWith('prop:')) { const q = b.props.find((p) => p.prop === r.slice(5) || p.name === r.slice(5)); return { x: q.pos[0], z: q.pos[2], flat: true }; } return { ...st[r], lying: !actors[r].animal && state(b, r, n - 0.02).flat, /* framed for how the shot ends, so it never jumps */ small: !!actors[r].animal, k: actors[r].k }; });
  const x0 = min(...S.map((q) => q.x - (q.lying && S.length > 1 ? 0.7 : 0))), x1 = max(...S.map((q) => q.x + (q.lying && S.length > 1 ? 1.1 : 0))), x = (x0 + x1) / 2, z = S.reduce((a, q) => a + q.z, 0) / S.length, low = S.every((q) => q.flat || q.lying || q.small), big = max(...S.map((q) => (q.scale || 1) * (q.k || 1)));
  const d = max(S.some((q) => q.lying) ? 7.4 : 0, DIST[s.size] * (low ? 0.98 : 1), x1 > x0 ? (x1 - x0 + 1.9) / 0.41 : 0) * max(1, big * 0.92) * (1 - 0.07 * u) * (s.meme ? 0.86 + 0.75 * exp(-(t - s.t) * 16) : 1), ly = s.ly ?? (low ? 0.62 : LOOK[s.size] * (big > 1.15 ? big * 0.95 : 1)), az = (s.az || 0) * RAD, B = sets[b.set].bounds;
  let k = 0; for (const q of Object.values(st)) for (const h of q.hit) if (t >= h) k += exp(-(t - h) * 9);
  cam.position.set(clamp(x + sin(az) * d, B[0], B[1]) + (hash(t * 91) - 0.5) * 0.22 * k, { low: 0.8, chest: ly + 0.35, high: ly + 2.6 }[s.height || 'chest'] + (hash(t * 53) - 0.5) * 0.28 * k + sin(t * 1.5) * 0.012, min(z + cos(az) * d, B[2]));
  cam.fov = 40 - 2.5 * min(1, k); cam.updateProjectionMatrix(); cam.lookAt(x, ly, z); if (s.meme) cam.rotateZ((s.tilt ?? 5) * RAD * (1 - exp(-(t - s.t) * 12)) + sin(t * 70) * 0.02 * exp(-(t - s.t) * 7)); sun.target.position.set(x, 1, z); sun.position.set(x - 4, 9, z + 7);
}

// ---------- light at night: hemisphere, sun, and one warm or cold glow from the lamp or the open fridge ----------
const MODE = { day: [1.6, '#fff4e2', 2.5, '#ffe9c9', 0], big: [1.75, '#f6f7ff', 2.7, '#fffaf0', 0.1], dark: [1.05, '#8c9df0', 1.1, '#8ea4ff', 0], soft: [0.62, '#8d80d0', 0.45, '#a596f2', 1], fridge: [0.7, '#7c90e6', 0.5, '#8ea4ff', 1] };
const glow = new THREE.PointLight('#ffb066', 0, 14, 1.5); scene.add(glow); const gp = new THREE.Vector3();
function lighting(b, t) {
  const set = sets[b.set]; let m = set.night ? 'big' : 'day'; for (const [k, at] of b.lights) if (t >= at - 1e-6) m = k; const [h, hc, s, sc, gl0] = MODE[m];
  hemi.intensity = h; hemi.color.set(hc); sun.intensity = s; sun.color.set(sc); if (set.bulb) set.bulb.material.emissiveIntensity = m === 'big' ? 2.4 : 0.03; if (set.bulb) set.bulb.material.color.set(m === 'big' ? '#fff' : '#55597a');
  glow.intensity = 0; if (!gl0) return; const L = [...props[b.i].map((q) => q.g), ...Object.values(actors).filter((o) => o.m.root.visible).flatMap((o) => Object.values(o.items))].filter((q) => q.visible && q.userData.glow && !!q.userData.door === (m === 'fridge'));
  if (L[0]) { const u = L[0].userData.glow; L[0].updateWorldMatrix(true, false); L[0].getWorldPosition(gp); glow.position.set(gp.x, gp.y + u.y, gp.z + u.z); glow.color.set(u.color); glow.intensity = u.power * gl0; }
}

// ---------- one frame ----------
const cv = document.getElementById('c'), g = cv.getContext('2d'), F = '"Segoe UI Black","Arial Black",sans-serif';
function pose(t) {
  const b = beatAt(t), st = {}; for (const [n, s] of Object.entries(sets)) s.g.visible = n === b.set; scene.background.set(sets[b.set].sky); hemi.groundColor.set(sets[b.set].ground || '#a9b7a0');
  for (const [r, o] of Object.entries(actors)) { if (!b.place[r]) { o.m.root.visible = false; continue; } st[r] = state(b, r, t); (o.animal ? applyAnimal : applyPerson)(o, st[r], t, r, b); }
  props.forEach((L, i) => L.forEach(({ p, g: m }) => {
    m.userData.tick?.(t); m.visible = i === b.i && t >= p.t && !(p.until != null && t > b.T(p.until)); if (!m.visible) return; const u = t - p.t;
    m.position.set(...p.pos); m.rotation.set(0, (p.yaw || 0) * RAD + (p.prop === 'coin' ? t * 3 : 0), 0); m.scale.setScalar((p.scale || 1) * (p.do === 'pop' ? max(0.01, spring(u)) : 1));
    if (p.wear) { const r = actors[p.wear].m; r.root.updateWorldMatrix(true, true); r.face.getWorldPosition(gp); m.position.set(gp.x + p.pos[0], gp.y + p.pos[1], gp.z + p.pos[2]); m.rotation.z = -0.12; } // worn on a character's head
    if (m.userData.lid) { const q = p.open == null ? 0 : spring((t - b.T(p.open)) * 0.8); m.userData.lid.position.set(-0.68 * q, 0.5 - 0.1 * q, 0); m.userData.lid.rotation.z = 1.15 * q; }
    if (m.userData.door) m.userData.door.rotation.y = p.open == null ? 0 : -2.75 * spring((t - b.T(p.open)) * 0.6);
    if (p.do === 'drop') { const q = clamp(u / 0.4), v = u - 0.4; m.position.y += 7 * (1 - q * q) + (v > 0 ? 0.25 * exp(-v * 7) * abs(sin(v * 13)) : 0); }
  }));
  const n = b.life ?? ({ street: 4, park: 3 }[b.set] || 0);
  extras.forEach((m, i) => { m.root.visible = i < n; if (i >= n) return; const d = i % 2 ? 1 : -1, v = 1.25 + i * 0.12, x = ((((hash(i + b.i * 7) * 16 + d * v * t) % 16) + 16) % 16) - 8, q = gait(t + i, false); m.root.position.set(x, 0, -1.05 - (i % 3) * 0.35); m.root.rotation.y = (d * PI) / 2; m.hip.position.y = HIP + q.y; for (const k of 'LR') { arm(m, k, ...q[k]); leg(m, k, ...q['l' + k]); } });
  let j = 0; for (const q of Object.values(st)) for (const h of q.hit) { const u = t - h; if (u < 0 || u > 0.7) continue; for (let i = 0; i < 18 && j < 60; i++, j++) { const a = (i / 18) * PI * 2, r = 0.5 + (1 - exp(-u * 6)) * (0.9 + hash(i) * 0.7); o3.position.set(q.x + cos(a) * r, 0.1 + sin(min(1, u * 1.6) * PI) * 0.45 * hash(i + 5), q.z + sin(a) * r); o3.scale.setScalar(0.22 * (0.5 + hash(i + 9)) * (1 - u / 0.7)); o3.rotation.set(i, u * 5, i); o3.updateMatrix(); dust.setMatrixAt(j, o3.matrix); } }
  dust.count = j; dust.instanceMatrix.needsUpdate = true; lighting(b, t); camera(b, t, st); return { b, st };
}
function caption(b, t) { // one word at a time; yellow when a character is speaking
  let w = null; b.words.forEach((x, i) => { const n = b.words[i + 1]; if (t >= x.t - 0.03 && t < (n ? min(n.t - 0.03, x.e + 0.45) : x.e + 0.3)) w = x; }); if (!w) return;
  const s = w.w.replace(/^["'“”(]+|["'“”).,;:]+$/g, '').toUpperCase(), k = 0.75 + 0.25 * spring((t - w.t + 0.05) * 1.6); let z = 128; g.font = `900 ${z}px ${F}`; const m = g.measureText(s).width; if (m > 860) z *= 860 / m;
  g.save(); g.translate(W / 2, b.cta ? 1130 : 1290); g.scale(k, k); g.font = `900 ${z}px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 16; g.shadowOffsetY = 8; g.lineWidth = 30; g.strokeStyle = '#17121c'; g.strokeText(s, 0, 0); g.shadowColor = 'transparent'; g.fillStyle = b.speaker ? '#ffe14d' : '#fff'; g.fillText(s, 0, 0); g.restore();
}
// call to action: a card with the product link. It pops in once and stays while the beats keep a "cta".
function ctaCard(b, t) {
  const c = b.cta; if (!c) return; let i = b.i; while (i > 0 && TL.beats[i - 1].cta) i--; const u = t - TL.beats[i].T(TL.beats[i].cta.at); if (u <= 0) return;
  const k = spring(u), p = 1 + 0.035 * sin(u * 7), box = (x, y, w, h, r, f) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = f; g.fill(); };
  g.save(); g.translate(W / 2, 1335); g.scale(k, k); g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 30; g.shadowOffsetY = 10; box(-430, -125, 860, 250, 44, '#fff8ee'); g.shadowColor = 'transparent';
  const fit = (s, z, w, y, f, font = F) => { g.font = `900 ${z}px ${font}`; const m = g.measureText(s).width; if (m > w) g.font = `900 ${(z * w) / m}px ${font}`; g.fillStyle = f; g.fillText(s, 0, y); };
  fit(c.title || 'WANT THE SAME ONE?', 54, 780, -72, '#2a1c24'); g.save(); g.translate(0, 18); g.scale(p, p); box(-370, -46, 740, 92, 46, '#ff5a3c'); fit(c.button || 'PRODUCT LINK BELOW', 48, 600, 2, '#fff');
  for (const s of [-1, 1]) { const y = 4 + 7 * sin(u * 7); g.beginPath(); g.moveTo(s * 325 - 17, y - 12); g.lineTo(s * 325 + 17, y - 12); g.lineTo(s * 325, y + 14); g.fillStyle = '#fff'; g.fill(); } g.restore();
  fit(c.link || '[ your product link here ]', 32, 780, 94, '#8a6f78', '"Segoe UI",sans-serif'); g.restore();
}
globalThis.renderAt = (t) => {
  const { b } = pose(t); gl.render(scene, cam); g.drawImage(gl.domElement, 0, 0);
  const v = g.createRadialGradient(W / 2, H * 0.47, H * 0.34, W / 2, H * 0.47, H * 0.7); v.addColorStop(0, 'rgba(30,12,12,0)'); v.addColorStop(1, 'rgba(30,12,12,.32)'); g.fillStyle = v; g.fillRect(0, 0, W, H); caption(b, t); ctaCard(b, t);
  if (PLAN.note) { g.save(); g.globalAlpha = 0.85; g.font = '600 26px "Segoe UI",sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.shadowColor = '#000'; g.shadowBlur = 8; g.fillText(PLAN.note, W / 2, b.cta ? 1510 : 1480); g.restore(); }
};
globalThis.grab = (t, q = 0.95) => { renderAt(t); return cv.toDataURL('image/jpeg', q); };

// ---------- the checker: finds staging problems before a slow render ----------
globalThis.check = () => {
  const out = [], v = new THREE.Vector3(), ray = new THREE.Raycaster(), h0 = TL.beats[0]; let moved = 0;
  for (const r of Object.keys(h0.place)) { const a = state(h0, r, 0.02); for (let t = 0.1; t < 1.2; t += 0.1) { const q = state(h0, r, t); moved = max(moved, hypot(q.x - a.x, q.y - a.y, q.z - a.z), abs(q.scale - a.scale) * 3, q.vis !== a.vis ? 3 : 0); } }
  if (moved < 2) out.push(`HOOK beat 1: nothing big moves in the first 1.2 s (moved ${moved.toFixed(1)}, need 2)`);
  const seen = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; }, blocks = (root) => ray.intersectObject(root, true).some((h) => seen(h.object));
  for (const b of TL.beats) b.shotList.forEach((s, i) => {
    const n = b.shotList[i + 1]?.t ?? b.t1, tag = `beat ${b.i + 1} shot ${i + 1}`; if (n - s.t > 3.2) out.push(`LONG ${tag}: ${(n - s.t).toFixed(1)} s without a cut (max 3.2)`); if (n - s.t < 0.3) out.push(`SHORT ${tag}: only ${(n - s.t).toFixed(2)} s`);
    for (const r of [].concat(s.on || Object.keys(b.place)).filter((q) => !q.startsWith('prop:'))) {
      let ok = 0, why = '';
      for (const q of [0.3, 0.6, 0.9]) {
        const t = mix(s.t, n, q), { st } = pose(t); scene.updateMatrixWorld(true); if (!st[r].vis) { why = 'not visible'; continue; }
        const m = actors[r].m; (m.face || m.head).getWorldPosition(v); const d = v.distanceTo(cam.position), p = v.clone().project(cam); if (abs(p.x) > 0.92 || p.y > 0.86 || p.y < -0.75) { why = 'out of frame'; continue; }
        ray.set(cam.position, v.clone().sub(cam.position).normalize()); ray.far = d - 0.45; let hit = ''; for (const [r2, o] of Object.entries(actors)) if (r2 !== r && blocks(o.m.root)) hit = `blocked by ${r2}`; for (const L of props[b.i]) if (!hit && blocks(L.g)) hit = `blocked by ${L.p.prop}`; if (hit) { why = hit; continue; }
        if (d > 13) { why = 'too small'; continue; } ok++;
      }
      if (!ok) out.push(`FACE ${tag} (${s.size}, on ${r}): ${why}`);
    }
  });
  return { problems: out, dur: TL.dur, shots: TL.beats.reduce((a, b) => a + b.shotList.length, 0) };
};
globalThis.shotTimes = () => TL.beats.flatMap((b) => b.shotList.map((s, i) => mix(s.t, b.shotList[i + 1]?.t ?? b.t1, 0.6)));
globalThis.DUR = TL.dur; globalThis.READY = document.fonts.ready.then(() => { renderAt(0); return 'ok'; });
