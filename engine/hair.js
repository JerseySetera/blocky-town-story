// Sculpted hair: a smooth cap that follows the head plus tapered, curved locks. All made from maths, no outside models.
import * as THREE from 'three';
const RX = 0.5, RZ = 0.46, N = 2.35, { sin, cos, PI, abs, pow, max, min } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z), mix = (a, b, u) => a + (b - a) * u, rnd = (n) => { const x = sin(n * 91.7 + 4.1) * 43758.5453; return x - Math.floor(x); };
// a = angle round the head (0 front, + to the picture's right, PI back), y = height, k = distance (1 = on the skin)
const at = (a, y, k = 1) => { const s = sin(a), c = cos(a), e = pow(pow(abs(s), N) + pow(abs(c), N), -1 / N); return V(s * e * RX * k, y, c * e * RZ * k); };
const ease = (u) => u * u * (3 - 2 * u), keyed = (K) => (a) => { const x = min(PI, abs(Math.atan2(sin(a), cos(a)))); for (let i = 1; i < K.length; i++) if (x <= K[i][0]) return mix(K[i - 1][1], K[i][1], ease((x - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))); return K[K.length - 1][1]; };
const M = (c, light = 0, rough = 0.55) => new THREE.MeshStandardMaterial({ color: new THREE.Color(c).lerp(new THREE.Color('#fff'), light), roughness: rough, side: THREE.DoubleSide });
const mesh = (g, m, p) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; p.add(x); return x; };

function grid(rows, cols, f) { const p = [], ix = []; for (let j = 0; j < rows; j++) for (let i = 0; i <= cols; i++) { const v = f(j, i / cols); p.push(v.x, v.y, v.z); } for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols; i++) { const a = j * (cols + 1) + i, b = a + cols + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; }
// the cap: yb(angle) is where the hairline sits
function shell(yb, { k = 1.07, shoulder = 0.84, top = 1.04, closed = true } = {}) {
  const wall = 6, dome = closed ? 9 : 2; return grid(1 + wall + dome, 72, (j, u) => { const a = PI + u * PI * 2, b = yb(a); if (j === 0) return at(a, b + 0.01, 0.96); if (j <= wall) return at(a, mix(b, shoulder, (j - 1) / (wall - 1)), k); if (!closed) return at(a, shoulder, j === wall + 1 ? k : 0.96); const th = ((j - wall) / dome) * PI / 2; return at(a, shoulder + (top - shoulder) * sin(th), k * pow(max(0, cos(th)), 0.62)); });
}
// one lock of hair along a curve p0 > p1 > p2, wide in the middle and pointed at the end
function lock(p0, p1, p2, w, th) {
  const S = 12, R = 10, C = new THREE.QuadraticBezierCurve3(p0, p1, p2); return grid(S + 1, R, (j, u) => { const s = j / S, c = C.getPoint(s), T = C.getTangent(s), O = V(c.x, (c.y - 0.6) * 0.9, c.z); if (O.lengthSq() < 1e-4) O.set(0, 1, 0); const nN = O.addScaledVector(T, -O.dot(T)).normalize(), B = V().crossVectors(T, nN), q = s < 0.3 ? mix(0.72, 1, s / 0.3) : pow(max(0, 1 - pow((s - 0.3) / 0.7, 1.7)), 0.8), a = u * PI * 2; return c.addScaledVector(B, cos(a) * w * q).addScaledVector(nN, sin(a) * th * q); });
}

export function buildHair(head, o, heart) {
  const c = o.hair, A = M(c), B = M(c, 0.1), D = M(new THREE.Color(c).multiplyScalar(0.8)), st = o.hairStyle, pick = (i) => [A, B, D][i % 3];
  const L = (m, p0, p1, p2, w = 0.1, t = 0.06) => mesh(lock(p0, p1, p2, w, t), m, head);
  const gold = new THREE.MeshStandardMaterial({ color: '#f6c445', metalness: 0.5, roughness: 0.3 });
  // pointed bangs across the forehead: list of [start angle, end angle, how low, width]
  const bangs = (list, y = 0.97, out = 1.2) => list.forEach(([a, b, low, w], i) => L(pick(i), at(a, y, 0.94), at(mix(a, b, 0.55), y - 0.02, out), at(b, low, 1.09), w, 0.055));
  const short = keyed([[0, 0.8], [0.8, 0.8], [1.2, 0.5], [1.7, 0.42], [2.1, 0.36], [PI, 0.24]]);

  if (st === 'spiky') { // wild hair pushed out from under a cap
    mesh(shell(short, { top: 0.98 }), A, head);
    bangs([[-0.95, -1.05, 0.6, 0.085], [-0.7, -0.62, 0.69, 0.08], [-0.46, -0.3, 0.72, 0.08], [-0.2, -0.14, 0.68, 0.075], [0.06, 0.2, 0.72, 0.08], [0.32, 0.42, 0.69, 0.08], [0.58, 0.72, 0.71, 0.08], [0.86, 1.02, 0.6, 0.085]], 0.9, 1.16);
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = 1.12 + (i % 5) * 0.42, r = i > 4 ? 1 : 0, y = 0.8 - r * 0.24 - (i % 2) * 0.05; L(pick(i), at(s * a, y, 0.95), at(s * (a + 0.08), y - 0.04, 1.27), at(s * (a + 0.2), y - 0.3 - rnd(i) * 0.14, 1.26 + rnd(i + 3) * 0.14), 0.11, 0.065); }
    const K = M(o.cap, 0, 0.75); mesh(shell(() => 0.86, { k: 1.13, shoulder: 0.98, top: 1.2 }), K, head); mesh(shell(() => 0.85, { k: 1.155, shoulder: 0.92, closed: false }), M(o.band, 0, 0.45), head);
    mesh(grid(5, 30, (j, u) => { const a = mix(-1.2, 1.2, u), e = pow(max(0, cos(a * 1.18)), 0.55) * 0.42, r = [0, 1, 1, 0, 0][j], p = at(a, [0.895, 0.885, 0.845, 0.845, 0.895][j], 1.1); p.z += r * e; p.x *= 1 + r * 0.04; p.y -= r * (0.05 + abs(sin(a)) * 0.05); return p; }), K, head);
    const b = mesh(new THREE.SphereGeometry(0.05, 16, 10), K, head); b.scale.y = 0.6; b.position.y = 1.2;
  }
  if (st === 'messy' || st === 'mop') {
    const big = st === 'messy' ? 1 : 0.75; mesh(shell(short, { top: 1.1 }), A, head);
    for (let i = 0; i < 15; i++) { const a = 0.75 + (i / 14) * (PI * 2 - 1.5), y = 0.74 + (i % 2) * 0.12; L(pick(i), at(a, y, 0.96), at(a + 0.12, y + 0.08, 1.2 + 0.08 * big), at(a + 0.34, y - 0.2 - rnd(i) * 0.1, 1.2 + 0.16 * big * rnd(i + 2)), 0.13, 0.07); }
    for (let i = 0; i < 13; i++) { const a = i * 2.4, k = 0.25 + (i % 4) * 0.2; L(pick(i + 1), at(a, 0.98, k), at(a + 0.2, 1.2 + 0.08 * big, k + 0.18), at(a + 0.7, 1.16 + 0.2 * big * rnd(i + 9), k + 0.52), 0.14, 0.08); }
    bangs([[-0.95, -1.2, 0.56, 0.1], [-0.55, -0.85, 0.66, 0.11], [-0.2, -0.45, 0.68, 0.11], [0.1, -0.08, 0.7, 0.1], [0.3, 0.36, 0.68, 0.11], [0.62, 0.78, 0.66, 0.11], [0.92, 1.18, 0.56, 0.1]], 1.02, 1.28);
  }
  if (st === 'fluffy') { // a big cloud of curls with a centre part
    mesh(shell(keyed([[0, 0.84], [0.7, 0.8], [1.15, 0.5], [2.1, 0.4], [PI, 0.28]]), { k: 1.1, top: 1.14 }), A, head);
    for (let r = 0; r < 3; r++) for (let i = 0, n = [15, 13, 9][r]; i < n; i++) { const a = r ? (i / n) * PI * 2 + r * 0.4 : 0.95 + (i / (n - 1)) * (PI * 2 - 1.9), y = [0.6, 0.9, 1.06][r], k = [0.98, 0.95, 0.55][r], q = rnd(i + r * 20); L(pick(i + r), at(a, y, k), at(a + 0.1, y + [0.12, 0.2, 0.3][r], k + 0.36), at(a + 0.42, y + [-0.14, 0.08, 0.28][r] + q * 0.1, k + 0.42 + q * 0.12), 0.16, 0.11); }
    for (const s of [-1, 1]) bangs([[s * 0.04, s * 0.5, 0.71, 0.11], [s * 0.2, s * 0.86, 0.64, 0.12], [s * 0.5, s * 1.14, 0.5, 0.12]], 1.06, 1.34);
  }
  if (st === 'swept') { // volume brushed up and back
    const E = M(o.hair2 || c), F = M(o.hair2 || c, 0.12); mesh(shell(keyed([[0, 0.84], [0.75, 0.82], [1.15, 0.52], [1.6, 0.5], [2.1, 0.36], [PI, 0.24]]), { k: 1.05, top: 1.05 }), D, head);
    for (let i = 0; i < 9; i++) { const u = i / 8, x = mix(-0.42, 0.42, u), h = sin(u * PI) * 0.1; L([A, E, F][i % 3], V(x * 0.98, 0.86, 0.4 - x * x * 0.7), V(x * 1.12 + 0.05, 1.38 + h, 0.44), V(x * 1.05 + 0.1, 1.12 + h, -0.5), 0.1, 0.09); }
    for (let i = 0; i < 6; i++) { const x = mix(-0.36, 0.36, i / 5); L([E, A, B][i % 3], V(x, 1.0, 0.05), V(x * 1.1, 1.3, -0.25), V(x * 1.05 + 0.05, 0.78, -0.62), 0.12, 0.08); }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) L(pick(i), at(s * (1.0 + i * 0.22), 0.8, 0.98), at(s * (1.3 + i * 0.26), 0.86, 1.16), at(s * (1.75 + i * 0.28), 0.68 - i * 0.04, 1.12), 0.09, 0.045);
    L(F, V(0.18, 0.95, 0.4), V(0.3, 1.14, 0.62), V(0.12, 0.76, 0.53), 0.045, 0.035);
  }
  if (st === 'mohawk') { // shaved sides, tall swooping crest
    mesh(shell(keyed([[0, 0.83], [0.75, 0.8], [1.1, 0.52], [2.1, 0.4], [PI, 0.26]]), { k: 1.03, top: 1.0 }), M(c, 0, 0.8), head); const P = [M(o.crest), M(o.crest2), M(new THREE.Color(o.crest).multiplyScalar(0.82))];
    for (let i = 0; i < 10; i++) { const u = i / 9, z = mix(0.4, -0.46, u), y = 0.95 - pow(abs(u - 0.45) * 1.7, 3) * 0.12 - (u > 0.85 ? 0.1 : 0), th = mix(0.55, -1.15, u), l = 0.5 + sin(u * PI) * 0.2; for (const s of [-1, 1, 0]) L(P[(i + s + 3) % 3], V(s * 0.07, y - 0.04, z), V(s * 0.13, y + cos(th) * l * 0.7, z + sin(th) * l * 0.4 + 0.1), V(s * 0.1 + (i % 2 ? 0.03 : -0.03), y + cos(th) * l * (s ? 0.92 : 1.1), z + sin(th) * l - 0.1), 0.085, 0.07); }
    for (const s of [-1, 1]) { const e = heart(0.018); e.position.set(s * 0.53, 0.2, 0.12); e.rotation.y = s * PI / 2; head.add(e); }
  }
  if (st === 'bun') { // smooth parted hair, round bun, two loose strands
    mesh(shell(keyed([[0, 0.86], [0.6, 0.82], [1.1, 0.5], [2.1, 0.32], [PI, 0.2]]), { top: 1.06 }), A, head);
    for (const s of [-1, 1]) { [[0.95, 0.6], [0.8, 0.72], [1.25, 0.42]].forEach(([b, low], i) => L(pick(i), at(0.12, 1.03 - i * 0.03, 0.8), at(s * 0.55, 1.0 - i * 0.04, 1.26), at(s * b, low, 1.09), 0.13, 0.06)); L(B, at(s * 1.05, 0.78, 1), at(s * 1.2, 0.5, 1.22), at(s * 1.0, 0.2, 1.1), 0.045, 0.035); }
    const b = mesh(new THREE.SphereGeometry(0.27, 28, 20), A, head); b.scale.set(1, 0.86, 1); b.position.set(0, 1.25, -0.1);
    for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2, f = (r, y, d) => V(sin(a + d) * r, y, cos(a + d) * r - 0.1); L(pick(i), f(0.22, 1.08, 0), f(0.39, 1.28, 0.5), f(0.06, 1.51, 1.1), 0.085, 0.045); }
    const tie = mesh(new THREE.TorusGeometry(0.2, 0.04, 10, 28), M('#e0475b'), head); tie.rotation.x = PI / 2; tie.position.set(0, 1.06, -0.1);
    for (const s of [-1, 1]) { const e = mesh(new THREE.TorusGeometry(0.055, 0.016, 8, 20), gold, head); e.position.set(s * 0.53, 0.2, 0.06); }
  }
}
