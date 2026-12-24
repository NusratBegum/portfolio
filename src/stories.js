/* Each project island acts out its own proof, and hands the visitor one slider. A story is { button, label, min, max, step, from, to, time, rest, at }:
   at(v) puts everything where it is for that place on the slider and returns the words for it. The button runs v from `from` to `to` in `time` seconds;
   rest is the place the map shows. chart: a part too wide for the map on a phone. */
import * as THREE from 'three';
import { makeKit } from './kit.js';
import { LAND, crate, NAVY, RED, GOLD, CREAM, STONE, PINK, MINT } from './islands.js';

const { PI, sin, cos, min, max, hypot, atan2 } = Math;
const clamp = (t) => min(1, max(0, t)), ease = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t, part = (t, from, long) => ease(clamp((t - from) / long));
const make = (land, draw) => { const k = makeKit(); draw(k); const g = k.done(); land.add(g); return g; };
const copies = (land, n, kinds, draw) => { const first = kinds.map((c) => { const k = makeKit(); draw(k, c); return k.done(); }); return Array.from({ length: n }, (_, i) => { const g = first[i % kinds.length].clone(); land.add(g); return g; }); };

/* a board that shows a story's number, big enough to read from the map; drawn again only when the words change */
export const boards = [];
const board = (land, w, h, [x, y, z, turn = 0], ground = CREAM, colour = '#1c2c66') => {
  const c = document.createElement('canvas'), q = c.getContext('2d'), map = new THREE.CanvasTexture(c); c.width = 512; c.height = Math.round((512 * h) / w); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map })); m.position.set(x, y, z); m.rotation.y = turn; land.add(m); let big = '', small = '';
  const b = { m, write: (a = big, s = small, force = false) => { if (a === big && s === small && c.done && !force) return; big = a; small = s; c.done = 1; q.fillStyle = ground; q.fillRect(0, 0, 512, c.height); q.fillStyle = colour; q.textAlign = 'center'; q.textBaseline = 'middle'; const n = small ? 0.62 : 0.86; q.font = `800 ${c.height * n}px Gabarito, sans-serif`; const fit = min(1, 480 / q.measureText(big).width); q.font = `800 ${c.height * n * fit}px Gabarito, sans-serif`; q.fillText(big, 256, c.height * (small ? 0.4 : 0.54)); if (small) { q.font = `600 ${c.height * 0.24}px Gabarito, sans-serif`; q.fillText(small, 256, c.height * 0.84); } map.needsUpdate = true; } };
  boards.push(b); return b;
};

/* 16 orders race for the last 10 crates */
const stocksense = ({ land }) => {
  const count = board(land, 2.9, 0.92, [0, 1.58, 0.45]);
  const boats = copies(land, 16, ['#ff8b5e', '#63c274', '#5d86e6'], (k, c) => { k.prism(0.72, 0.2, 0.3, c, 0, 0.21, 0, [PI, 0, 0]); k.prism(0.32, 0.4, 0.05, CREAM, 0, 0.19, 0); });
  const pier = 1.12, pile = [[1.42, 0.84], [1.89, 0.84], [1.18, 0.42], [1.65, 0.42], [2.12, 0.42], [0.95, 0], [1.42, 0], [1.89, 0], [2.36, 0], [2.85, 0]].map(([x, y]) => [1.75 + cos(pier) * x - sin(pier) * 0.16, 0.49 + y, 3 + sin(pier) * x + cos(pier) * 0.16]), crates = copies(land, 10, [0], (k) => crate(k, 0, 0, 0, 0.4)); // stacked on the jetty, the top ones go first
  const start = boats.map((_, i) => { const row = i % 4, col = (i - row) / 4; return [-0.75 - col * 0.98 - (row % 2) * 0.42, 4.75 + row * 0.55 - col * 0.16, 0.12 + sin(i * 5) * 0.16]; }), queue = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], GAP = 0.34, GO = 1.3, dock = [1.5, 5.6];
  const END = 16 * GAP + 2 * GO;
  return { button: 'Start the race', label: 'Orders coming in', min: 0, max: END, step: END / 24, from: 0, to: END, time: END, rest: 0, at: (t) => {
    let sold = 0, sent = 0, came = 0;
    queue.forEach((i, n) => {
      const [x0, z0, r0] = start[i], wins = n < 10, go = part(t, n * GAP, GO), back = part(t, n * GAP + GO, GO), [x1, z1] = wins ? [-3.2 + (n % 5) * 1.2 + (n > 4 ? 0.6 : 0), 7.1 + (n > 4 ? 1.15 : 0)] : [x0, z0], x = mix(mix(x0, dock[0], go), x1, back), z = mix(mix(z0, dock[1], go), z1, back) + (go > 0 && go < 1 ? sin(PI * go) * 0.5 : 0);
      const turn = back > 0 ? mix(-0.1, PI, clamp(back * 4)) : mix(r0, -0.1, clamp(go * 4)), b = boats[i]; b.position.set(x, 0.03 + (t ? 0.03 * sin(t * 4 + i) : 0), z); b.rotation.y = turn; if (go > 0) came++; if (back > 0) wins ? sold++ : sent++;
      if (wins) { const c = crates[n], [px, py, pz] = pile[n], hop = clamp(back * 6); c.position.set(mix(px, x + 0.2 * -cos(turn), hop), mix(py, 0.26, hop) + sin(PI * hop) * 0.5, mix(pz, z + 0.2 * sin(turn), hop)); c.rotation.y = mix(-pier, turn, hop); c.scale.setScalar(mix(1, 0.72, hop)); }
    });
    count.write(sold < 10 ? `${10 - sold} left` : 'Sold out');
    return t > END - 1e-6 ? '10 sold, 6 turned away, 0 oversold' : came ? `Order ${came} of 16, ${10 - sold} crates left` : '16 orders, 10 crates';
  } };
};

/* eight measurements go in, one risk comes out. Move the glucose of the live demo's sample patient (2 pregnancies, blood pressure 72, skin 30, insulin 120,
   BMI 33.1, pedigree 0.45, age 41) and the needle shows what the model answers: its own output at 63, 68, ... 198 mg/dL */
const RISK = [23, 23, 23, 23, 25, 29, 35, 44, 54, 59, 63, 66, 67, 71, 70, 72, 74, 76, 76, 84, 85, 85, 85, 85, 85, 85, 84, 82];
const diabetes = ({ land }) => {
  const spots = Array.from({ length: 8 }, (_, i) => { const t = i / 7, x = 2.35 - 3 * t + 0.35 * sin(t * PI), z = 2.85 - 1.05 * t + 0.5 * sin(t * PI); return [x, hypot(x, z) > 2.95 ? 0.4 : 0.82, z]; }), tones = [PINK, GOLD, MINT, '#8aa4e8'];
  make(land, (k) => { for (const [x, y, z] of spots) k.cyl(0.24, 0.06, STONE, x, y, z, { seg: 12 }); });
  const pins = copies(land, 8, tones, (k, c) => { k.cyl(0.05, 0.42, CREAM, 0, 0.05, 0, { seg: 8 }); k.cyl(0.13, 0.34, c, 0, 0.45, 0, { seg: 12 }); k.bead(0.13, c, 0, 0.79, 0); });
  const needle = make(land, (k) => { k.box(0.07, 0.56, 0.05, RED); k.cyl(0.09, 0.07, NAVY, 0, 0, -0.01, { seg: 14, turn: [PI / 2, 0, 0] }); }); needle.position.set(-0.65 + 0.49 * sin(0.28), 3.27, -0.47 + 0.49 * cos(0.28)); needle.rotation.order = 'YXZ'; needle.rotation.y = 0.28;
  pins.forEach((p, i) => p.position.set(...spots[i])); const answer = board(land, 1.7, 0.6, [-0.65 + 0.37 * sin(0.28), 1.58, -0.47 + 0.37 * cos(0.28), 0.28], '#e6f4f3', RED);
  return { button: 'Take the reading', label: 'Glucose, mg/dL', min: 63, max: 198, step: 5, from: 68, to: 138, time: 3.6, rest: 138, at: (v) => {
    const n = (v - 63) / 5, i = min(27, Math.round(n)), a = Math.floor(n); needle.rotation.z = PI / 2 - PI * mix(RISK[a], RISK[min(27, a + 1)], n - a) / 100; pins[1].scale.y = 0.7 + n / 14; // glucose is the second of the eight
    answer.write(`${RISK[i]}%`); return `Glucose ${63 + i * 5}: ${RISK[i]}% risk`;
  } };
};

/* the haze over the city grows and shrinks with the real monthly average (PM2.5 AQI, 603 days of readings) */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'June', 'July', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec'], AIR = [102, 78, 66, 61, 68, 56, 54, 69, 78, 121, 118, 108, 90, 94, 62, 56, 62, 50, 62, 73, 67]; // March 2025 to November 2026
const bangkok = ({ land }, parts) => {
  /* 21 posts in the water, one for each month, as high as its air was bad; green up to 50, yellow up to 100, orange above, as on the AQI scale */
  const place = (i) => { const a = 2.24 - i * 0.074, r = 7.3; return [cos(a) * r, sin(a) * r]; }, chart = new THREE.Group(), shade = (v) => (v > 100 ? '#ff8b5e' : v > 50 ? GOLD : MINT), M = new THREE.Matrix4();
  const posts = [...new Set(AIR.map(shade))].flatMap((c) => { const k = makeKit(), months = AIR.flatMap((v, i) => (shade(v) === c ? [i] : [])); k.cyl(0.12, 1, c, 0, 0, 0, { seg: 10, lines: false }); return k.done().children.map((m) => { const all = new THREE.InstancedMesh(m.geometry, m.material, months.length); all.castShadow = m.castShadow; all.frustumCulled = false; chart.add(all); return { all, months }; }); }); // one mesh for each colour, drawn once for all its months
  land.add(chart); make(chart, (k) => { const [x, z] = [-6.3, 4.6]; k.box(1.96, 0.86, 0.1, NAVY, x, 1.52, z, [0, 0.35, 0]); for (const s of [-0.7, 0.7]) k.cyl(0.07, 1.9, STONE, x + s * cos(0.35), -0.3, z - s * sin(0.35), { seg: 7 }); }); const sign = board(chart, 1.84, 0.74, [-6.3 + 0.06 * sin(0.35), 1.95, 4.6 + 0.06 * cos(0.35), 0.35]);
  const cloud = parts.bangkok_haze, box = new THREE.Box3().setFromObject(cloud), g = new THREE.Group(); box.getCenter(g.position); land.worldToLocal(g.position); land.add(g); g.updateMatrixWorld(true); g.attach(cloud); cloud.material = cloud.material.clone();
  const clean = new THREE.Color('#ffffff'), bad = new THREE.Color('#cfa06a'), home = g.position.clone(), EACH = 0.42;
  const END = AIR.length * EACH;
  return { chart, button: 'Play the months', label: 'March 2025 to November 2026', min: 0, max: END, step: EACH, from: 0, to: END, time: END, rest: END, at: (t) => {
    const m = min(AIR.length - 1, t / EACH), i = Math.floor(m + 1e-6), aqi = mix(AIR[i], AIR[min(i + 1, AIR.length - 1)], m - i), k = (aqi - 50) / 71; g.scale.set(0.7 + k * 1.25, 0.6 + k * 0.95, 0.8 + k * 1.3); g.position.set(home.x, home.y - k * 0.35, home.z + k * 0.5); cloud.material.color.copy(clean).lerp(bad, clamp(k * 1.1 - 0.25));
    for (const { all, months } of posts) { months.forEach((n, i) => { const up = clamp(t / EACH - n + 1), [x, z] = place(n); all.setMatrixAt(i, M.makeScale(1, 0.18 + (AIR[n] / 121) * 1.8 * (1 - (1 - up) ** 3), 1).setPosition(x, -0.1, z)); }); all.instanceMatrix.needsUpdate = true; } sign.write(t > END - 1e-6 ? 'AQI 121' : `AQI ${AIR[i]}`, t > END - 1e-6 ? 'Dec 2025' : `${MONTHS[(i + 2) % 12]} ${2025 + Math.floor((i + 2) / 12)}`);
    return t > END - 1e-6 ? 'Worst month: December 2025, AQI 121' : `${MONTHS[(i + 2) % 12]} ${2025 + Math.floor((i + 2) / 12)}: AQI ${AIR[i]}`;
  } };
};

/* the buoys are the data. Shift it further and they drift further; from 0.6 on EADD notices, a red one goes up and the lighthouse finds it.
   Readings until the alarm, from running EADD itself on its own test stream (seed 3000, sudden shift) at 0, 0.1, ... 1.5; 0: no alarm */
const ALARM = [0, 0, 0, 0, 0, 0, 199, 199, 199, 199, 199, 199, 149, 149, 149, 149];
const eadd = ({ land }) => {
  const plain = copies(land, 14, ['#8aa4e8', CREAM], (k, c) => { k.cyl(0.17, 0.2, c, 0, -0.03, 0, { seg: 12 }); k.cyl(0.11, 0.26, c, 0, 0.16, 0, { top: 0.35, seg: 12 }); });
  const alarm = make(land, (k) => { k.cyl(0.255, 0.3, RED, 0, -0.03, 0, { seg: 12 }); k.cyl(0.165, 0.39, RED, 0, 0.24, 0, { top: 0.35, seg: 12 }); k.cyl(0.03, 0.95, NAVY, 0, 0.6, 0, { seg: 5, lines: false }); k.box(1.02, 0.5, 0.05, NAVY, 0.5, 1.02, 0); }), after = board(alarm, 0.94, 0.42, [0.5, 1.27, 0.032], GOLD);
  return { button: 'Shift the data', label: 'How far the data shifts', min: 0, max: 1.5, step: 0.1, from: 0, to: 1, time: 4, rest: 1, at: (v) => {
    const n = Math.round(v * 10), up = clamp((v - 0.55) * 12);
    plain.forEach((b, i) => { b.position.set(-4.2 + (i / 13) * 8.3, 0.04 * sin(v * 9 + i * 0.8), 4.75 + (i > 7 ? ((i - 7) / 6) ** 1.4 * 2 * v : 0)); b.visible = i !== 8 || !up; }); alarm.visible = up > 0; alarm.position.copy(plain[8].position); alarm.scale.setScalar(up ? 0.6 + 0.4 * up + 0.35 * sin(PI * up) : 1);
    if (ALARM[n]) after.write(String(ALARM[n]), 'readings');
    return ALARM[n] ? `Shifted by ${n / 10}: caught after ${ALARM[n]} readings` : n ? `Shifted by ${n / 10}: too small to call` : 'Nothing has moved';
  }, look: (v) => (v > 0.55 ? 1 : 0) }; // the lighthouse turns to it
};

const TELL = { stocksense, diabetes, bangkok, eadd };
export const makeStories = (spot, parts) => { const all = {}; for (const id in TELL) { all[id] = TELL[id](spot[id], parts); all[id].at(all[id].rest); } return all; };
