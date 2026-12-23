/* The flamingo's lagoon: one island per project, her desk in the middle, and she flies to the island you pick.
   assets/flamingo.glb and assets/islands.glb are 3D Builds (made with design/lagoon/export.mjs in the Portfolio-New repo); islands.js puts the land and the small things around them. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { dress, makeFlamingo } from './flamingo.js';
import { bend, clock, ink, lit } from './kit.js';
import { LAND, CLIFFS, buildIsland, buildCliffs, buildBoat, buildTrain } from './islands.js';
import { makeStories } from './stories.js';

const { sin, cos, PI, min, max, hypot } = Math;
const $ = (q) => document.querySelector(q), root = document.documentElement;
const mix = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t), clamp = (t, a = 0, b = 1) => min(b, max(a, t));
const damp = (k, dt) => 1 - Math.exp(-k * dt), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const [SKY, HAZE, MIST] = ['--sky', '--haze', '--mist'].map((v) => getComputedStyle(root).getPropertyValue(v).trim());

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); // throws without WebGL: the plain page stays
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 1, 900); scene.fog = new THREE.Fog(MIST, 60, 140);
/* ── loading: how far it is, for the screen in index.html ── */
const loader = $('#load'), loaded = (n) => { loader.style.setProperty('--p', n); loader.ariaValueNow = n; }; let share = 25; loaded(share); // this script is the first quarter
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
const PLACES = { // wide, tall, and how the 3D Build stands: x, z, scale
  stocksense: { wide: [-16.6, -0.4], tall: [-4.1, -0.4], build: [0, -0.35, 1.2] }, diabetes: { wide: [-10.6, -12.6], tall: [4.1, -0.4], build: [0, -0.35, 1.18] },
  bangkok: { wide: [10.8, -12.6], tall: [-4.1, 12.9], build: [0.2, 0.1, 1.02] }, eadd: { wide: [16.8, -1.4], tall: [4.1, 13.9], build: [0.35, -0.35, 1] }, about: { wide: [0, 7.4], tall: [0, -13.6] },
};
const HERO = 1.5, desk = new THREE.Group(), TAP = 1.3; // how far the kick swings for the toes to reach the keys
const spots = Object.entries(PLACES).map(([id, at], n) => {
  const g = new THREE.Group(), land = buildIsland(id), { r, top } = LAND[id]; g.add(land); scene.add(g);
  if (id === 'about') { unpack(desk, 'desk'); land.add(desk); } else { const b = new THREE.Group(), [x, z, k] = at.build; unpack(b, id); b.scale.setScalar(k); b.position.set(x, top - 0.3 * k, z); land.add(b); }
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 3.6, 16), plain('#fff', { visible: false })); hit.position.y = 1.7; hit.userData.id = id; g.add(hit);
  return { id, ...LAND[id], ...at, g, land, hit, tag: $(`#map a[href="#${id}"]`), lift: 0, show: 1, born: CALM ? 1 : 0, n };
});
const spot = Object.fromEntries(spots.map((s) => [s.id, s])), home = spot.about, stories = makeStories(spot, parts);
const train = buildTrain(); train.position.set(0, 2.78, -1.42); spot.bangkok.land.add(train);
const beam = add(spot.eadd.land, new THREE.ConeGeometry(1.7, 8, 28, 1, true).translate(0, -4, 0).rotateZ(PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { bend }, vertexShader: 'varying float far;\n#include <common>\nvoid main() { far = position.x / 8.; vec3 transformed = position;\n#include <project_vertex>\n}', fragmentShader: 'varying float far; void main() { gl_FragColor = vec4(1., .95, .66, .5 * (1. - far)); }' }), 0.35, 1.45 + 4.1, -0.35); // it fades out over the water
const cliffs = buildCliffs(); scene.add(cliffs);

/* ── the water: it knows every coast, so foam, shallows and depth follow the land ── */
const COAST = spots.length + CLIFFS.length, coast = { value: [...spots.map((s) => new THREE.Vector4(0, 0, s.r, 0)), ...CLIFFS.map(([x, z, r]) => new THREE.Vector4(x, z, r * 0.86, 0))] };
const turns = (f) => ({ value: [...spots, ...CLIFFS.map(() => ({ seed: 0.4 }))].map(({ seed }) => new THREE.Vector3(f(seed), f(2.1 * seed), f(3.7 * seed))) }), seedSin = turns(sin), seedCos = turns(cos); // the outline is the same as rim() in kit.js, worked out here once instead of for every pixel
const sea = lit({ color: '#ffffff', transparent: true });
sea.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, { clock, coast, bend, seedSin, seedCos }); s.vertexShader = 'varying vec2 W;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nW = (modelMatrix * vec4(position, 1.)).xz;');
  const lagoon = `varying vec2 W; uniform float clock; uniform vec4 coast[${COAST}]; uniform vec3 seedSin[${COAST}], seedCos[${COAST}];
    float edge(float v, float at) { float w = fwidth(v) * .8 + 1e-4; return smoothstep(at - w, at + w, v); }
    vec2 roll(vec2 p) { vec3 q = fract(p.xyx * vec3(.1031, .103, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
    float shore(vec2 p) { float d = 8.; for (int i = 0; i < ${COAST}; i++) { vec2 q = p - coast[i].xy; float l = dot(q, q), n = coast[i].z + 12.; if (l > n * n || coast[i].z < .1) continue; l = sqrt(l) + 1e-4; q /= l; vec2 u = vec2(q.x * q.x - q.y * q.y, 2. * q.x * q.y), v = vec2(u.x * q.x - u.y * q.y, u.x * q.y + u.y * q.x), w = vec2(v.x * u.x - v.y * u.y, v.x * u.y + v.y * u.x); float e = l - coast[i].z * (1. + dot(vec3(.06, .045, .025), vec3(u.y, v.y, w.y) * seedCos[i] + vec3(u.x, v.x, w.x) * seedSin[i])), h = max(2.6 - abs(d - e), 0.) / 2.6; d = min(d, e) - h * h * .65; } return d; }
    float web(vec2 p) { vec2 c = floor(p), f = fract(p); float a = 8., b = 8.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(x, y), o = .5 + .38 * sin(clock * .7 + 6.28 * roll(c + g)); float d = length(g + o - f); if (d < a) { b = a; a = d; } else b = min(b, d); } return b - a; }
    vec3 water(out float solid) {
      float d = shore(W) + .1 * sin(W.x * 1.3 + clock * .8) + .1 * sin(W.y * 1.7 - clock * .6), far = 1. - smoothstep(40., 150., length(vViewPosition));
      vec3 c = mix(mix(mix(vec3(.64, .94, .87), vec3(.33, .82, .81), edge(d, 1.25)), vec3(.1, .64, .73), edge(d, 2.9)), vec3(.03, .5, .64), edge(d, 5.2)); // four clean depths
      if (d < 3.4 && far > .02) c = mix(c, vec3(.86, .99, .95), (1. - smoothstep(.045, .085, web(W * 1.15))) * .34 * (1. - smoothstep(.6, 3.4, d)) * far); // sunlight on the shallow floor
      float foam = edge(d, .02) * (1. - edge(d, .24 + .07 * sin(clock * .9 + W.x))), ring = d + .5 - fract(clock * .11) * 1.1; foam = max(foam, edge(ring, 1.05) * (1. - edge(ring, 1.12)) * .8);
      vec2 g = W * vec2(.3, .55), id = floor(g), q = fract(g) - .5, r = roll(id); q -= (r - .5) * vec2(.4, .5); float life = max(0., sin(clock * .6 + r.x * 40.)), y = q.y + .07 * cos(q.x * 19.); // short wave marks out on the deep
      foam = max(foam, step(r.y, .55) * step(3.3, d) * (1. - edge(abs(y), .028)) * (1. - edge(abs(q.x), .17 * life)) * .75 * far);
      solid = mix(.42, 1., smoothstep(1.7, 3.9, d)); solid = max(solid, foam); return mix(c, vec3(1.), foam);
    }\n`;
  s.fragmentShader = s.fragmentShader.replace('void main() {', lagoon + 'void main() {').replace('#include <color_fragment>', 'float solid; vec3 tint = water(solid); diffuseColor = vec4(pow(tint, vec3(2.2)), solid);');
};
const flat = new THREE.PlaneGeometry(560, 560, 120, 120).rotateX(-PI / 2), water = add(scene, flat, sea); water.receiveShadow = true;
add(scene, flat, plain('#b9ecd9'), 0, -0.52); // the sandy floor under it

/* ── sky: painted once per screen size; the clouds are half discs on a flat line, like the flamingo herself ── */
const CLOUDS = [[0.6, 0.115, 0.034, [-1.5, 0.5, -0.65, 0.9, 0.45, 1.15, 1.5, 0.6]], [0.83, 0.2, 0.024, [-1.1, 0.6, 0, 1, 1.05, 0.7]], [0.47, 0.06, 0.017, [-0.9, 0.6, 0.1, 0.95, 1, 0.5]]]; // middle, base line, size, then pairs: where a disc sits and how big it is
const sky = document.createElement('canvas'); sky.id = 'sky'; sky.setAttribute('aria-hidden', 'true'); // a picture behind the page's own text, so she can stand in front of her name
const paintSky = () => {
  const w = innerWidth * 1.2, h = innerHeight / 2, k = min(devicePixelRatio, 2), x = sky.getContext('2d'); sky.width = w * k; sky.height = h * k; sky.style.height = h + 'px'; x.scale(k, k);
  const g = x.createLinearGradient(0, 0, 0, h * 0.74); g.addColorStop(0, SKY); g.addColorStop(0.72, '#e9f8fc'); g.addColorStop(1, HAZE); x.fillStyle = g; x.fillRect(0, 0, w, h);
  if (wide || open) for (const [cx, cy, size, discs] of CLOUDS) { // on a tall map the greeting has the whole sky
    const r = size * max(w, h * 2) / 1.2, y = cy * h * 2; for (const [tint, low] of [['#ffffff', 0], ['#e6f1f7', 0.62]]) { x.save(); x.beginPath(); x.rect(0, y - r * (1.2 - low * 1.5), w, h); x.clip(); x.fillStyle = tint; x.beginPath(); for (let i = 0; i < discs.length; i += 2) { const q = cx * w + discs[i] * r, z = discs[i + 1] * r; x.moveTo(q + z, y); x.arc(q, y, z, 0, PI, true); } x.fill(); x.restore(); } }
};
const gulls = Array.from({ length: 7 }, (_, i) => { const g = new THREE.Group(), wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.17, 0, 0, 0.17, 0.55, 0.16, 0.05, 0, 0, -0.17, 0.55, 0.16, 0.05, 0.5, 0.16, -0.2, 0.5, 0.16, -0.2, 0.55, 0.16, 0.05, 1.2, 0, 0.2], 3)); for (const s of [1, -1]) add(g, wing, plain('#ffffff', { side: THREE.DoubleSide })).scale.x = s; add(g, new THREE.SphereGeometry(1, 10, 8), plain('#f3f7f8')).scale.set(0.1, 0.1, 0.36); g.scale.setScalar(0.6); g.userData = { r: 6 + i * 2.6, h: 8 + (i % 3) * 1.6, v: 0.16 - i * 0.012, a: i * 1.9 }; scene.add(g); return g; });
const boat = buildBoat(); scene.add(boat);

/* ── the flamingo ── */
const { bird, set, tall } = makeFlamingo(flamingo); scene.add(bird); const her = add(bird, new THREE.CylinderGeometry(1.1, 1.1, tall, 8), plain('#fff', { visible: false }), 0, tall / 2);
const perch = (s) => s === home ? { at: V3(0, s.top, 0).add(s.g.position), yaw: PI / 2 - 0.3, size: big, look: 0 } : { at: V3(-s.r - 1, 0, 1.6).add(s.g.position), yaw: PI / 2 - 0.35, size: 0.8, look: 1 };
let big = 1, open = null, flight = null, stand = null;
const flyTo = (s) => { const to = perch(s), from = { at: bird.position.clone(), yaw: bird.rotation.y, size: bird.scale.x, look: stand === home ? 0 : 1 }, far = hypot(to.at.x - from.at.x, to.at.z - from.at.z); stand = s; if (CALM || far < 0.01) { flight = null; land(); arrive(); return; } flight = { from, to, t: 0, time: 1.1 + far * 0.05, high: 1.2 + far * 0.08, dir: Math.atan2(to.at.x - from.at.x, to.at.z - from.at.z) }; };
const land = () => { const p = perch(stand); bird.position.copy(p.at); bird.rotation.y = p.yaw; bird.scale.setScalar(p.size); };
const arrive = () => { root.dataset.bird = stand.id; if (open === stand && !CALM) play(); renderer.shadowMap.needsUpdate = true; };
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
let views = {}; // worked out once per screen size
const look = () => {
  const w = innerWidth, h = innerHeight, hello = $('#hello').getBoundingClientRect().bottom, middle = spots.reduce((v, s) => v.add(s.g.position), V3()).divideScalar(spots.length); views = { map: frame(middle, wide ? 0.3 : 0.69, 0, [wide ? 26 : 12, w - (wide ? 26 : 12), h - (h < 480 ? 48 : wide ? 134 : 128)], [[spots.flatMap((s) => ringOf(s, s === home ? 1 : s.high)).concat(V3(0, 0, -home.r * 2.4).add(home.g.position)), hello + 14], [herHead(home), hello + 14]], wide) }; views.map = level(views.map, hello - 1); greeting = hello;
  views.start = level({ ...frame(V3(0, 1.5, 0).add(home.g.position), 0.13, -0.6, [w * 0.12, w * 0.88, h * 0.86], [[ringOf(home, home.high), h * 0.3]]), yaw: -0.6 }, h * 0.2); // the opening starts here, close to her island
  for (const s of spots) { const sheet = $(`#${s.id}`).getBoundingClientRect(), bar = s === home ? 34 : dial.offsetHeight + (h < 480 ? 16 : 40), box = wide ? [30, w - sheet.width - 54, h - bar] : [10, w - 10, h - sheet.height - bar + 14]; views[s.id] = level(frame(V3(-0.5, 2.1, 0).add(s.g.position), wide ? 0.2 : 0.23, wide ? 0.16 : 0.1, box, [[[...ringOf(s, s.high, 1.32, (s.also ?? []).concat(s.stage ?? [])), ...herHead(s)], wide && h > 480 ? 30 : 62]]), h * (wide ? 0.27 : 0.17)); }
};
const now = { at: V3(), d: 60, tilt: 0.5, x: 0, y: 0, b: 0, far: 2, yaw: 0 };
const aimCamera = (k) => {
  if (intro) { const q = 1 - (1 - intro.t) ** 3, a = views.start, v = views.map; now.at.lerpVectors(a.at, v.at, q); for (const p of ['d', 'tilt', 'x', 'y', 'b', 'far']) now[p] = mix(a[p], v[p], q); now.yaw = mix(a.yaw, 0, q); k = 0; }
  const v = views[open?.id ?? 'map'], sway = CALM ? 0 : mouse.x * 0.045; now.at.lerp(v.at, k); const back = /* off, while she is in the air */ flight ? 1 + 0.3 * sin(PI * flight.t) : 1; for (const p of ['d', 'tilt', 'x', 'y', 'b', 'far']) now[p] = mix(now[p], v[p] * (p === 'd' ? back : 1), k); now.yaw = mix(now.yaw, (open ? (wide ? 0.16 : 0.1) : 0) + turned + sway, k);
  camera.position.set(sin(now.yaw) * cos(now.tilt), sin(now.tilt), cos(now.yaw) * cos(now.tilt)).multiplyScalar(now.d).add(now.at); camera.lookAt(now.at); camera.near = now.d * 0.12; bend.value.set(now.d * PAST, now.b / now.d); scene.fog.near = now.d * 1.15; scene.fog.far = now.d * now.far; ink.linewidth = clamp(84 / now.d, 0.9, 2.2); camera.setViewOffset(innerWidth, innerHeight, now.x, now.y, innerWidth, innerHeight); camera.updateMatrixWorld();
};
/* a slow graphics chip gets a softer picture in small steps, then fewer shadow updates: [sharpness, frames per shadow (0: only when something lands)] */
const LADDER = [[1, 2], [0.82, 2], [0.68, 3], [0.5, 0]]; let step = 0, frames = 0;
const sharpen = () => { const best = min(devicePixelRatio, 2, Math.sqrt(5.2e6 / (innerWidth * innerHeight))); renderer.setPixelRatio(max(min(1, best), best * LADDER[step][0])); };
const resize = () => {
  wide = innerWidth / innerHeight > 1; root.classList.toggle('wide', wide); sharpen(); renderer.setSize(innerWidth, innerHeight, false); ink.resolution.set(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight;
  const base = 1, k = wide ? HERO : 1.15, { r, top, high } = LAND.about; big = base * k; Object.assign(home, { r: r * k, top: top * k, high: high * k }); home.g.scale.setScalar(k); // on a wide screen her island is the big one in front
  const apart = wide ? clamp(innerWidth / innerHeight / 1.6, 1, 1.45) : clamp(innerWidth / innerHeight / 0.36, 1, 1.6); // spread the islands sideways as far as the screen is wide
  for (const s of spots) { const [x, z] = wide ? s.wide : s.tall; s.g.position.set(x * apart, 0, z); coast.value[s.n].x = x * apart; coast.value[s.n].y = z; } desk.scale.setScalar(0.33); desk.position.set(1.52, top, 0.12); // the left keys lie where her toes come down
  drawn = null; if (flight) flight.to = perch(stand); else if (stand) land(); look(); aimCamera(1); light(); paintSky(); farAway();
};
const farAway = () => { cliffs.visible = open ? innerHeight > 480 : wide; CLIFFS.forEach(([, , r], i) => { coast.value[spots.length + i].z = cliffs.visible ? r * 0.86 : 0; }); }; // on a tall map the greeting has the whole horizon, and up close on a low screen the cliffs would be cut off
const light = () => open ? shine(open.g.position, 11) : shine(V3(), wide ? 26 : 23);

/* ── choosing an island: the address keeps it, so Back works and links can be shared ── */
const choose = () => {
  const s = spot[location.hash.slice(1)] ?? null; if (s === open) return;
  const was = open; $('.open')?.classList.remove('open'); open = s; turn = 0; tune(s?.id); root.classList.toggle('away', !!s); light(); if (!s !== !was) { farAway(); if (!wide) paintSky(); }
  for (const t of spots) t.tag.inert = !!s; for (const q of ['#hello', '.go']) $(q).inert = !!s; $('#back').inert = !s;
  if (s) { const sheet = $(`#${s.id}`); sheet.classList.add('open'); sheet.scrollTop = 0; sheet.querySelector('h2').focus({ preventScroll: true }); } else was?.tag.focus({ preventScroll: true });
  flyTo(s ?? home); if (CALM) { turned = 0; aimCamera(1); }
};
addEventListener('hashchange', choose);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) location.hash = 'map'; });
/* scroll, swipe or arrow keys: the next island. One long scroll is one step, and a card with more to read scrolls first */
const STOPS = ['map', 'stocksense', 'diabetes', 'bangkok', 'eadd', 'about']; let moved = -1e4, rolled = -1e4, pull = 0, armed = true;
const go = (by) => { const to = STOPS[STOPS.indexOf(open?.id ?? 'map') + by]; if (!to) return; if (open) location.replace('#' + to); else location.hash = to; }; // Back always leads to the map
const reads = (by) => { const c = open && $(`#${open.id}`); return !!c && (by > 0 ? c.scrollTop + c.clientHeight < c.scrollHeight - 2 : c.scrollTop > 2); };
addEventListener('wheel', (e) => {
  const t = e.timeStamp, by = Math.sign(e.deltaY); if (e.ctrlKey || !by) return;
  if (t - moved > 500 && (t - rolled > 140 || (t - moved > 1500 && Math.abs(e.deltaY) > 20))) { armed = true; pull = 0; } rolled = t; if (e.target.closest?.('.sheet') && reads(by)) { armed = false; return; }
  if (!armed) return; pull += e.deltaY * (e.deltaMode ? 30 : 1); if (Math.abs(pull) > 40) { armed = false; moved = t; go(by); }
}, { passive: true });
addEventListener('keydown', (e) => { if (e.target === slider) return; const by = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key]; if (by && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && (/Left|Right/.test(e.key) || !reads(by))) { e.preventDefault(); go(by); } });
const mouse = { x: 0, y: 0 }, ray = new THREE.Raycaster(); let over = null, drag = null, dragged = false;
const under = (e) => { mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = 1 - (e.clientY / innerHeight) * 2; ray.setFromCamera(mouse, camera); return ray.intersectObjects(spots.map((s) => s.hit))[0]?.object.userData.id; };
const canvas = renderer.domElement;
canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, from: turn, touch: e.pointerType === 'touch' }; dragged = false; });
addEventListener('pointerup', (e) => { const dy = e.clientY - drag?.y; if (drag?.touch && Math.abs(dy) > 50 && Math.abs(dy) > 1.4 * Math.abs(e.clientX - drag.x)) { dragged = true; go(dy < 0 ? 1 : -1); } drag = null; }); addEventListener('pointercancel', () => { drag = null; });
canvas.addEventListener('pointermove', (e) => {
  if (drag && Math.abs(e.clientX - drag.x) > 6) dragged = true; if (drag && dragged) turn = clamp(drag.from - ((e.clientX - drag.x) / innerWidth) * 2.2, -0.75, 0.75); // drag to look around
  const id = under(e); over = e.pointerType === 'touch' || open || dragged && drag ? null : id ?? null; canvas.style.cursor = over ? 'pointer' : drag ? 'grabbing' : 'grab';
});
canvas.addEventListener('pointerleave', () => { over = null; });
canvas.addEventListener('click', (e) => { if (dragged) return; const id = under(e); if (ray.intersectObject(her).length && !flight) { if (!CALM) hop = 1e-3; return; } if (open) { if (id === open.id) play(); if (id !== open.id) location.hash = id ?? 'map'; } else if (id) location.hash = id; else { const p = ray.ray.intersectPlane(new THREE.Plane(V3(0, 1, 0), 0), V3()); if (p) ripple(p.x, p.z); } });
for (const s of spots) { s.tag.addEventListener('pointerenter', () => { over = s.id; }); s.tag.addEventListener('pointerleave', () => { over = null; }); }

/* ── every frame ── */
const P = V3(), gaze = [0, 0]; let last = 0, T = 0, slow = 0, beat = 0, drawn, hop = 0, intro = null, begun = CALM; // hop: how far into a jump she is
const pulse = (t, at, long) => { const k = (t - at) / long; return k > 0 && k < 1 ? sin(PI * k) : 0; };
const tick = (ms) => {
  const dt = min(0.1, (ms - last) / 1000 || 0.016); slow = ms - last > 26 ? slow + min(20, (ms - last) / 26) : max(0, slow - 1); last = ms; T += dt; if (!CALM) clock.value = T;
  if (!begun) slow = 0; else if (slow > 50 && LADDER[step + 1]) { slow = 0; step++; sharpen(); }
  const every = LADDER[step][1]; if (!CALM && every && frames++ % every === 0) renderer.shadowMap.needsUpdate = true;
  turned = mix(turned, turn, CALM ? 1 : damp(7, dt));
  if (intro) { intro.s += dt; intro.t = min(1, intro.s / 2.8); if (intro.s > 1.9) root.classList.add('risen'); if (intro.s > 3.1) { intro = null; root.classList.remove('opening', 'risen'); } }
  for (const s of spots) {
    if (begun) s.born = min(1, s.born + (!intro || intro.s > (s === home ? 0 : 0.5 + s.n * 0.22) ? dt / 1.1 : 0)); s.show = mix(s.show, open && s !== open && (!wide || s.g.position.z > open.g.position.z + 3) ? 0 : 1, CALM ? 1 : damp(5, dt)); const b = (1 - (1 - s.born) ** 4) * s.show; // islands in front of the open one dip out of the way, on a phone all of them do
    s.lift = mix(s.lift, over === s.id || s.tag.matches(':focus-visible') ? 1 : 0, damp(9, dt)); s.land.position.y = (b - 1) * 8 + s.lift * 0.16; s.land.visible = b > 0.02; coast.value[s.n].z = s.r * b;
    P.set(...(wide && s.label || [0, 0, s.r * 1.12 + (wide ? 0.55 : 0.4)])).add(s.g.position).project(camera); s.tag.style.transform = `translate(${((P.x + 1) / 2) * innerWidth}px,${((1 - P.y) / 2) * innerHeight}px) translateX(-50%)`; s.tag.style.opacity = s.born < 0.6 ? 0 : ''; // a name comes up with its island
  }
  if (!CALM) train.position.x = 2.2 * sin(T * 0.32);
  if (running) { const v = at + (dt * (show.to - show.from)) / show.time; running = v < show.to; if (!running) said.ariaLive = 'polite'; put(running ? v : show.to); } else if (goal !== null && at !== goal) put(Math.abs(goal - at) < show.step / 50 ? goal : mix(at, goal, damp(12, dt)));
  aim = mix(aim, show?.look?.(at) ?? 0, CALM ? 1 : damp(5, dt)); beam.rotation.y = turnTo(2.5 + (CALM ? 0 : T * 0.45), -1.36, aim); beam.rotation.z = mix(0.03, -0.62, aim); // the lighthouse turns, until its story needs it
  const far = T * 0.05 + 1.2, back = (wide ? -8.2 : -13.4) - 10; boat.position.set(cos(far) * 24, 0.02 + (CALM ? 0 : 0.04 * sin(T * 1.7)), back + sin(far) * 3.4); boat.rotation.y = -Math.atan2(cos(far) * 3.4, -sin(far) * 24);
  sky.style.transform = `translateX(${clamp(-turned * 0.11 + (CALM ? 0 : 0.01 * sin(T * 0.06)), -0.1, 0.1) * innerWidth}px)`; // clouds drift, and slide by when you look around
  for (const g of gulls) { const { r, h, v, a } = g.userData, q = a + (CALM ? 0 : T * v); g.position.set(cos(q) * r * 1.5, h + sin(q * 3), -5 + sin(q) * r); g.scale.setScalar(0.6 * (open ? 1 : clamp((innerHeight * (0.5 - V3().copy(g.position).project(camera).y / 2) - greeting) / 40 - 0.3))); g.rotation.y = -q; // they fade out before they cross the greeting
    g.children.slice(0, 2).forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (0.15 + 0.4 * sin((CALM ? 0 : T * 5) + a)); }); }
  const t5 = CALM ? 0 : T % 5; // the drawing's own five-second loop: a slow kick, two wing beats, three blinks
  if (flight) {
    const f = flight; f.t = min(1, f.t + (begun ? dt / f.time : 0)); const k = ease(f.t), up = sin(PI * clamp(f.t * 1.02)), air = ease(clamp(min(f.t / 0.16, (1 - f.t) / 0.2)));
    bird.position.lerpVectors(f.from.at, f.to.at, k); bird.position.y += up * f.high; bird.scale.setScalar(mix(f.from.size, f.to.size, k));
    bird.rotation.y = f.t < 0.8 ? turnTo(f.from.yaw, f.dir, ease(clamp(f.t / 0.2))) : turnTo(f.dir, f.to.yaw, ease((f.t - 0.8) / 0.2)); bird.rotation.z = air * 0.1 * sin(T * 1.8);
    set({ fly: air, flap: sin(T * 13) * 0.6, look: f.t < 0.5 ? mix(f.from.look, 1, ease(clamp(f.t / 0.16))) : mix(1, f.to.look, ease(clamp((f.t - 0.84) / 0.16))) });
    if (f.t === 1) { if (stand !== home) ripple(bird.position.x, bird.position.z); flight = null; bird.rotation.z = 0; arrive(); }
  } else if (stand) {
    gaze[0] = mix(gaze[0], (stand === home ? -1 : 1) * clamp(mouse.x * 0.5 + 0.5) * 2 + (stand === home ? 1 : -1), damp(6, dt)); gaze[1] = mix(gaze[1], mouse.y, damp(6, dt)); // her eyes follow the pointer
    set({ look: stand === home ? 0 : 1, kick: CALM ? 0 : (stand === home ? TAP : 1) * (0.5 - 0.5 * cos(PI * T)), flutter: pulse(t5, 0.85, 0.27) + pulse(t5, 1.4, 0.27) + pulse(t5, 3.12, 0.22) + pulse(t5, 3.55, 0.25), fan: sin(CALM ? 0 : (T * 2 * PI) / 1.9), blink: pulse(t5, 0.02, 0.18) + pulse(t5, 0.57, 0.18) + pulse(t5, 2, 0.18), gaze: CALM ? [0, 0] : gaze });
    if (hop) { hop = min(1, hop + dt / 0.9); const p = perch(stand), up = sin(PI * hop); bird.position.y = p.at.y + up * p.size * 1.3; bird.rotation.y = p.yaw + 2 * PI * ease(hop); set({ look: 1, flutter: Math.abs(sin(hop * 16)) * 2.4, fan: 1, kick: 1 }); if (hop === 1) { hop = 0; land(); if (stand !== home) ripple(bird.position.x, bird.position.z); } } // press her and she jumps
    if (!CALM && stand !== home && T - beat > 2.6) { beat = T; ripple(bird.position.x, bird.position.z); }
  }
  for (const d of drops) if (d.t < 1) { d.t = min(1, d.t + dt / 2.6); d.m.scale.setScalar(0.4 + 3 * (1 - (1 - d.t) ** 2)); d.m.material.opacity = (1 - d.t) ** 1.5; }
  aimCamera(CALM ? 1 : damp(2.5, dt)); requestAnimationFrame(tick);
  const pose = CALM && [...camera.matrixWorld.elements, ...camera.projectionMatrix.elements, ...bird.position, ...spots.map((s) => s.lift.toFixed(3)), ...drops.map((d) => d.t), innerWidth, innerHeight].join(); if (pose && pose === drawn) return; drawn = pose; // with motion off, draw only what changed
  renderer.render(scene, camera); root.dataset.shapes ??= renderer.info.render.triangles;
};

canvas.setAttribute('aria-hidden', 'true'); $('#hello').before(sky); $('#hello').after(canvas);
root.classList.add('gl'); resize(); addEventListener('resize', resize); document.fonts.ready.then(resize);
bird.scale.setScalar(big); const linked = !!spot[location.hash.slice(1)];
if (linked) { stand = home; land(); choose(); aimCamera(1); } else if (CALM) { stand = home; land(); arrive(); } else { intro = { s: 0, t: 0 }; bird.position.copy(home.g.position).add(V3(wide ? 9 : 5, 9, -3)); bird.rotation.y = -PI / 2; flyTo(home); flight.time = 1.9; }
/* the loading screen stays until she is drawn, then she leaps, the lagoon opens and she comes down on her island; any key, press or scroll goes straight there */
const begin = () => { if (begun) return; begun = true; root.classList.add('begun'); if (intro) root.classList.add('opening'); loader.classList.add('go'); setTimeout(() => loader.remove(), 1500); };
const hurry = () => { if (!begun || intro) { begin(); loader.remove(); if (intro) intro.s = 9; if (flight) flight.time = 0.01; for (const s of spots) s.born = 1; } };
if (CALM) root.classList.add('begun'); else { loaded(100); for (const e of ['pointerdown', 'keydown', 'wheel']) addEventListener(e, hurry, { once: true, passive: true }); setTimeout(begin, max(300, 2100 - performance.now())); }
requestAnimationFrame(tick);
