// node sound.js <story folder>: music, effects for every visible action, voice on top. All synthesized, nothing to license.
const path = require('path'), fs = require('fs'), E = path.join(__dirname, '..', 'engine'), { SR, Bus, reverb } = require(E + '/audio/dsp'), I = require(E + '/audio/instruments'), MIX = require(E + '/audio/mix'), TL = require(E + '/timeline');
const dir = path.resolve(process.argv[2]), plan = JSON.parse(fs.readFileSync(dir + '/plan.json', 'utf8')), T = TL.load(plan, JSON.parse(fs.readFileSync(dir + '/timings.json', 'utf8')));
const N = Math.ceil(T.dur * SR), bus = () => new Bus(N), mus = bus(), fx = bus(), verb = bus(), vo = bus();
const midi = (s) => { const m = s.match(/([A-G])([b#]?)(\d)/); return { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1); };
const sweep = (d, a, b, o = {}) => I.noiseSweep(d, a, b, { q: 0.8, ...o }), one = (s) => s.L || s, /* some instruments are stereo */ add = (s, t, g, p = 0) => { if (t >= 0 && t < T.dur - 0.02) fx.addMono(one(s), t, g, p); };

const soft = (s, c) => { for (let k = 0; k < 2; k++) { let y = 0; for (let n = 0; n < s.length; n++) s[n] = y += c * (s[n] - y); } return s; }, thud = (f, d) => soft(I.thud(f, d), d > 0.15 ? 0.045 : 0.2), rumble = (...a) => soft(I.subBoom(...a), 0.035); // keep the weight, drop the hiss

// effects follow the same action times as the picture
const FX = {
  fall: (t) => { add(sweep(0.25, 1800, 500), t - 0.3, 0.3); add(thud(85, 0.22), t, 1); add(I.woodTick(0.5), t, 0.5); },
  drop: (t) => { add(sweep(0.5, 3600, 500, { q: 3 }), t - 0.5, 0.4); add(thud(70, 0.3), t, 1.2); add(rumble(0.35, 95, 45), t, 0.45); },
  jump: (t) => { add(I.boing(), t, 0.3); add(thud(130, 0.08), t + 0.5, 0.4); }, launch: (t) => add(sweep(0.9, 300, 5200), t, 0.6), sink: (t) => add(sweep(0.8, 1800, 200), t, 0.4),
  pop: (t) => add(I.pop(990), t, 0.8), grow: (t) => add(sweep(0.4, 300, 1800, { q: 3 }), t, 0.4), spin: (t) => add(sweep(0.4, 600, 2600), t, 0.3),
  shock: (t) => add(I.pop(1650), t, 0.35), cheer: (t) => add(I.ting(midi('C6')), t, 0.3), shake: (t, a) => { for (let k = t; k < (a.end || t + 0.8); k += 0.075) add(sweep(0.07, 900, 2600), k, 0.4, Math.sin(k * 40) * 0.6); },
  run: (t, a, n) => { for (let k = t; k < n; k += 0.185) add(thud(170, 0.05), k, 0.35, Math.sin(k * 17) * 0.2); }, walk: (t, a, n) => { for (let k = t; k < n; k += 0.29) add(thud(190, 0.05), k, 0.22); },
};
FX.hold = (t, a) => a.item === 'phone' && [0, 0.12].forEach((k) => add(I.ting(midi(k ? 'A5' : 'E5')), t + k, 0.35));
// effects a plan can ask for by name
const wet = (s, t, g, p = 0) => { add(s, t, g, p); if (t >= 0 && t < T.dur) verb.addMono(one(s), t, g * 0.45, p); }; // with a little room echo
const puff = (d, a, b, q, shape) => I.noiseSweep(d, a, b, { q, shape });
const EXTRA = {
  click: (t, g) => { add(I.woodTick(1.9), t, g); add(I.woodTick(1.2), t + 0.045, g * 0.7); },
  fridge: (t, g) => { wet(thud(120, 0.1), t, g); add(puff(0.35, 900, 2600, 1, (x) => Math.sin(Math.PI * x)), t + 0.03, g * 0.5); add(I.glass(3), t + 0.12, g * 0.15); },
  spray: (t, g) => [0, 0.26].forEach((k) => { add(I.woodTick(1.6), t + k, g * 0.3); add(puff(0.2, 5200, 7600, 0.5, (x) => Math.min(1, x * 14) * (1 - x) ** 1.4), t + k + 0.02, g, 0.2); }),
  sniff: (t, g) => [0, 0.19, 0.38].forEach((k, i) => add(puff(i === 2 ? 0.26 : 0.13, 1300, 3100, 1.6, (x) => x ** 0.8 * (1 - x) ** 0.35 * 1.5), t + k, g * (i === 2 ? 1.1 : 0.8))),
  fan: (t, g) => { for (let i = 0; i < 7; i++) { add(I.paperFwip(0.75 + (i % 2) * 0.2, i + 3), t + i * 0.16, g, i % 2 ? 0.35 : -0.35); add(puff(0.14, i % 2 ? 500 : 900, i % 2 ? 900 : 500, 0.9, (x) => Math.sin(Math.PI * x)), t + i * 0.16, g * 0.6, i % 2 ? 0.35 : -0.35); } },
  knock: (t, g) => [0, 0.15].forEach((k) => { wet(thud(165, 0.07), t + k, g); add(I.tom(190, 0.07), t + k, g * 0.5); wet(I.woodTick(0.6), t + k, g * 0.6); }),
  heartbeat: (t, g) => [0, 0.72, 1.4].forEach((k) => add(I.heartbeat(), t + k, g)),
  tada: (t, g) => [[0, ['C5', 'E5', 'G5'], 0.12], [0.16, ['C5', 'E5', 'G5', 'C6'], 0.6]].forEach(([k, N, d]) => { N.forEach((n, i) => wet(I.brassNote(midi(n), d, { stab: true, seed: i + 1 }), t + k, g * 0.35, i * 0.2 - 0.3)); if (k) add(I.crash(), t + k, g * 0.18); }),
  womp: (t, g) => ['A#3', 'A3', 'G#3', 'G3'].forEach((n, i) => wet(I.brassNote(midi(n), i === 3 ? 0.6 : 0.17, { bright: 0.6, seed: i + 5 }), t + i * 0.2, g * 0.7)),
  record: (t, g) => add(I.scratch(0.32), t, g), glass: (t, g) => wet(I.glass(2), t, g),
  ring: (t, g) => { for (let i = 0; i < 8; i++) add(I.ting(midi(i % 2 ? 'E6' : 'C#6')), t + i * 0.055, g * 0.7); },
  riser: (t, g) => add(puff(0.6, 300, 5200, 2.2, (x) => x ** 2), t, g), slap: (t, g) => { wet(I.clap(), t, g); },
};
const SFX = { ...EXTRA, boom: (t, g) => { add(puff(0.16, 400, 3200, 1, (x) => x ** 2), t - 0.16, g * 0.5); wet(rumble(1.5, 74, 30), t, g); wet(thud(62, 0.45), t, g * 1.1); add(I.clap(), t, g * 0.22); }, ding: (t, g) => add(I.ting(midi('E6')), t, g), boing: (t, g) => add(I.boing(), t, g), pop: (t, g) => add(I.pop(1100), t, g), whoosh: (t, g) => add(sweep(0.35, 400, 3200), t, g), thud: (t, g) => add(thud(80, 0.3), t, g), bwomp: (t, g) => add(I.bwomp(), t, g), scratch: (t, g) => add(sweep(0.2, 3000, 300), t, g), sparkle: (t, g) => ['C6', 'E6', 'G6', 'C7'].forEach((n, i) => { const s = I.musicBox(midi(n), {}); add(s, t + i * 0.07, g * 0.5, i * 0.2 - 0.3); verb.addMono(s, t + i * 0.07, g * 0.3); }) };
T.beats.forEach((b, i) => {
  if (i && T.beats[i - 1].set !== b.set) add(sweep(0.28, 500, 3000), b.t0 - 0.1, 0.22);
  for (const a of b.acts) if (FX[a.do]) { let n = b.t1; if (a.do === 'run' || a.do === 'walk') { const p = b.place[a.who]; n = Math.min(b.t1, a.end || a.t + Math.hypot(a.to[0] - p[0], a.to[1] - p[1]) / (a.do === 'run' ? 6 : 2.4)); const c = b.acts.find((q) => q.who === a.who && q.t > a.t && ['fall', 'drop', 'launch', 'run', 'walk', 'sit'].includes(q.do)); if (c) n = Math.min(n, c.t - 0.3); } FX[a.do](a.t, a, n); }
  for (const p of b.props) if (p.do === 'drop') { add(sweep(0.35, 2600, 500, { q: 3 }), p.t + 0.04, 0.35); wet(thud(68, 0.3), p.t + 0.4, 1.2); add(I.tom(95, 0.16), p.t + 0.4, 0.6); [0.58, 0.68].forEach((k) => add(I.woodTick(0.8), p.t + k, 0.3)); } else if (p.do === 'pop') add(I.pop(1210), p.t, 0.5);
  for (const s of b.shotList || []) if (s.meme) SFX.boom(s.t, 0.7);
  for (const [n, w, g = 0.5] of b.sfx || []) { if (!SFX[n]) throw new Error(`beat ${i + 1}: no sound "${n}" (have ${Object.keys(SFX).join(', ')})`); SFX[n](b.T(w), g); }
});

// music: a sneaky comedy groove; a beat with "music": "stop" goes silent for the joke
const own = ['music.mp3', 'music.wav'].map((f) => path.join(dir, 'audio', f)).find(fs.existsSync);
const dream = () => { // "music": "dream": our own hazy, nostalgic bedroom-pop loop, with slightly wobbly tape
  const B = 60 / (plan.bpm || 96), tape = bus(), put = (s, t, g, p = 0) => tape.addMono(one(s), t, g, p), CH = [['F2', 'A3', 'C4', 'E4', 'G4'], ['E2', 'G3', 'B3', 'D4', 'F#4'], ['D2', 'F3', 'A3', 'C4', 'E4'], ['G2', 'F3', 'A3', 'B3', 'E4']];
  const TUNE = [[0, 'E5'], [1.5, 'G5'], [2, 'C6'], [3.5, 'B5'], [4.5, 'G5'], [6, 'F#5'], [8, 'A5'], [9.5, 'E5'], [10.5, 'F5'], [12, 'D5'], [13, 'E5'], [14.5, 'G5']];
  for (let bar = 0, t = 0.02; t < T.dur; bar++, t += 4 * B) { const [root, ...N] = CH[bar % 4];
    N.forEach((n, i) => { put(I.padNote(midi(n), 4 * B, { cutoff: 1500, seed: i + bar }), t, 0.2, i * 0.3 - 0.45); for (const [b, g] of [[0, 0.3], [1.5, 0.2], [2.5, 0.24]]) put(I.epiano(midi(n), B * 1.2), t + b * B + i * 0.012, g, 0.3 - i * 0.2); });
    for (const [b, o, d] of [[0, 0, 1.3], [1.5, 0, 0.45], [2, 12, 0.7], [3, 7, 0.8]]) put(I.bass(midi(root) + o, d * B, { bright: 0.5 }), t + b * B, 0.42);
    for (let k = 0; k < 8; k++) put(I.shaker(k % 2 ? 0.5 : 0.9, k + 1), t + (k / 2 + (k % 2 ? 0.07 : 0)) * B, 0.14, 0.25);
    for (const b of [0, 2.5]) put(I.kick({ punch: 0.5 }), t + b * B, 0.5); for (const b of [1, 3]) { put(I.rim(0.9, bar), t + b * B, 0.3); put(I.snare({ snap: 0.5, decay: 0.09 }), t + b * B, 0.16); }
    if (bar % 4 === 0) for (const [b, n] of TUNE) if (t + b * B < T.dur) { put(I.musicBox(midi(n), {}), t + b * B, 0.34, -0.15); put(I.musicBox(midi(n), {}), t + (b + 0.75) * B, 0.11, 0.4); } }
  const w = MIX.lofi(tape, { wow: 1.3, flutter: 0.8, lowpass: 5200, sat: 1.15 }) || tape; for (let i = 0; i < N; i++) { mus.L[i] += w.L[i]; mus.R[i] += w.R[i]; } mus.addMono(one(I.vinyl(T.dur, { crackle: 0.6, hiss: 0.5 })), 0, 0.25);
  let e = 0; for (let i = 0; i < N; i++) e += mus.L[i] ** 2 + mus.R[i] ** 2; const k = 0.1 / Math.sqrt(e / (2 * N) + 1e-9); for (let i = 0; i < N; i++) { mus.L[i] *= k; mus.R[i] *= k; } // always the same level under the voice
};
if (own) MIX.loadAudio(own, { at: 0, gain: 0.5, length: T.dur }).mixInto(mus, 1);
else if (plan.music === 'dream') dream();
else { const B = 60 / (plan.bpm || 138), BASS = ['C3', 'G2', 'C3', 'G2', 'F2', 'C3', 'G2', 'B2'], HOOK = ['E5', 0, 'G5', 'E5', 0, 'C5', 'D5', 0, 'F5', 0, 'A5', 'F5', 'E5', 0, 'D5', 'B4'];
  for (let t = 0.02, k = 0; t < T.dur - 0.5; t += B / 2, k++) { if (k % 2 === 0) mus.addMono(I.pizz(midi(BASS[(k / 2) % 8])), t, 0.5); else { mus.addMono(I.pizz(midi('E4')), t, 0.16, -0.3); mus.addMono(I.pizz(midi('G4')), t, 0.16, 0.3); } const h = HOOK[k % 16]; if (h) mus.addMono(I.marimba(midi(h), { decay: 0.3 }), t, 0.26, 0.15); mus.addMono(I.shaker(k % 2 ? 0.5 : 1), t, 0.1, -0.2); if (k % 4 === 0) mus.addMono(I.kick({ punch: 0.6 }), t, 0.35); if (k % 4 === 2) mus.addMono(I.rim(1, k), t, 0.22); } }
MIX.loadAudio(path.join(dir, 'audio', 'voice.wav'), { at: 0, gain: 1, length: T.dur }).mixInto(vo, 1); MIX.duck([mus], vo, { depth: 0.5 }); MIX.duck([fx], vo, { depth: 0.45 });
for (const b of T.beats) if (b.music === 'stop') MIX.gate(mus, b.t0 + 0.02, b.t1, 0.01);
const mix = MIX.mixdown({ mus, fx, vo, verb: reverb(verb, { room: 0.6, damp: 0.4 }) }, { mus: 0.5, fx: 0.42, vo: 1.9, verb: 0.5 }, { stemDir: null }); MIX.highpass(mix, 28); MIX.fadeOut(mix, T.dur - 0.25, T.dur); const r = MIX.master(mix, 0.8, undefined, { lufs: -14 }); MIX.writeWav(path.join(dir, 'audio', 'mix.wav'), mix);
const rms = (b, t0, t1) => { let s = 0, n = 0; for (let i = (t0 * SR) | 0; i < Math.min(b.L.length, t1 * SR); i++, n++) s += b.L[i] ** 2; return 10 * Math.log10(s / Math.max(1, n) + 1e-9); };
const said = (b) => b.words[b.words.length - 1].e + 0.05; // judge only while someone is talking
const weak = T.beats.filter((b) => rms(vo, b.words[0].t, said(b)) + 11.6 < rms(mus, b.words[0].t, said(b)) + 8 || rms(vo, b.words[0].t, said(b)) + 13.1 < rms(fx, b.words[0].t, said(b))).map((b) => b.i + 1);
console.log(`sound: ${r.lufs.toFixed(1)} LUFS` + (weak.length ? `, effects or music may cover the voice in beat ${weak.join(', ')}` : ', voice clear in every beat'));

if (process.env.SFX_TEST) for (const n of Object.keys(SFX)) { fx.L.fill(0); fx.R.fill(0); SFX[n](1, 0.5); let k = 0, e = 0, bad = 0, last = 0; fx.L.forEach((v, i) => { const a = Math.abs(v); k = Math.max(k, a); e += v * v; bad += !Number.isFinite(v); if (a > 0.01) last = i; }); console.log(n.padEnd(10), 'peak', k.toFixed(2), 'lasts', (last / SR - 1).toFixed(2) + ' s', bad ? 'BROKEN' : k < 0.05 ? 'TOO QUIET' : 'ok'); }
