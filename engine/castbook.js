// Turns every character in cast.json into reusable files: see-through pictures, a line-up and a 3D model (.glb).
import * as THREE from 'three';
import { GLTFExporter } from './vendor/GLTFExporter.js';
import { FACE } from './face.js';
import { person, drawFace, arm, leg, dog, cat } from './models.js';
const CAST = await (await fetch('/skill/cast.json')).json();
const gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.1; gl.setClearColor(0, 0);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 0.1, 80); scene.add(new THREE.HemisphereLight('#fff4e2', '#a8785a', 1.7)); const sun = new THREE.DirectionalLight('#ffe9c9', 2.5); sun.position.set(-4, 8, 7); scene.add(sun);
const make = (n) => { const c = CAST[n], m = c.animal ? (c.animal === 'dog' ? dog() : cat()) : person(c.look); if (m.hat) { m.hat.removeFromParent(); m.pom.removeFromParent(); } m.root.name = n; m.root.scale.setScalar(c.height || 1); face(m, n, {}); if (!c.animal) for (const k of 'LR') { arm(m, k); leg(m, k); } return m; };
function face(m, n, f) { if (m.face) drawFace(m.face, { ...(CAST[n].face || {}), ...FACE.happy, t: 0.3, ...f }); }
const shot = (w, h) => { gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); gl.render(scene, cam); return gl.domElement.toDataURL('image/png'); };
const LOOKS = [...Object.entries(FACE).filter(([k, v]) => k === v.pic), ['talk', { pic: 'happy', mouth: 'talk', mo: 0.8 }]];

globalThis.names = Object.keys(CAST);
globalThis.portrait = (n, yaw) => { const m = make(n), a = CAST[n].animal, h = (a ? 1.5 : 3.3) * (CAST[n].height || 1); m.root.rotation.y = (yaw * Math.PI) / 180; scene.add(m.root); cam.position.set(0, h * 0.55, h * (a ? 3.5 : 2.55)); cam.lookAt(0, h * 0.49, 0); const d = shot(900, 1200); scene.remove(m.root); return d; };
globalThis.headshot = (n, i) => { const m = make(n); face(m, n, LOOKS[i][1]); scene.add(m.root); const y = CAST[n].animal ? 0.85 : 2.4 * (CAST[n].height || 1); cam.position.set(0, y, CAST[n].animal ? 4 : 3.6); cam.lookAt(0, y, 0); const d = shot(600, 600); scene.remove(m.root); return d; };
globalThis.faces = (n) => { const cv = document.createElement('canvas'); cv.width = 2000; cv.height = 2000; const x = cv.getContext('2d'); x.fillStyle = '#9fd0e8'; x.fillRect(0, 0, 2000, 2000); return Promise.all(LOOKS.map(([k], i) => new Promise((r) => { const im = new Image(); im.onload = () => { x.drawImage(im, (i % 7) * 285, ((i / 7) | 0) * 400, 290, 290); x.fillStyle = '#1d1216'; x.font = '700 30px Segoe UI'; x.fillText(k, (i % 7) * 285 + 95, ((i / 7) | 0) * 400 + 330); r(); }; im.src = headshot(n, i); }))).then(() => cv.toDataURL('image/png')); };
globalThis.lookNames = LOOKS.map((l) => l[0]);
globalThis.lineup = () => { const G = [], N = globalThis.names; scene.background = new THREE.Color('#f3d9b8'); N.forEach((n, i) => { const m = make(n); m.root.position.x = (i - (N.length - 1) / 2) * 2.1; scene.add(m.root); G.push(m); if (!CAST[n].animal) arm(m, 'R', i % 2 ? 2.6 : 0.1, 0.4, 0.3); }); cam.position.set(0, 2.0, 14.2); cam.lookAt(0, 1.6, 0); const d = shot(2400, 760); G.forEach((m) => scene.remove(m.root)); scene.background = null; return d; };
globalThis.glb = async (n) => { const m = make(n); m.root.updateMatrixWorld(true); const b = new Uint8Array(await new GLTFExporter().parseAsync(m.root, { binary: true })); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
globalThis.READY = Promise.resolve('ok');
