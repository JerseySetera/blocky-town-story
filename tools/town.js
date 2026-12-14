// The one command. Stories live in <project>/stories/<name>/ . Usage: node town.js help
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { spawn, spawnSync } = require('child_process');
const SKILL = path.join(__dirname, '..'), TL = require('../engine/timeline'), [cmd, name, ...args] = process.argv.slice(2), opt = (k) => { const i = args.indexOf(k); return i < 0 ? null : args[i + 1]; };
const HELP = `node town.js <command> <story>
  new <story> --text "..."     start a story (one beat per sentence)
  voice <story> [--target 30]  make the narration and word times
  check <story>                find staging problems (fix until 0)
  sheet <story> [t t t]        one picture per shot (or at the given seconds) -> sheet.jpg
  video <story>                sound + full render -> out.mp4
  sound <story>                redo only the sound of a finished video
  cast                         list characters      castbook   redraw assets/cast
  demo                         copy the example to stories/five-minutes
  doctor                       check that everything it needs is installed`;
const root = process.env.TOWN_ROOT || process.cwd(), dir = path.join(root, 'stories', name || '_'), cast = JSON.parse(fs.readFileSync(SKILL + '/cast.json', 'utf8')), die = (m) => { console.error(m); process.exit(1); };
const PY = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3'), FF = process.env.FFMPEG || 'ffmpeg', CHROME = process.env.CHROME || [(process.env.LOCALAPPDATA || '') + '/Google/Chrome/Application/chrome.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium-browser', '/usr/bin/chromium'].find(fs.existsSync);
const run = (c, a, o = {}) => { const r = spawnSync(c, a, { stdio: 'inherit', ...o }); if (r.status) die(`${path.basename(c)} failed`); };
const plan = () => JSON.parse(fs.readFileSync(dir + '/plan.json', 'utf8'));

// opens our own headless Chrome on a private port and closes only that one
async function browser(hash, fn) {
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' }, srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), [base, rel] = u.startsWith('/story/') ? [dir, u.slice(7)] : [SKILL, u.replace(/^\/skill\//, '')], f = path.resolve(base, rel); if (!f.startsWith(path.resolve(base) + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); if (!CHROME) die('Google Chrome was not found. Install it, or set CHROME to its path.');
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'town-')), ch = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${prof}`, '--no-first-run', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--ignore-gpu-blocklist', '--force_high_performance_gpu', 'about:blank']);
  let code = 0, sock; try {
    const ws = await new Promise((r, j) => { let b = ''; ch.stderr.on('data', (d) => { b += d; const m = b.match(/ws:\/\/\S+/); if (m) r(m[0]); }); setTimeout(() => j(new Error('Chrome did not start')), 20000); });
    const tabs = await (await fetch(`http://${new URL(ws).host}/json`)).json(); sock = new WebSocket(tabs.find((x) => x.type === 'page').webSocketDebuggerUrl); await new Promise((r) => (sock.onopen = r)); let id = 0; const wait = {}; sock.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { wait[d.id](d); delete wait[d.id]; } };
    const send = (method, params = {}) => new Promise((r) => { wait[++id] = r; sock.send(JSON.stringify({ id, method, params })); }), ev = async (x) => { const r = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.error) throw new Error(r.error.message); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text); return r.result.result.value; };
    await send('Page.enable'); await send('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}/skill/engine/index.html${hash}` });
    for (let i = 0; ; i++) { const s = await ev('globalThis.STAGE_ERROR || (globalThis.READY ? "ok" : "")').catch(() => ''); if (s === 'ok') break; if (s) throw new Error(s); if (i > 200) throw new Error('the stage did not load'); await new Promise((r) => setTimeout(r, 150)); } await ev('READY'); await fn(ev);
  } catch (e) { console.error(e.message); code = 1; }
  sock?.close(); ch.kill(); srv.close(); await new Promise((r) => setTimeout(r, 700)); try { fs.rmSync(prof, { recursive: true, force: true }); } catch {} if (code) process.exit(1);
}
const b64 = (s) => Buffer.from(s.includes(',') ? s.split(',')[1] : s, 'base64');

// mistakes that need no browser
function lint(p) {
  const out = [], R = Object.keys(p.cast || {}); for (const [r, c] of Object.entries(p.cast || {})) if (!cast[c]) out.push(`CAST ${r}: no character "${c}" (have ${Object.keys(cast).join(', ')})`);
  p.beats.forEach((b, i) => { const at = `beat ${i + 1}`; if (!TL.SETS.includes(b.set)) out.push(`SET ${at}: no place "${b.set}" (have ${TL.SETS.join(', ')})`); if (!b.place || !Object.keys(b.place).length) out.push(`PLACE ${at}: nobody is placed`);
    for (const r of Object.keys(b.place || {})) if (!R.includes(r)) out.push(`PLACE ${at}: "${r}" is not in the cast`); if (b.speaker && !R.includes(b.speaker)) out.push(`SPEAKER ${at}: "${b.speaker}" is not in the cast`);
    for (const a of b.do || []) { const an = cast[p.cast[a.who]]?.animal; if (!b.place?.[a.who]) out.push(`DO ${at}: "${a.who}" acts but is not placed`); if (!TL.VERBS.includes(a.do)) out.push(`VERB ${at}: no action "${a.do}"`); else if (an && !TL.ANIMAL.includes(a.do)) out.push(`VERB ${at}: ${a.who} is an animal and can't "${a.do}"`); if (a.face && !TL.FACES.includes(a.face)) out.push(`FACE ${at}: no face "${a.face}" (have ${TL.FACES.join(', ')})`); if (['run', 'walk'].includes(a.do) && !a.to) out.push(`VERB ${at}: ${a.do} needs "to": [x, z]`); if (a.do === 'hold' && !TL.PROPS.includes(a.item)) out.push(`HOLD ${at}: no item "${a.item}"`); }
    for (const q of b.props || []) { if (!TL.PROPS.includes(q.prop)) out.push(`PROP ${at}: no prop "${q.prop}" (have ${TL.PROPS.join(', ')})`); if (!Array.isArray(q.pos) || q.pos.length !== 3) out.push(`PROP ${at}: ${q.prop} needs "pos": [x, y, z]`); } });
  const n = TL.words(p.beats[0].text).length; if (n > 14) out.push(`HOOK beat 1: ${n} words, keep the opening rule to 12 or so`); return out;
}
const sound = () => run(process.execPath, [path.join(__dirname, 'sound.js'), dir]), needVoice = () => { if (!fs.existsSync(dir + '/timings.json')) die('No voice yet. Run: voice'); if (JSON.parse(fs.readFileSync(dir + '/timings.json')).beats.length !== plan().beats.length) die('The script changed. Run: voice'); };

(async () => {
  if (cmd === 'doctor') {
    const has = (c, a) => { const r = spawnSync(c, a, { encoding: 'utf8' }); return !r.error && r.status === 0; }, L = [
      ['Node 22 or newer', +process.versions.node.split('.')[0] >= 22, 'get it from nodejs.org'], ['Google Chrome or Edge', !!CHROME, 'install Chrome, or set CHROME to its path'],
      ['ffmpeg', has(FF, ['-version']), 'get it from ffmpeg.org, or set FFMPEG to its path'], ['Python 3', has(PY, ['--version']), 'get it from python.org, or set PYTHON to its path'],
      ['Python packages', has(PY, ['-c', 'import edge_tts, numpy']), `${PY} -m pip install edge-tts numpy`]];
    for (const [n, ok, fix] of L) console.log(`${ok ? 'OK     ' : 'MISSING'} ${n}${ok ? '' : ' -> ' + fix}`); process.exit(L.every((x) => x[1]) ? 0 : 1);
  }
  if (cmd === 'cast') { for (const [n, c] of Object.entries(cast)) console.log(n.padEnd(10), c.role); return; }
  if (cmd === 'new') { const text = opt('--text'); if (!/^[\w-]+$/.test(name || '') || !text) die(HELP); if (fs.existsSync(dir + '/plan.json')) die(`${dir} already exists`); fs.mkdirSync(dir, { recursive: true }); const b = text.match(/[^.!?]+[.!?]+["”']?|[^.!?]+$/g).map((s) => s.trim()).filter(Boolean); fs.writeFileSync(dir + '/plan.json', JSON.stringify({ title: name, note: 'SAMPLE · AI VOICES', cast: { me: 'hero' }, narrator: 'me', beats: b.map((t) => ({ text: t, set: 'street', place: { me: [0, 0, 0] }, do: [] })) }, null, 1)); console.log(`${dir}/plan.json: ${b.length} beats, ${TL.words(text).length} words`); return; }
  if (cmd === 'demo') { const d = path.join(root, 'stories', 'five-minutes'); if (fs.existsSync(d)) die(d + ' already exists'); fs.mkdirSync(d, { recursive: true }); fs.copyFileSync(SKILL + '/examples/five-minutes/plan.json', d + '/plan.json'); console.log(d); return; }
  if (cmd === 'castbook') { const out = SKILL + '/assets/cast'; fs.mkdirSync(out, { recursive: true }); await browser('#cast', async (ev) => { const looks = await ev('lookNames'); fs.writeFileSync(out + '/_lineup.png', b64(await ev('lineup()'))); fs.writeFileSync(out + '/_faces.png', b64(await ev('faces("hero")'))); for (const n of await ev('names')) { const d = path.join(out, n); fs.mkdirSync(d, { recursive: true }); for (const [v, y] of [['front', 0], ['three-quarter', 35], ['side', 90], ['back', 180]]) fs.writeFileSync(`${d}/${v}.png`, b64(await ev(`portrait(${JSON.stringify(n)},${y})`))); if (!cast[n].animal) for (let i = 0; i < looks.length; i++) fs.writeFileSync(`${d}/face-${looks[i]}.png`, b64(await ev(`headshot(${JSON.stringify(n)},${i})`))); fs.writeFileSync(`${d}/${n}.glb`, b64(await ev(`glb(${JSON.stringify(n)})`))); console.log(n); } }); return; }
  if (!cmd || !name || !fs.existsSync(dir + '/plan.json')) die(name && cmd !== 'help' ? `No story at ${dir}\n\n${HELP}` : HELP);
  const L = lint(plan()); if (cmd !== 'voice' && L.length) die(L.join('\n') + `\n${L.length} problem(s)`);
  if (cmd === 'voice') run(PY, [path.join(__dirname, 'voice.py'), dir, ...(opt('--target') ? [opt('--target')] : [])]);
  else if (cmd === 'check') await browser('', async (ev) => { const r = await ev('check()'); console.log(r.problems.join('\n') || 'No problems'); console.log(`${r.problems.length} problem(s), ${r.dur.toFixed(1)} s, ${r.shots} shots (a cut every ${(r.dur / r.shots).toFixed(1)} s)`); });
  else if (cmd === 'sheet') await browser('', async (ev) => { const ts = args.length ? args.map(Number) : await ev('shotTimes()'), c = Math.min(8, ts.length), w = 240, h = 426; const ff = spawn(FF, ['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-i', '-', '-vf', `scale=${w}:${h},tile=${c}x${Math.ceil(ts.length / c)}`, '-frames:v', '1', dir + '/sheet.jpg'], { stdio: ['pipe', 'inherit', 'inherit'] }); for (const t of ts) ff.stdin.write(b64(await ev(`grab(${t})`))); ff.stdin.end(); await new Promise((r) => ff.on('close', r)); console.log(`${dir}/sheet.jpg: ${ts.map((t) => t.toFixed(1)).join(' ')}`); });
  else if (cmd === 'sound') { needVoice(); if (!fs.existsSync(dir + '/out.mp4')) die('No video yet. Run: video'); sound(); run(FF, ['-y', '-v', 'error', '-i', dir + '/out.mp4', '-i', dir + '/audio/mix.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', dir + '/out.tmp.mp4']); fs.renameSync(dir + '/out.tmp.mp4', dir + '/out.mp4'); console.log(dir + '/out.mp4'); }
  else if (cmd === 'video') { needVoice(); sound(); await browser('', async (ev) => { const n = Math.round((await ev('DUR')) * 30), t0 = Date.now(), ff = spawn(FF, ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-i', dir + '/audio/mix.wav', '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', dir + '/out.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] });
      for (let i = 0; i < n; i++) { if (!ff.stdin.write(b64(await ev(`grab(${i / 30})`)))) await new Promise((r) => ff.stdin.once('drain', r)); if (i && i % 300 === 0) console.log(`${Math.round((i / n) * 100)}%`); } ff.stdin.end(); if (await new Promise((r) => ff.on('close', r))) throw new Error('ffmpeg failed'); console.log(`${dir}/out.mp4: ${(n / 30).toFixed(1)} s, made in ${((Date.now() - t0) / 1000).toFixed(0)} s`); }); }
  else die(HELP);
})();
