/* Each project island acts out its own proof. A story is { time, rest, at(t) }: at(t) puts everything where it is t seconds in and returns
   the words for that moment, so it can be played, replayed or shown at its end. rest is the moment the map shows. */
import * as THREE from 'three';
import { makeKit } from './kit.js';
import { LAND, crate, NAVY, RED, GOLD, CREAM, STONE, PINK, MINT } from './islands.js';

const { PI, sin, cos, min, max, hypot, atan2 } = Math;
const clamp = (t) => min(1, max(0, t)), ease = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t, part = (t, from, long) => ease(clamp((t - from) / long));
const make = (land, draw) => { const k = makeKit(); draw(k); const g = k.done(); land.add(g); return g; };
const copies = (land, n, kinds, draw) => { const first = kinds.map((c) => { const k = makeKit(); draw(k, c); return k.done(); }); return Array.from({ length: n }, (_, i) => { const g = first[i % kinds.length].clone(); land.add(g); return g; }); };

/* 16 orders race for the last 10 crates */
const stocksense = ({ land }) => {
  const boats = copies(land, 16, ['#ff8b5e', '#63c274', '#5d86e6'], (k, c) => { k.prism(0.72, 0.2, 0.3, c, 0, 0.21, 0, [PI, 0, 0]); k.prism(0.32, 0.4, 0.05, CREAM, 0, 0.19, 0); });
  const pier = 1.12, pile = [[1.42, 0.84], [1.89, 0.84], [1.18, 0.42], [1.65, 0.42], [2.12, 0.42], [0.95, 0], [1.42, 0], [1.89, 0], [2.36, 0], [2.85, 0]].map(([x, y]) => [1.75 + cos(pier) * x - sin(pier) * 0.16, 0.49 + y, 3 + sin(pier) * x + cos(pier) * 0.16]), crates = copies(land, 10, [0], (k) => crate(k, 0, 0, 0, 0.4)); // stacked on the jetty, the top ones go first
  const start = boats.map((_, i) => { const row = i % 4, col = (i - row) / 4; return [-0.75 - col * 0.98 - (row % 2) * 0.42, 4.75 + row * 0.55 - col * 0.16, 0.12 + sin(i * 5) * 0.16]; }), queue = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], GAP = 0.34, GO = 1.3, dock = [1.5, 5.6];
  return { time: 16 * GAP + 2 * GO + 0.4, rest: 0, at: (t) => {
    let sold = 0, sent = 0, came = 0;
    queue.forEach((i, n) => {
      const [x0, z0, r0] = start[i], wins = n < 10, go = part(t, n * GAP, GO), back = part(t, n * GAP + GO, GO), [x1, z1] = wins ? [-3.2 + (n % 5) * 1.2 + (n > 4 ? 0.6 : 0), 7.1 + (n > 4 ? 1.15 : 0)] : [x0, z0], x = mix(mix(x0, dock[0], go), x1, back), z = mix(mix(z0, dock[1], go), z1, back) + (go > 0 && go < 1 ? sin(PI * go) * 0.5 : 0);
      const turn = back > 0 ? mix(-0.1, PI, clamp(back * 4)) : mix(r0, -0.1, clamp(go * 4)), b = boats[i]; b.position.set(x, 0.03 + (t ? 0.03 * sin(t * 4 + i) : 0), z); b.rotation.y = turn; if (go > 0) came++; if (back > 0) wins ? sold++ : sent++;
      if (wins) { const c = crates[n], [px, py, pz] = pile[n], hop = clamp(back * 6); c.position.set(mix(px, x + 0.2 * -cos(turn), hop), mix(py, 0.26, hop) + sin(PI * hop) * 0.5, mix(pz, z + 0.2 * sin(turn), hop)); c.rotation.y = mix(-pier, turn, hop); c.scale.setScalar(mix(1, 0.72, hop)); }
    });
    return t >= 16 * GAP + 2 * GO ? '10 sold, 6 turned away, 0 oversold.' : `Order ${came} of 16. ${10 - sold} left.`;
  } };
};

/* eight measurements go in, one risk comes out: the sample patient of the live demo */
const PATIENT = ['2 pregnancies', 'Glucose 138', 'Blood pressure 72', 'Skin fold 30 mm', 'Insulin 120', 'BMI 33.1', 'Pedigree 0.45', 'Age 41'];
const diabetes = ({ land }) => {
  const spots = PATIENT.map((_, i) => { const t = i / 7, x = 2.35 - 3 * t + 0.35 * sin(t * PI), z = 2.85 - 1.05 * t + 0.5 * sin(t * PI); return [x, hypot(x, z) > 2.95 ? 0.4 : 0.82, z]; }), tones = [PINK, GOLD, MINT, '#8aa4e8'];
  make(land, (k) => { for (const [x, y, z] of spots) k.cyl(0.24, 0.06, STONE, x, y, z, { seg: 12 }); });
  const pins = copies(land, 8, tones, (k, c) => { k.cyl(0.05, 0.42, CREAM, 0, 0.05, 0, { seg: 8 }); k.cyl(0.13, 0.34, c, 0, 0.45, 0, { seg: 12 }); k.bead(0.13, c, 0, 0.79, 0); });
  const needle = make(land, (k) => { k.box(0.07, 0.56, 0.05, RED); k.cyl(0.09, 0.07, NAVY, 0, 0, -0.01, { seg: 14, turn: [PI / 2, 0, 0] }); }); needle.position.set(-0.65 + 0.49 * sin(0.28), 3.27, -0.47 + 0.49 * cos(0.28)); needle.rotation.order = 'YXZ'; needle.rotation.y = 0.28;
  const EACH = 0.55, IN = 8 * EACH;
  return { time: IN + 2, rest: IN + 2, at: (t) => {
    pins.forEach((p, i) => { const h = clamp((t - i * EACH) / 0.6), [x, y, z] = spots[i]; p.position.set(x, y + 0.45 * sin(PI * h), z); p.rotation.y = 2 * PI * ease(h); });
    const k = clamp((t - IN) / 1.8), swing = k === 0 ? 0 : 1 - Math.exp(-5 * k) * cos(11 * k); needle.rotation.z = PI / 2 - PI * 0.72 * (k === 1 ? 1 : swing); // it overshoots, then settles on 72%
    return t < IN ? PATIENT[min(7, Math.floor(t / EACH))] : '72% risk for this sample patient.';
  } };
};

/* the haze over the city grows and shrinks with the real monthly average (PM2.5 AQI, 603 days of readings) */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'June', 'July', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec'], AIR = [102, 78, 66, 61, 68, 56, 54, 69, 78, 121, 118, 108, 90, 94, 62, 56, 62, 50, 62, 73, 67]; // March 2025 to November 2026
const bangkok = ({ land }, parts) => {
  const cloud = parts.bangkok_haze, box = new THREE.Box3().setFromObject(cloud), g = new THREE.Group(); box.getCenter(g.position); land.worldToLocal(g.position); land.add(g); g.updateMatrixWorld(true); g.attach(cloud); cloud.material = cloud.material.clone();
  const clean = new THREE.Color('#ffffff'), bad = new THREE.Color('#cfa06a'), home = g.position.clone(), EACH = 0.42;
  return { time: AIR.length * EACH, rest: 6 * EACH, at: (t) => {
    const m = min(AIR.length - 1, t / EACH), i = Math.floor(m), aqi = mix(AIR[i], AIR[min(i + 1, AIR.length - 1)], m - i), k = (aqi - 50) / 71; g.scale.set(0.7 + k * 1.25, 0.6 + k * 0.95, 0.8 + k * 1.3); g.position.set(home.x, home.y - k * 0.35, home.z + k * 0.5); cloud.material.color.copy(clean).lerp(bad, clamp(k * 1.1 - 0.25));
    return t >= AIR.length * EACH ? 'Worst month: December 2025, at 121.' : `${MONTHS[(i + 2) % 12]} ${2025 + Math.floor((i + 2) / 12)}: AQI ${AIR[i]}`;
  } };
};

/* the buoys hold their line, then the data shifts and they drift; the ninth one raises the alarm and the lighthouse finds it */
const eadd = ({ land }) => {
  const plain = copies(land, 14, ['#8aa4e8', CREAM], (k, c) => { k.cyl(0.17, 0.2, c, 0, -0.03, 0, { seg: 12 }); k.cyl(0.11, 0.26, c, 0, 0.16, 0, { top: 0.35, seg: 12 }); });
  const alarm = make(land, (k) => { k.cyl(0.255, 0.3, RED, 0, -0.03, 0, { seg: 12 }); k.cyl(0.165, 0.39, RED, 0, 0.24, 0, { top: 0.35, seg: 12 }); k.cyl(0.02, 0.6, NAVY, 0, 0.6, 0, { seg: 5, lines: false }); k.box(0.36, 0.22, 0.03, GOLD, 0.18, 0.96, 0); });
  const DRIFT = 2.4, CAUGHT = 5, END = 7;
  return { time: END, rest: END, at: (t) => {
    const off = part(t, DRIFT, 3), up = clamp((t - CAUGHT) / 0.5);
    plain.forEach((b, i) => { b.position.set(-4.2 + (i / 13) * 8.3, 0.04 * sin(t * 3 + i * 0.8), 4.75 + (i > 7 ? ((i - 7) / 6) ** 1.4 * 1.9 * off : 0)); b.visible = i !== 8 || !up; }); alarm.visible = up > 0; alarm.position.copy(plain[8].position); alarm.scale.setScalar(up ? 0.6 + 0.4 * up + 0.35 * sin(PI * up) : 1);
    return t < DRIFT ? 'All steady.' : t < CAUGHT ? 'Now it drifts.' : 'Caught after 199 readings.';
  }, look: (t) => part(t, CAUGHT - 0.6, 0.8) }; // how far the lighthouse has turned to it
};

const TELL = { stocksense, diabetes, bangkok, eadd };
export const makeStories = (spot, parts) => { const all = {}; for (const id in TELL) { all[id] = TELL[id](spot[id], parts); all[id].at(all[id].rest); } return all; };
