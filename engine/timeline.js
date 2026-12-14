// Shared by picture (browser) and sound (node): turns plan.json + timings.json into exact times.
(function () {
  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const words = (s) => s.split(/\s+/).filter((w) => norm(w));
  const SETS = ['apartment', 'street', 'park', 'shop', 'night_room', 'night_next'];
  const LIGHTS = ['big', 'dark', 'soft', 'fridge'];
  const VERBS = ['run', 'walk', 'fall', 'get_up', 'jump', 'drop', 'launch', 'sink', 'pop', 'grow', 'spin', 'shake', 'dance', 'wave', 'point', 'cheer', 'shock', 'think', 'shrug', 'plead', 'sit', 'rest', 'hold', 'face', 'turn', 'look', 'hide', 'show', 'nod', 'no'];
  const FACES = ['laugh', 'grit', 'sly', 'smirk', 'happy', 'shock', 'uneasy', 'chill', 'upset', 'glare', 'suspicious', 'bruh', 'smug', 'pain', 'scream', 'rage', 'sparkle', 'think', 'panic', 'content', 'nervous', 'joy', 'sideeye', 'angry', 'sob', 'flat', 'scared', 'awkward', 'grin', 'sad', 'sleep', 'worried', 'confused', 'love', 'derp', 'cursed', 'chad', 'crylaugh', 'blank', 'stare', 'fine', 'dead'];
  const PROPS = ['phone', 'bottle', 'pizza_box', 'suitcase', 'product', 'table', 'sign', 'crate', 'coin', 'mug', 'plant', 'balloon', 'bed', 'lamp', 'sock', 'stink', 'scent', 'bedlamp', 'fridge', 'giftbox', 'bigbox', 'bow'];
  const ANIMAL = ['run', 'walk', 'fall', 'get_up', 'jump', 'drop', 'launch', 'sink', 'pop', 'grow', 'spin', 'shake', 'turn', 'look', 'hide', 'show', 'face', 'rest'];

  // match plan words to spoken words by letter position, so "five-minute" or "10" never breaks it
  function wordTimes(text, spoken) {
    const total = spoken.reduce((a, w) => a + norm(w[0]).length, 0) || 1, map = []; let c = 0;
    for (const w of spoken) { const n = norm(w[0]).length || 1; map.push([c, w[1], n, w[2]]); c += n; }
    const own = words(text), all = own.reduce((a, w) => a + norm(w).length, 0) || 1; let p = 0;
    const at = (q) => { for (let i = map.length - 1; i >= 0; i--) if (q >= map[i][0] - 0.01) { const m = map[i]; return m[1] + Math.min(1, (q - m[0]) / m[2]) * m[3]; } return map[0] ? map[0][1] : 0; };
    return own.map((w) => { const n = norm(w).length, s = at((p / all) * total), e = at(((p + n) / all) * total - 0.02); p += n; return { w, t: s, e: Math.max(e, s + 0.1) }; });
  }

  function load(plan, tm) {
    const beats = []; let g = 0;
    plan.beats.forEach((b, i) => {
      const own = words(b.text); let t0, t1, w;
      if (tm) { const T = tm.beats[i]; t0 = T.t0; t1 = T.t1; w = wordTimes(b.text, T.words).map((x) => ({ w: x.w, t: x.t + T.voice, e: x.e + T.voice })); }
      else { t0 = g; w = own.map((x, k) => ({ w: x, t: t0 + k / 3.6, e: t0 + (k + 0.9) / 3.6 })); t1 = t0 + own.length / 3.6 + 0.12; }
      g = t1;
      const T = (v) => {
        if (v == null) return t0; if (typeof v === 'number') return t0 + v;
        const m = String(v).match(/^(w(\d+)|end)\s*([+-]\s*[\d.]+)?$/); if (!m) throw new Error(`beat ${i + 1}: cannot read time "${v}" (use "w3", "w3+0.2", "end-0.5" or seconds)`);
        return (m[1] === 'end' ? t1 : w[Math.min(+m[2], w.length - 1)].t) + (m[3] ? +m[3].replace(/\s/g, '') : 0);
      };
      const acts = (b.do || []).map((a) => ({ ...a, t: Math.max(t0, T(a.at)), end: a.until != null ? T(a.until) : null })).sort((x, y) => x.t - y.t);
      const lights = (typeof b.light === 'string' ? [[b.light, 0]] : b.light || []).map(([m, at]) => { if (!LIGHTS.includes(m)) throw new Error(`beat ${i + 1}: no light "${m}" (have ${LIGHTS.join(', ')})`); return [m, T(at)]; });
      beats.push({ ...b, i, t0, t1, words: w, acts, lights, props: (b.props || []).map((p) => ({ ...p, t: p.at == null ? t0 - 9 : T(p.at) })), T });
    });
    beats.forEach((b) => (b.shotList = shots(b, beats)));
    return { beats, dur: g + (plan.tail ?? 0.35), cast: plan.cast, title: plan.title };
  }

  // Automatic camera: a cut at every beat and about every 1.5 s after, landing on a word.
  const CYCLE = [['medium', 14], ['close', -12], ['wide', -24], ['medium', -20], ['close', 16], ['wide', 18]];
  const BIG = ['run', 'drop', 'fall', 'launch', 'dance', 'jump', 'walk', 'grow', 'sink', 'pop'];
  function shots(b, all) {
    if (b.shots) return b.shots.map((s) => ({ az: 0, size: 'medium', ...s, t: b.T(s.at) })).sort((x, y) => x.t - y.t);
    const out = [], who = Object.keys(b.place || {}), cuts = [b.t0]; let k = b.i * 2;
    for (const w of b.words) if (w.t - cuts[cuts.length - 1] > 1.35 && b.t1 - w.t > 0.65) cuts.push(w.t);
    cuts.forEach((c, i) => {
      const n = cuts[i + 1] ?? b.t1, act = b.acts.filter((a) => a.t >= c - 0.1 && a.t < n && b.place[a.who] && !['look', 'turn', 'hide'].includes(a.do))[0], big = act && BIG.includes(act.do);
      const on = act ? act.who : b.speaker && b.place[b.speaker] ? b.speaker : who[i % who.length];
      let [size, az] = CYCLE[k++ % CYCLE.length]; if (big && size === 'close') size = 'medium'; if (!act && b.speaker === on) size = 'close';
      const prev = out[out.length - 1] || (b.i ? all[b.i - 1].shotList.slice(-1)[0] : null);
      if (prev && prev.on === on && prev.size === size) size = size === 'medium' ? (big ? 'wide' : 'close') : 'medium';
      out.push({ t: c, on, size, az, height: big && size !== 'wide' ? 'low' : 'chest' });
    });
    return out;
  }
  const API = { load, words, SETS, VERBS, FACES, PROPS, ANIMAL };
  if (typeof module !== 'undefined') module.exports = API; else globalThis.TIMELINE = API;
})();
