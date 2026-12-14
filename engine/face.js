// 28 cartoon faces (cut from assets/faces/_sheet.webp by tools/faces.py), painted on a small canvas every frame.
// Each face has three layers: top (brows, wrinkles, tears), eyes and mouth, so it can blink, talk and shake.
const D = '/skill/assets/faces/', META = await (await fetch(D + 'faces.json')).json(), IMG = {}, { sin, max, min } = Math;
await Promise.all(Object.entries(META).flatMap(([n, m]) => m.has.map(async (k) => { const i = new Image(); i.src = `${D}${n}_${k}.png`; await i.decode(); IMG[n + k] = i; })));

// names a plan can use: the 28 faces, then older names that now point to the closest one
export const FACE = Object.fromEntries(Object.keys(META).map((n) => [n, { pic: n }]));
for (const [k, v] of Object.entries({ grin: 'awkward', sad: 'uneasy', sleep: 'content', worried: 'nervous', confused: 'suspicious', love: 'sparkle', derp: 'laugh', cursed: 'awkward', chad: 'sly', crylaugh: 'laugh', blank: 'flat', stare: 'panic', fine: 'sob', dead: 'scream' })) FACE[k] = { pic: v };
const BLINK = ['happy', 'shock', 'panic', 'nervous', 'awkward', 'sparkle'], SHAKE = { scream: 5, rage: 5, panic: 4, sob: 4, laugh: 4, scared: 3, pain: 3, grit: 3, nervous: 2 };
const DOWN = ['uneasy', 'upset', 'glare', 'suspicious', 'bruh', 'angry', 'sob', 'flat', 'scared', 'panic', 'nervous', 'sideeye', 'grit', 'pain', 'scream', 'rage', 'shock'];

export function drawFace(mesh, o) {
  const { ctx: g, tex } = mesh.userData, S = g.canvas.width, f = { t: 0, pic: 'happy', mo: 0, ...o }, n = f.pic, m = META[n], t = f.t, pic = (k) => IMG[n + k] && g.drawImage(IMG[n + k], 0, 0);
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, S, S); g.lineCap = g.lineJoin = 'round';
  const [ax, ay, bx, by] = m.eyes, d = bx - ax, [mx0, my0, mx1, my1] = m.mouth, mx = (mx0 + mx1) / 2, q = SHAKE[n] || 0;
  if (f.blush) for (const x of [ax - d * 0.1, bx + d * 0.1]) { g.beginPath(); g.ellipse(x, max(ay, by) + d * 0.42, 52, 28, 0, 0, 7); g.fillStyle = `rgba(255,95,110,${0.4 * f.blush})`; g.fill(); }
  if (f.glasses) for (const [x, y] of [[ax, ay], [bx, by]]) { g.beginPath(); g.ellipse(x, y + 4, d * 0.43, d * 0.37, 0, 0, 7); g.fillStyle = 'rgba(200,232,255,.2)'; g.fill(); }
  g.save(); g.translate(sin(t * 61) * q * 0.5, sin(t * 47 + 1) * q * 0.5); pic('top');
  if (f.eye < 0.2 && BLINK.includes(n)) { g.lineWidth = 15; g.strokeStyle = '#160e12'; for (const [x, y] of [[ax, ay], [bx, by]]) { g.beginPath(); g.arc(x, y - d * 0.12, d * 0.3, 0.5, Math.PI - 0.5); g.stroke(); } } else pic('eyes');
  g.restore(); g.save(); g.translate(0, sin(t * 53) * q);
  if (f.mouth === 'talk') { // talking borrows an open mouth from the same sheet, stretched by how loud the voice is
    const s = DOWN.includes(n) ? 'scared' : 'happy', [x0, y0, x1, y1] = META[s].mouth, e = min(1, f.mo), w = 190 + e * 50, h = 34 + e * 118, top = min(my0 + 6, 640 - h); g.drawImage(IMG[s + 'mouth'], x0 - 4, y0 - 4, x1 - x0 + 8, y1 - y0 + 8, (n === 'smug' || n === 'sideeye' ? (ax + bx) / 2 : mx) - w / 2, top, w, h);
  } else pic('mouth');
  g.restore();
  if (f.glasses) { g.lineWidth = 15; g.strokeStyle = '#a5325a'; for (const [x, y] of [[ax, ay], [bx, by]]) { g.beginPath(); g.ellipse(x, y + 4, d * 0.43, d * 0.37, 0, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(ax + d * 0.43, ay + 4); g.lineTo(bx - d * 0.43, by + 4); g.stroke(); }
  tex.needsUpdate = true;
}
