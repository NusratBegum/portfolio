/* The flamingo's lagoon: one island per project, her desk in the middle, and she flies to the island you pick.
   assets/flamingo.glb and assets/islands.glb are 3D Builds (made with design/lagoon/export.mjs in the Portfolio-New repo); islands.js puts the land and the small things around them. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { dress, makeFlamingo } from './flamingo.js';
import { bend, clock, dice, dry, ink, wash } from './kit.js';
import { LAND, CLIFFS, buildIsland, buildCliffs, buildBoat, buildTrain } from './islands.js';
import { ease, part, spring, trip } from './move.js';
import { makeSea } from './sea.js';
import { boards, makeStories } from './stories.js';

const { sin, cos, PI, min, max, hypot } = Math;
const $ = (q) => document.querySelector(q), root = document.documentElement;
const mix = (a, b, t) => a + (b - a) * t, clamp = (t, a = 0, b = 1) => min(b, max(a, t));
const damp = (k, dt) => 1 - Math.exp(-k * dt), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const [SKY, HAZE, MIST] = ['--sky', '--haze', '--mist'].map((v) => getComputedStyle(root).getPropertyValue(v).trim());

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); // throws without WebGL: the plain page stays
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 1, 900); scene.fog = new THREE.Fog(MIST, 60, 140);
/* ── loading: how far it is, for the screen in index.html. Every quarter draws one more project there ── */
const loader = $('#load'), sketches = loader.querySelectorAll('figure'), loaded = (n) => { loader.style.setProperty('--p', n); loader.ariaValueNow = n; for (let i = 0; i < n / 25; i++) setTimeout(() => sketches[i].classList.add('on'), 250 + 480 * i - performance.now()); }; let share = 25; loaded(share); // this script is the first quarter
if (CALM) loader.remove();
const plain = (color, more) => new THREE.MeshBasicMaterial({ color, ...more });
const add = (to, geo, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); to.add(o); return o; };

/* ── light: a warm sun from the left, and the sky and the water filling the shade ── */
const sun = new THREE.DirectionalLight('#fff1dc', 2.15), sunAt = V3(-0.62, 0.86, 0.5).multiplyScalar(50); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; scene.add(sun, sun.target);
scene.add(new THREE.HemisphereLight('#e9f4ff', '#bfe6dc', 1.95));
const shine = (at, size) => { sun.target.position.copy(at); sun.position.copy(at).add(sunAt); Object.assign(sun.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: 130 }); sun.shadow.camera.updateProjectionMatrix(); renderer.shadowMap.needsUpdate = true; };

/* ── the map: where things stand on a wide and on a tall screen ── */
const [flamingo, islands] = await Promise.all([new URL('./assets/flamingo.glb', import.meta.url), new URL('./assets/islands.glb', import.meta.url)].map((f) => new GLTFLoader().loadAsync(f.href).then((g) => { loaded(share += 25); return g; }))); // a file that fails to load leaves the plain page
if (!root.classList.contains('three')) throw new Error('The lagoon came too late, the plain page is already showing');
const parts = dress(islands), ROW = { stocksense: -260, diabetes: -140, desk: 0, bangkok: 140, eadd: 260 }; // mm: they stand side by side in one model
const unpack = (to, id) => { islands.scene.scale.setScalar(1 / 20); islands.scene.position.x = -ROW[id] / 20; for (const n in parts) if (n.startsWith(id + '_') && !n.endsWith('_sand')) to.attach(parts[n]); }; // 20 mm there is 1 here; the land comes from islands.js
const PLACES = { // wide and tall: x, z, and on tall where the middle of its name goes, clear of the next island; build: how the 3D Build stands, x, z, scale
  stocksense: { wide: [-16.6, -0.4], tall: [-4.1, -1.7, [0, 0, 4]], build: [0, -0.35, 1.2] }, diabetes: { wide: [-10.6, -12.6], tall: [4.1, -1.7, [0, 0, 4]], build: [0, -0.35, 1.18] },
  bangkok: { wide: [10.8, -12.6], tall: [-4, 13.4, [-0.5, 0, 6.2]], build: [0.2, 0.1, 1.02] }, eadd: { wide: [16.8, -1.4], tall: [3.5, 13.1, [-0.4, 0, 7.2]], build: [0.35, -0.35, 1] }, about: { wide: [0, 7.4], tall: [0, -13.9, [0, 0, 6.3]] },
};
const HERO = 1.5, desk = new THREE.Group(), TAP = 1.3; // how far the kick swings for the toes to reach the keys
const spots = Object.entries(PLACES).map(([id, at], n) => {
  const g = new THREE.Group(), land = buildIsland(id), { r, top } = LAND[id]; g.add(land); scene.add(g);
  if (id === 'about') { unpack(desk, 'desk'); land.add(desk); } else { const b = new THREE.Group(), [x, z, k] = at.build; unpack(b, id); b.scale.setScalar(k); b.position.set(x, top - 0.3 * k, z); land.add(b); }
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 3.6, 16), plain('#fff', { visible: false })); hit.position.y = 1.7; hit.userData.id = id; g.add(hit);
  return { id, ...LAND[id], ...at, g, land, hit, tag: $(`#map a[href="#${id}"]`), lift: 0, show: 1, wet: CALM ? 9 : -1, n }; // wet: seconds since her colour reached it
});
const spot = Object.fromEntries(spots.map((s) => [s.id, s])), home = spot.about, stories = makeStories(spot, parts);
const train = buildTrain(); train.position.set(0, 2.78, -1.42); spot.bangkok.land.add(train);
const beam = add(spot.eadd.land, new THREE.ConeGeometry(1.7, 8, 28, 1, true).translate(0, -4, 0).rotateZ(PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { bend }, vertexShader: 'varying float far;\n#include <common>\nvoid main() { far = position.x / 8.; vec3 transformed = position;\n#include <project_vertex>\n}', fragmentShader: 'varying float far; void main() { gl_FragColor = vec4(1., .95, .66, .5 * (1. - far)); }' }), 0.35, 1.45 + 4.1, -0.35); // it fades out over the water
const cliffs = buildCliffs(); scene.add(cliffs);

/* ── the water ── */
const { water, coast, survey } = makeSea(renderer, [...spots, ...CLIFFS.map(() => ({ seed: 0.4 }))]); scene.add(water); CLIFFS.forEach(([x, z], i) => coast[spots.length + i].set(x, z, 0, 0));

/* ── sky: the air is a gradient that ends at the horizon; clouds and far islands are painted once per screen size and stand on it. All of it is behind her name ── */
const CLOUDS = [[0.6, 0.1, 0.034, [-1.5, 0.5, -0.65, 0.9, 0.45, 1.15, 1.5, 0.6]], [0.83, 0.05, 0.024, [-1.1, 0.6, 0, 1, 1.05, 0.7]], [0.47, 0.165, 0.017, [-0.9, 0.6, 0.1, 0.95, 1, 0.5]], [0.05, 0.12, 0.026, [-1.3, 0.55, -0.4, 1, 0.7, 0.75]], [-0.3, 0.08, 0.03, [-1.2, 0.6, -0.1, 1.1, 1.1, 0.7]], [1.28, 0.13, 0.03, [-1.4, 0.5, -0.5, 1, 0.6, 1.1, 1.5, 0.5]]]; // middle, height over the horizon, size, then pairs: where a disc sits and how big it is
const air = document.createElement('div'), sky = document.createElement('canvas'), WIDER = 1.8; air.id = 'air'; sky.id = 'sky'; sky.setAttribute('aria-hidden', 'true');
const paintSky = () => {
  const w = innerWidth * WIDER, h = innerHeight / 2, k = min(devicePixelRatio, 2), x = sky.getContext('2d'); sky.width = w * k; sky.height = h * k; sky.style.width = w + 'px'; sky.style.height = h + 'px'; x.scale(k, k);
  if (wide || open) for (const [cx, up, size, discs] of CLOUDS) { // on a tall map the greeting has the whole sky
    const r = size * max(innerWidth, h * 2), y = h - up * h * 2, mid = w / 2 + (cx - 0.5) * innerWidth; for (const [tint, low] of [['#ffffff', 0], ['#e6f1f7', 0.62]]) { x.save(); x.beginPath(); x.rect(0, y - r * (1.2 - low * 1.5), w, h); x.clip(); x.fillStyle = tint; x.beginPath(); for (let i = 0; i < discs.length; i += 2) { const q = mid + discs[i] * r, z = discs[i + 1] * r; x.moveTo(q + z, y); x.arc(q, y, z, 0, PI, true); } x.fill(); x.restore(); } }
  const unit = max(innerHeight, innerWidth * 0.5) / 100; for (const [tint, seed, tall, gap] of [['#d3eef5', 31, 7.5, 9], ['#bfe4ee', 12, 5, 15]]) { // far limestone islands, two layers of pale blue
    const rand = dice(seed); x.fillStyle = tint; for (let q = rand() * gap; q * unit < w; q += gap * (0.4 + rand())) { const a = (1.6 + rand() * 2.6) * unit, b = tall * unit * (0.3 + rand() * 0.7), c = q * unit; x.beginPath(); x.moveTo(c - a, h); x.bezierCurveTo(c - a * 0.86, h - b * 0.7, c - a * 0.7, h - b, c - a * 0.1, h - b); x.bezierCurveTo(c + a * 0.55, h - b, c + a * 0.62, h - b * 0.62, c + a, h); x.fill(); } }
};
const gulls = Array.from({ length: 7 }, (_, i) => { const g = new THREE.Group(), wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.17, 0, 0, 0.17, 0.55, 0.16, 0.05, 0, 0, -0.17, 0.55, 0.16, 0.05, 0.5, 0.16, -0.2, 0.5, 0.16, -0.2, 0.55, 0.16, 0.05, 1.2, 0, 0.2], 3)); for (const s of [1, -1]) add(g, wing, plain('#ffffff', { side: THREE.DoubleSide })).scale.x = s; add(g, new THREE.SphereGeometry(1, 10, 8), plain('#f3f7f8')).scale.set(0.1, 0.1, 0.36); g.scale.setScalar(0.6); g.userData = { r: 6 + i * 2.6, h: 8 + (i % 3) * 1.6, v: 0.16 - i * 0.012, a: i * 1.9 }; scene.add(g); return g; });
const boat = buildBoat(); scene.add(boat);

/* ── the flamingo ── */
const { bird, set, tall } = makeFlamingo(flamingo); scene.add(bird); bird.rotation.order = 'YXZ'; const her = add(bird, new THREE.CylinderGeometry(1.1, 1.1, tall, 8), plain('#fff', { visible: false }), 0, tall / 2);
const perch = (s) => s === home ? { at: V3(0, s.top, 0).add(s.g.position), yaw: PI / 2 - 0.3, size: big, look: 0 } : { at: V3(-s.r - 1, 0, 1.6).add(s.g.position), yaw: PI / 2 - 0.35, size: 0.8, look: 1 };
let big = 1, open = null, flight = null, stand = null;
const soar = (a, b, high, near) => new THREE.CubicBezierCurve3(a, V3(mix(a.x, b.x, 0.14), a.y + high * 1.35, mix(a.z, b.z, 0.14) + near), V3(mix(a.x, b.x, 0.74), b.y + high * 1.15, mix(a.z, b.z, 0.74) + near), b);
const flyTo = (s, by = 0) => { // by: which way you scrolled, so more scrolling carries her on or back
  const to = perch(s), from = { at: bird.position.clone(), yaw: bird.rotation.y, look: stand === home ? 0 : 1, size: bird.scale.x }, far = hypot(to.at.x - from.at.x, to.at.z - from.at.z), aloft = !!flight && flight.air > 0.4; stand = s;
  if (CALM || far < 0.01) { flight = null; land(); arrive(); return; }
  flight = { from, to, by, aloft, air: 0, t: 0, push: 0, halt: 0, time: 1.5 + far * 0.055, path: soar(from.at, to.at, 1.5 + far * 0.1, wide ? 2 + far * 0.13 : 2), cam: { ...now }, side: clamp((to.at.x - from.at.x) / 10, -1, 1) }; if (!aloft && from.at.y < 0.3) ripple(from.at.x, from.at.z); light();
};
const land = () => { const p = perch(stand); bird.position.copy(p.at); bird.rotation.y = p.yaw; bird.rotation.x = bird.rotation.z = 0; bird.scale.setScalar(p.size); };
const arrive = () => { root.dataset.bird = stand.id; if (open === stand && !CALM) play(); light(); };
const turnTo = (a, b, t) => a + Math.atan2(sin(b - a), cos(b - a)) * t;

/* the stories: she lands and it plays, the button plays it again, the slider is the visitor's; with motion off the button shows how it ends */
const dial = $('#play'), knob = dial.querySelector('button'), slider = dial.querySelector('input'), said = dial.querySelector('output');
let show = null, at = 0, running = false, goal = null, aim = 0; // goal: where the visitor has put the slider, the island follows
const put = (v) => { at = v; const words = show.at(v); drawn = null; if (goal === null) slider.value = v; if (said.textContent !== words) { said.textContent = words; slider.ariaValueText = words; } };
const play = () => { if (!show) return; goal = null; said.ariaLive = 'off'; running = !CALM; put(CALM ? show.to : show.from); }; // read out loud only at the end, not every step
const tune = (id) => { if (show) show.at(show.rest); running = false; goal = null; show = stories[id] ?? null; dial.classList.toggle('on', !!show); dial.inert = !show; if (show) { knob.lastElementChild.textContent = show.button; dial.querySelector('label span').textContent = show.label; slider.min = show.min; slider.max = show.max; slider.step = show.step; put(CALM ? show.rest : show.from); } };
knob.addEventListener('click', play); slider.addEventListener('input', () => { running = false; said.ariaLive = 'polite'; goal = +slider.value; if (CALM) put(goal); });

/* ripples where she lands or where you press the water */
const drops = Array.from({ length: 6 }, () => ({ m: add(scene, new THREE.RingGeometry(0.95, 1, 72).rotateX(-PI / 2), plain('#ffffff', { transparent: true, opacity: 0, depthWrite: false }), 0, 0.03), t: 1 }));
let drop = 0; const ripple = (x, z) => { const d = drops[drop++ % drops.length]; d.m.position.x = x; d.m.position.z = z; d.t = 0; };

/* drops: of paint while she colours the lagoon in, of water when she takes off */
const drips = Array.from({ length: 26 }, () => ({ m: add(scene, new THREE.SphereGeometry(1, 8, 6), plain('#ffffff', { visible: true })), v: V3(), life: 0 })), INKS = ['#ff9393', '#cf4444', '#ffc13d', '#7fd0b4', '#5d86e6', '#ff8b5e']; for (const d of drips) d.m.visible = false; let dripped = 0;
const drip = (at, paint) => { const d = drips[dripped++ % drips.length], q = () => Math.random() - 0.5; d.m.material.color.set(paint ? INKS[dripped % INKS.length] : '#e9fbff'); d.m.scale.setScalar((paint ? 0.12 : 0.07) + Math.random() * 0.09); d.m.position.copy(at).add(P.set(q() * 1.2, paint ? 0.6 : 0.1, q() * 1.2)); d.v.set(q() * 1.6, Math.random() * 1.5, q() * 1.6); d.life = 1.3; };

/* ── camera: it backs away until everything it should show fits its part of the screen ── */
let greeting = 0, wide = true, turn = 0, turned = 0; // turn: how far you dragged the view round
const TAN = Math.tan((camera.fov * PI) / 360), X = V3(), Y = V3(), Z = V3(), Q = V3();
const frame = (at, tilt, yaw, [left, right, bottom], sets, even) => { // sets: points, and the line on the screen they must stay under
  const w = innerWidth, h = innerHeight; let d = 40, x = 0, y = 0; Z.set(sin(yaw) * cos(tilt), sin(tilt), cos(yaw) * cos(tilt)); X.set(cos(yaw), 0, -sin(yaw)); Y.crossVectors(Z, X);
  for (let i = 0; i < 14; i++) {
    let l = 1e9, r = -1e9, low = 1e9, k = 0; const tops = sets.map(([points, top]) => { let up = -1e9; for (const p of points) { Q.subVectors(p, at); const s = h / 2 / TAN / max(4, d - Q.dot(Z)), px = Q.dot(X) * s, py = Q.dot(Y) * s; l = min(l, px); r = max(r, px); low = min(low, py); up = max(up, py); } return [up, top]; }); if (even) { r = max(r, -l); l = -r; } // even: what it looks at stays in the middle
    k = (r - l) / (right - left); for (const [up, top] of tops) k = max(k, (up - low) / (bottom - top)); const spare = min(...tops.map(([up, top]) => bottom - top - (up - low))) / 2;
    x = (l + r) / 2 - ((left + right) / 2 - w / 2); y = -low - (bottom - h / 2) + max(0, spare); d *= mix(1, k, 0.9);
  }
  return { at, d, tilt, x, y };
};
const PAST = 1.22, level = (v, line) => { // bends the sea until its horizon lies on this line of the screen
  const want = ((innerHeight / 2 - v.y - line) * TAN * 2) / innerHeight, top = (b) => { let p = -1, at = 1; for (let u = 1; u < 9; u += 0.04) { const q = (Math.tan(v.tilt) * (u - 1) - v.at.y / v.d / cos(v.tilt) - b * max(0, u - PAST) ** 2) / u; if (q > p) { p = q; at = u; } } return [p, at]; };
  let a = 0, b = 60; for (let i = 0; i < 24; i++) if (top((a + b) / 2)[0] > want) a = (a + b) / 2; else b = (a + b) / 2; return { ...v, b, far: 1.15 + (top(b)[1] - 1.15) * 2.4 }; // far: how deep the mist is, thin enough to leave the line clear
};
const ringOf = (s, high, round = 1.12, more = s.also) => [...Array.from({ length: 10 }, (_, i) => V3(cos(i * 0.628) * s.r * round, 0, sin(i * 0.628) * s.r * round)), ...[-1, 1].map((q) => V3(q * s.r * 0.6, high, 0))].concat((wide && more || []).map((p) => V3(...p))).map((p) => p.add(s.g.position)), herHead = (s) => { const { at, size } = perch(s); return [-0.9, 0.9].map((q) => V3(q * size, tall * size, 0).add(at)); };
const pack = ({ at, ...v }, yaw = 0) => ({ ax: at.x, ay: at.y, az: at.z, ...v, yaw }), blend = (a, b, t) => Object.fromEntries(Object.keys(b).map((k) => [k, mix(a[k], b[k], t)]));
let views = {}, tour = []; // worked out once per screen size
const look = () => {
  const w = innerWidth, h = innerHeight, hello = $('#hello').getBoundingClientRect().bottom, middle = spots.reduce((v, s) => v.add(s.g.position), V3()).divideScalar(spots.length); views = { map: frame(middle, wide ? 0.3 : 0.69, 0, [wide ? 26 : 12, w - (wide ? 26 : 12), h - (h < 480 ? 48 : wide ? 134 : 106)], [[spots.flatMap((s) => ringOf(s, s === home ? 1 : s.high)).concat(V3(0, 0, -home.r * 2.4).add(home.g.position), wide ? [] : V3(4.4, 0, 6.8).add(spot.eadd.g.position)), hello + 14], [herHead(home), hello + 14]], wide) }; views.map = pack(level(views.map, hello - 1)); greeting = hello;
  tour = (wide ? ['stocksense', 'diabetes', 'bangkok', 'eadd'] : ['eadd', 'bangkok', 'stocksense', 'diabetes']).map((id, i) => { const s = spot[id], yaw = wide ? [-0.42, -0.2, 0.2, 0.42][i] : [0.2, -0.2, -0.2, 0.2][i], tilt = (wide ? [0.19, 0.4, 0.4, 0.19] : [0.24, 0.24, 0.36, 0.36])[i]; return { s, view: pack(level(frame(V3(0, 2.4, 0).add(s.g.position), tilt, yaw, [w * 0.12, w * 0.88, h * 0.88], [[ringOf(s, s.high + 0.6, 1.1, []).concat(V3(0, s.high * 0.62 + 3.4, s.r + 1.4).add(s.g.position)), h * 0.12]]), h * 0.3), yaw) }; });
  for (const s of spots) { const sheet = $(`#${s.id}`).getBoundingClientRect(), bar = s === home ? 34 : dial.offsetHeight + (h < 480 ? 16 : 40), box = wide ? [30, w - sheet.width - 54, h - bar] : [10, w - 10, h - sheet.height - bar + 14]; views[s.id] = pack(level(frame(V3(-0.5, 2.1, 0).add(s.g.position), wide ? 0.2 : 0.23, wide ? 0.16 : 0.1, box, [[[...ringOf(s, s.high, 1.32, (s.also ?? []).concat(s.stage ?? [])), ...herHead(s)], wide && h > 480 ? 30 : 62]]), h * (wide ? 0.27 : 0.17)), wide ? 0.16 : 0.1); }
};
const now = { ax: 0, ay: 0, az: 0, d: 60, tilt: 0.5, x: 0, y: 0, b: 0, far: 2, yaw: 0 }, speed = {};
const shot = () => { // the picture the camera should take at this moment
  const f = flight, to = views[open?.id ?? 'map']; if (!f) return to;
  if (f.stops) { let i = 1; while (i < f.stops.length - 1 && f.stops[i][0] < f.way) i++; const [a, from] = f.stops[i - 1], [b, next] = f.stops[i]; return blend(from, next, clamp((f.way - a) / (b - a))); }
  const v = blend(f.cam, to, part(f.t, 0.03, 0.9)), c = sin(PI * f.t) ** 2 * 0.66, p = bird.position; // it goes from one view to the next, and in between it flies along with her
  return { ...v, ax: mix(v.ax, p.x, c), ay: mix(v.ay, p.y + 0.4, c), az: mix(v.az, p.z, c), d: mix(v.d, min(v.d, wide ? 17 : 25), c), tilt: mix(v.tilt, 0.17, c), x: v.x * (1 - c), y: v.y * (1 - c), yaw: v.yaw - c * 0.55 * f.side };
};
const aimCamera = (dt) => { // dt 0: be there now
  const v = shot(), idle = CALM || flight ? 0 : wide ? 1 : 0.5, want = { ...v, yaw: v.yaw + turned + (CALM ? 0 : mouse.x * 0.045 + idle * 0.026 * sin(T * 0.27)), tilt: v.tilt + idle * 0.008 * sin(T * 0.21) }, stiff = flight?.stops ? 3.6 : flight ? 8 : 4.6; // while nothing happens it still breathes a little
  for (const k in now) if (dt) spring(now, speed, k, want[k], stiff, dt); else { now[k] = want[k]; speed[k] = 0; }
  X.set(now.ax, now.ay, now.az); camera.position.set(sin(now.yaw) * cos(now.tilt), sin(now.tilt), cos(now.yaw) * cos(now.tilt)).multiplyScalar(now.d).add(X); camera.lookAt(X); camera.near = now.d * 0.12; bend.value.set(now.d * PAST, now.b / now.d); scene.fog.near = now.d * 1.15; scene.fog.far = now.d * now.far; ink.linewidth = clamp(84 / now.d, 0.9, 2.2); camera.setViewOffset(innerWidth, innerHeight, now.x, now.y, innerWidth, innerHeight); camera.updateMatrixWorld();
  let p = -1; for (let u = 1; u < 9; u += 0.04) p = max(p, (Math.tan(now.tilt) * (u - 1) - now.ay / now.d / cos(now.tilt) - now.b * max(0, u - PAST) ** 2) / u); const line = innerHeight / 2 - now.y - (p * innerHeight) / 2 / TAN; // where the sea ends on the screen: the sky stands on that line
  air.style.transform = `scaleY(${max(0, line + 2) / innerHeight})`; sky.style.transform = `translate(${clamp(now.yaw * innerHeight * 0.75 + (CALM ? 0 : 0.01 * innerWidth * sin(T * 0.06)), innerWidth * -0.4, innerWidth * 0.4)}px,${line + 1 - innerHeight / 2}px)`; // clouds drift, and slide by when the camera turns
};
/* a slow graphics chip gets a softer picture in small steps, then fewer shadow updates: [sharpness, frames per shadow (0: only when something lands)].
   It is tried out behind the loading screen, so the opening already runs at the right one */
const LADDER = [[1, 2], [0.82, 2], [0.68, 3], [0.5, 0]]; let step = 0, frames = 0, tried = 0, ready = 0, pace = 16, before = 0, judged = 0, capped = false;
const sharpen = () => { drawn = null; /* a new size wipes the canvas */ const best = min(devicePixelRatio, 2, Math.sqrt(5.2e6 / (innerWidth * innerHeight))); renderer.setPixelRatio(max(min(1, best), best * LADDER[step][0])); };
const soften = () => { if (!LADDER[step + 1]) return false; step++; sharpen(); return true; };
const tryOut = () => { // one frame, timed until the graphics chip has really finished it; the first two only warm it up
  const t = performance.now(), dot = new Uint8Array(4), gl = renderer.getContext(); survey(); renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); const took = performance.now() - t;
  if (++tried < 3) return; pace = tried === 3 ? took : min(pace, took); if (tried < 5 && pace < 120) return; // the best of three
  if (pace > 120) { step = LADDER.length - 1; sharpen(); tried = 99; } else if (pace > 13 && soften()) tried = 2; else tried = 99;
};
const keepPace = (gap) => { pace = mix(pace, min(gap, 100), 0.05); if (capped || ++judged < 60 || pace < 21) return; const steady = (v) => v > 31 && v < 36; if (steady(pace) && steady(before)) { capped = true; step--; sharpen(); return; } before = pace; judged = 0; soften(); }; // a screen that only shows 30 frames a second is not a slow chip

const resize = () => {
  wide = innerWidth / innerHeight > 1; root.classList.toggle('wide', wide); sharpen(); renderer.setSize(innerWidth, innerHeight, false); ink.resolution.set(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight;
  const base = 1, k = wide ? HERO : 1.15, { r, top, high } = LAND.about; big = base * k; Object.assign(home, { r: r * k, top: top * k, high: high * k }); home.g.scale.setScalar(k); // on a wide screen her island is the big one in front
  const apart = wide ? clamp(innerWidth / innerHeight / 1.6, 1, 1.45) : clamp(innerWidth / innerHeight / 0.36, 1, 1.6); // spread the islands sideways as far as the screen is wide
  for (const s of spots) { const [x, z] = wide ? s.wide : s.tall; s.g.position.set(x * apart, 0, z); coast[s.n].x = x * apart; coast[s.n].y = z; } desk.scale.setScalar(0.33); desk.position.set(1.52, top, 0.12); // the left keys lie where her toes come down
  drawn = null; if (opening && begun) reveal(); if (flight && !opening) { flight = null; land(); arrive(); } else if (stand && !opening) land(); look(); if (opening) { flight = tourOf(); bird.position.copy(flight.from.at); } aimCamera(0); light(); paintSky(); farAway();
};
const farAway = () => { cliffs.visible = open ? innerHeight > 480 : wide; CLIFFS.forEach(([, , r], i) => { coast[spots.length + i].z = cliffs.visible ? r * 0.86 : 0; }); }; // on a tall map the greeting has the whole horizon, and up close on a low screen the cliffs would be cut off
const light = () => open && !flight ? shine(open.g.position, 11) : shine(V3(), wide ? 26 : 23);

/* ── choosing an island: the address keeps it, so Back works and links can be shared ── */
const choose = () => {
  const s = spot[location.hash.slice(1)] ?? null; if (s === open) return; if (opening) hurry();
  const was = open; $('.open')?.classList.remove('open'); open = s; turn = 0; tune(s?.id); root.classList.toggle('away', !!s); light(); if (!s !== !was) { farAway(); if (!wide) paintSky(); }
  for (const t of spots) t.tag.inert = !!s; for (const q of ['#hello', '.go']) $(q).inert = !!s; $('#back').inert = !s;
  if (s) { const sheet = $(`#${s.id}`); sheet.classList.add('open'); sheet.scrollTop = 0; sheet.querySelector('h2').focus({ preventScroll: true }); } else was?.tag.focus({ preventScroll: true });
  flyTo(s ?? home, rolling); rolling = 0; if (CALM) { turned = 0; aimCamera(0); }
};
addEventListener('hashchange', choose);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) location.hash = 'map'; });
/* scroll, swipe or arrow keys take her to the next island. Keep scrolling and she flies faster, scroll back and she turns round; let go and she lands by herself.
   One long scroll is one island, and a card with more to read scrolls first */
const STOPS = ['map', 'stocksense', 'diabetes', 'bangkok', 'eadd', 'about']; let moved = -1e4, rolled = -1e4, pull = 0, armed = true, rolling = 0;
const go = (by) => { const to = STOPS[STOPS.indexOf(open?.id ?? 'map') + by]; if (!to || opening) return; rolling = by; if (open) location.replace('#' + to); else location.hash = to; }; // Back always leads to the map
const reads = (by) => { const c = open && $(`#${open.id}`); return !!c && (by > 0 ? c.scrollTop + c.clientHeight < c.scrollHeight - 2 : c.scrollTop > 2); };
const carry = (px) => { const f = flight; if (!f?.by) return; f.push = clamp(f.push + px * f.by, -900, 900); if (px * f.by < 0) f.halt = T + 0.25; };
addEventListener('wheel', (e) => {
  const t = e.timeStamp, by = Math.sign(e.deltaY), px = e.deltaY * (e.deltaMode ? 30 : 1); if (e.ctrlKey || !by) return; if (opening) { armed = false; moved = rolled = t; return; } if (flight?.by) { rolled = t; moved = t; carry(px); return; }
  if (t - moved > 500 && (t - rolled > 140 || (t - moved > 1500 && Math.abs(e.deltaY) > 20))) { armed = true; pull = 0; } rolled = t; if (e.target.closest?.('.sheet') && reads(by)) { armed = false; return; }
  if (!armed) return; pull += px; if (Math.abs(pull) > 40) { armed = false; moved = t; go(by); }
}, { passive: true });
addEventListener('keydown', (e) => { if (e.target === slider) return; const by = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key]; if (by && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && (/Left|Right/.test(e.key) || !reads(by))) { e.preventDefault(); go(by); } });
const mouse = { x: 0, y: 0 }, ray = new THREE.Raycaster(); let over = null, drag = null, dragged = false;
const under = (e) => { mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = 1 - (e.clientY / innerHeight) * 2; ray.setFromCamera(mouse, camera); return ray.intersectObjects(spots.map((s) => s.hit))[0]?.object.userData.id; };
const canvas = renderer.domElement;
canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, last: e.clientY, from: turn, touch: e.pointerType === 'touch' }; dragged = !!opening; });
addEventListener('pointerup', () => { drag = null; }); addEventListener('pointercancel', () => { drag = null; });
canvas.addEventListener('pointermove', (e) => {
  if (drag?.touch) { const dy = e.clientY - drag.y; if (!drag.went && Math.abs(dy) > 24 && Math.abs(dy) > 1.4 * Math.abs(e.clientX - drag.x)) { drag.went = dragged = true; go(dy < 0 ? 1 : -1); } if (drag.went) carry((drag.last - e.clientY) * 2.4); drag.last = e.clientY; } // a finger carries her too
  if (drag && Math.abs(e.clientX - drag.x) > 6) dragged = true; if (drag && dragged && !drag.went) turn = clamp(drag.from - ((e.clientX - drag.x) / innerWidth) * 2.2, -0.75, 0.75); // drag to look around
  const id = under(e); over = e.pointerType === 'touch' || open || dragged && drag ? null : id ?? null; canvas.style.cursor = over ? 'pointer' : drag ? 'grabbing' : 'grab';
});
canvas.addEventListener('pointerleave', () => { over = null; });
canvas.addEventListener('click', (e) => { if (dragged) return; const id = under(e); if (ray.intersectObject(her).length && !flight) { if (!CALM) hop = 1e-3; return; } if (open) { if (id === open.id) play(); if (id !== open.id) location.hash = id ?? 'map'; } else if (id) location.hash = id; else { const p = ray.ray.intersectPlane(new THREE.Plane(V3(0, 1, 0), 0), V3()); if (p) ripple(p.x, p.z); } });
for (const s of spots) { s.tag.addEventListener('pointerenter', () => { over = s.id; }); s.tag.addEventListener('pointerleave', () => { over = null; }); }

/* ── every frame ── */
const P = V3(), gaze = [0, 0]; let last = 0, T = 0, beat = 0, stroke = 0, drawn, hop = 0, opening = null, begun = CALM; // stroke: where her wings are in their beat; hop: how far into a jump she is
const pulse = (t, at, long) => { const k = (t - at) / long; return k > 0 && k < 1 ? sin(PI * k) : 0; };
const tick = (ms) => {
  const gap = ms - last, dt = min(0.25, gap / 1000 || 0.016); last = ms; T += dt; if (!CALM) clock.value = T;
  if (!begun) { if (tried < 99) tryOut(); else { ready ||= performance.now(); loaded(100); if (performance.now() > max(3300, ready + 1200)) begin(); } } else if (!document.hidden) keepPace(gap);
  const every = LADDER[step][1]; if (!CALM && every && frames++ % every === 0) renderer.shadowMap.needsUpdate = true;
  turned = mix(turned, turn, CALM ? 1 : damp(7, dt));
  if (opening && begun) { // she has landed: colour runs out from her island over the whole sea, and the name comes up
    if (!flight) opening.s += dt; const s = opening.s; wash.value[5].set(home.g.position.x, home.g.position.z, s ? 4 + 190 * (s / 1.7) ** 2.4 : 0); scene.fog.color.lerpColors(PAPER, MISTY, clamp(s / 1.2));
    if (s) root.classList.remove('paper'); if (s > 0.55) root.classList.add('risen'); if (s > 1.7) dry.value = 0; if (s > 2.1) { opening = null; root.classList.remove('opening', 'risen'); }
  }
  for (const s of spots) {
    if (!flight || flight.t > 0.42 || !open) s.dip = !!open && s !== open && (!wide || s.g.position.z > open.g.position.z + 3); s.show = mix(s.show, s.dip ? 0 : 1, CALM ? 1 : damp(4, dt)); // islands in front of the open one dip out of the way once she is past them, on a phone all of them do
    if (s.wet >= 0) s.wet += dt; else if (opening ? (s === home ? opening.s > 0 : flight?.stops && hypot(bird.position.x - s.g.position.x, bird.position.z - s.g.position.z) < s.r + 2.6) : begun) s.wet = 0; // she passes, and it bursts into colour
    if (opening && s !== home && s.wet >= 0) wash.value[s.n].set(s.g.position.x, s.g.position.z, s.r * 2.7 * (1 - (1 - clamp(s.wet / 1.3)) ** 3)); const jump = opening || s.wet < 2 ? Math.exp(-4 * max(0, s.wet)) * sin(13 * max(0, s.wet)) * 0.17 : 0; s.land.scale.set(1 - jump * 0.4, 1 + jump, 1 - jump * 0.4);
    s.lift = mix(s.lift, over === s.id || s.tag.matches(':focus-visible') ? 1 : 0, damp(9, dt)); s.land.position.y = (s.show - 1) * 8 + s.lift * 0.16; s.land.visible = s.show > 0.02; coast[s.n].z = s.r * s.show;
    P.set(...((wide ? s.label : s.tall[2]) || [0, 0, s.r * 1.12 + (wide ? 0.55 : 0.4)])).add(s.g.position).project(camera); s.tag.style.transform = `translate(${((P.x + 1) / 2) * innerWidth}px,${((1 - P.y) / 2) * innerHeight}px) translate(-50%, ${wide ? 0 : -50}%)`; s.tag.style.opacity = s.wet < 0.25 ? 0 : ''; // a name comes up with its island
  }
  stories.bangkok.chart.visible = wide || open === spot.bangkok; if (!CALM) train.position.x = 2.2 * sin(T * 0.32);
  if (running) { const v = at + (dt * (show.to - show.from)) / show.time; running = v < show.to; if (!running) said.ariaLive = 'polite'; put(running ? v : show.to); } else if (goal !== null && at !== goal) put(Math.abs(goal - at) < show.step / 50 ? goal : mix(at, goal, damp(12, dt)));
  aim = mix(aim, show?.look?.(at) ?? 0, CALM ? 1 : damp(5, dt)); beam.rotation.y = turnTo(2.5 + (CALM ? 0 : T * 0.45), -1.36, aim); beam.rotation.z = mix(0.03, -0.62, aim); // the lighthouse turns, until its story needs it
  beam.visible = !dry.value; const far = T * 0.05 + 1.2, back = (wide ? -8.2 : -13.4) - 10; boat.position.set(cos(far) * 24, 0.02 + (CALM ? 0 : 0.04 * sin(T * 1.7)), back + sin(far) * 3.4); boat.rotation.y = -Math.atan2(cos(far) * 3.4, -sin(far) * 24);
  for (const g of gulls) { const { r, h, v, a } = g.userData, q = a + (CALM ? 0 : T * v); g.position.set(cos(q) * r * 1.5, h + sin(q * 3), -5 + sin(q) * r); g.scale.setScalar(0.6 * (open ? 1 : clamp((innerHeight * (0.5 - V3().copy(g.position).project(camera).y / 2) - greeting) / 40 - 0.3))); g.rotation.y = -q; // they fade out before they cross the greeting
    g.children.slice(0, 2).forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (0.15 + 0.4 * sin((CALM ? 0 : T * 5) + a)); }); }
  const t5 = CALM ? 0 : T % 5; // the drawing's own five-second loop: a slow kick, two wing beats, three blinks
  if (flight) {
    const f = flight, d = f.push * damp(9, dt); f.push -= d; if (begun) f.t = clamp(f.t + d / 1500 + (T < f.halt ? 0 : dt / f.time), f.stops ? -0.1 : 0, 1);
    const { way, air: up, work, flare, squash } = trip(clamp(f.t), f.aloft), on = (w) => f.stops ? f.path.getPointAt(w, P) : f.path.getPoint(w, P), size = mix(f.from.size, f.to.size, way); f.way = way; f.air = up;
    on(min(1, way + 0.02)); const ahead = [P.x, P.y, P.z]; on(way); const dx = ahead[0] - P.x, dy = ahead[1] - P.y, dz = ahead[2] - P.z, flat = hypot(dx, dz), dir = flat > 1e-3 ? Math.atan2(dx, dz) : f.dir ?? f.to.yaw, bank = f.dir === undefined ? 0 : Math.atan2(sin(dir - f.dir), cos(dir - f.dir)) / max(dt, 0.008); f.dir = dir; f.bank = mix(f.bank ?? 0, clamp(-bank * 0.42, -0.6, 0.6), damp(5, dt));
    stroke += dt * mix(5.5, 13.5, work); const lift = mix(0.2, 0.85, work); bird.position.copy(P); bird.position.y -= 0.16 * size * work * up * sin(stroke); // her body sinks as the wings go up
    bird.scale.set(size, size * squash, size); const turned_ = part(f.t, 0.84, 1); bird.rotation.y = turnTo(f.stops ? dir : turnTo(f.from.yaw, dir, part(f.t, 0.05, 0.2)), f.to.yaw, turned_); bird.rotation.z = up * f.bank; bird.rotation.x = up * (-Math.atan2(dy, max(flat, 0.05)) * 0.45 * (1 - flare)) - flare * 0.5;
    set({ fly: up, flap: 0.12 + sin(stroke) * lift, tip: -cos(stroke) * lift * 0.6 - 0.05, look: f.t < 0.5 ? mix(f.from.look, 1, part(f.t, 0, 0.16)) : mix(1, f.to.look, part(f.t, 0.9, 1)) });
    if (up > 0.5 && (f.stops || f.t < 0.34) && T - beat > 0.045) { beat = T; drip(bird.position, f.stops); }
    if (f.t === 1) { if (stand !== home) ripple(bird.position.x, bird.position.z); flight = null; arrive(); } else if (!f.stops && f.by && f.t < 0.004 && T < f.halt) go(-f.by); // scrolled all the way back
  } else if (stand) {
    gaze[0] = mix(gaze[0], (stand === home ? -1 : 1) * clamp(mouse.x * 0.5 + 0.5) * 2 + (stand === home ? 1 : -1), damp(6, dt)); gaze[1] = mix(gaze[1], mouse.y, damp(6, dt)); // her eyes follow the pointer
    set({ look: stand === home ? 0 : 1, kick: CALM ? 0 : (stand === home ? TAP : 1) * (0.5 - 0.5 * cos(PI * T)), flutter: pulse(t5, 0.85, 0.27) + pulse(t5, 1.4, 0.27) + pulse(t5, 3.12, 0.22) + pulse(t5, 3.55, 0.25), fan: sin(CALM ? 0 : (T * 2 * PI) / 1.9), blink: pulse(t5, 0.02, 0.18) + pulse(t5, 0.57, 0.18) + pulse(t5, 2, 0.18), gaze: CALM ? [0, 0] : gaze });
    if (hop) { hop = min(1, hop + dt / 0.9); const p = perch(stand), up = sin(PI * hop); bird.position.y = p.at.y + up * p.size * 1.3; bird.rotation.y = p.yaw + 2 * PI * ease(hop); set({ look: 1, flutter: Math.abs(sin(hop * 16)) * 2.4, fan: 1, kick: 1 }); if (hop === 1) { hop = 0; land(); if (stand !== home) ripple(bird.position.x, bird.position.z); } } // press her and she jumps
    if (!CALM && stand !== home && T - beat > 2.6) { beat = T; ripple(bird.position.x, bird.position.z); }
  }
  for (const d of drops) if (d.t < 1) { d.t = min(1, d.t + dt / 2.6); d.m.scale.setScalar(0.4 + 3 * (1 - (1 - d.t) ** 2)); d.m.material.opacity = (1 - d.t) ** 1.5; }
  for (const d of drips) if (d.life > 0) { d.life -= dt; d.v.y -= 9 * dt; d.m.position.addScaledVector(d.v, dt); d.m.visible = d.life > 0 && d.m.position.y > 0; }
  aimCamera(CALM ? 0 : dt); survey(); requestAnimationFrame(tick);
  const pose = CALM && [...camera.matrixWorld.elements, ...camera.projectionMatrix.elements, ...bird.position, ...spots.map((s) => s.lift.toFixed(3)), ...drops.map((d) => d.t), innerWidth, innerHeight].join(); if (pose && pose === drawn) return; drawn = pose; // with motion off, draw only what changed
  if (begun || tried > 98) renderer.render(scene, camera); root.dataset.shapes ??= renderer.info.render.triangles;
};

canvas.setAttribute('aria-hidden', 'true'); $('#hello').before(air, sky); $('#hello').after(canvas);
root.classList.add('gl'); resize(); addEventListener('resize', resize); document.fonts.ready.then(resize);
document.fonts.ready.then(() => { for (const b of boards) b.write(undefined, undefined, true); });
const linked = !!spot[location.hash.slice(1)], [PAPER, MISTY] = ['#fbfaf4', MIST].map((c) => new THREE.Color(c));
/* the opening, one shot without a cut: the ink drawing on the loading screen becomes the lagoon, still in ink. She flies one round over it and each island bursts into colour as she passes;
   the camera follows her, she lands at her desk, and the last colour runs out over the sea. Any key, press or scroll goes straight to the end */
const reveal = () => { opening = null; dry.value = 0; scene.fog.color.copy(MISTY); root.classList.remove('paper', 'opening', 'risen'); for (const s of spots) s.wet = max(s.wet, 2); };
const tourOf = () => {
  const to = perch(home), h = home.g.position, first = tour[0].s.g.position, points = [V3(first.x + (wide ? -9 : 7), 11, first.z + 13), ...tour.map(({ s }) => V3(s.g.position.x, s.high * 0.62, s.g.position.z + s.r + 1.4)), wide ? V3(h.x + 9.5, 5.5, h.z + 4) : V3(h.x - 5, 4.6, h.z + 6), to.at], path = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const nearest = ({ s }) => { let best = [1e9, 0]; for (let w = 0; w <= 1; w += 0.005) { path.getPointAt(w, P); const d = hypot(P.x - s.g.position.x, P.z - s.g.position.z); if (d < best[0]) best = [d, w]; } return best[1]; }, map = views.map;
  return { from: { at: points[0], yaw: 0, look: 1, size: big }, to, by: 0, aloft: true, air: 1, way: 0, t: -0.09, push: 0, halt: 0, time: 8.4, path, stops: [[0, map], [0.02, map], ...tour.map((q) => [nearest(q) - 0.035, q.view]), [0.955, map], [1, map]], cam: { ...now }, side: 0 };
};
const begin = () => { if (begun) return; begun = true; judged = 0; pace = 16; root.classList.add('begun'); if (opening) root.classList.add('opening'); loader.classList.add('off'); setTimeout(() => loader.remove(), 900); };
const hurry = () => { if (begun && !opening) return; begin(); loader.remove(); if (opening) { reveal(); flight = null; land(); arrive(); } };
if (CALM) { root.classList.add('begun'); stand = home; land(); if (linked) choose(); else arrive(); aimCamera(0); }
else { for (const e of ['pointerdown', 'keydown', 'wheel']) addEventListener(e, hurry, { passive: true }); $('#skip').addEventListener('click', hurry); if (linked) { stand = home; land(); for (const s of spots) s.wet = 9; choose(); aimCamera(0); } else { opening = { s: 0 }; dry.value = 1; scene.fog.color.copy(PAPER); root.classList.add('paper'); stand = home; flight = tourOf(); bird.position.copy(flight.from.at); aimCamera(0); } }
requestAnimationFrame(tick);
