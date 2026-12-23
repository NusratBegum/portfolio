/* What stands around the 3D Builds: the land under them, and the small things that tell each project's story.
   x is right, z is towards you, y is up; 0 is the water. Every island is one kit, so it draws as a single mesh. */
import { makeKit, dice, rim } from './kit.js';

const { PI, sin, cos, hypot, atan2 } = Math;
const SAND = '#f8dfae', DUNE = '#e3b97a', GRASS = '#93d488', BANK = '#5cae70', LAWN = '#aee395', STONE = '#f1e6d4', WALL = '#cdbca2', WOOD = '#d79a63', BARK = '#a5683f', CREAM = '#fff8ec', NAVY = '#2f4299', RED = '#cf4444', PINK = '#ff9393', GOLD = '#ffc13d', LEAF = '#4fae6e', MINT = '#7fd0b4';

/* r and seed draw the outline (land and water use the same one), top is where the 3D Build stands, high is how far it reaches up.
   also: things out on the water that must stay in the picture; label: where its name goes on a wide screen, clear of them */
export const LAND = {
  stocksense: { r: 3.9, seed: 1.3, top: 0.98, high: 5.5, also: [[-5.3, 0, 5], [-4.4, 0, 6.7]], label: [-0.7, 0, 7.3] }, diabetes: { r: 3.7, seed: 2.2, top: 1.25, high: 5.1 },
  bangkok: { r: 4.1, seed: 4.1, top: 0.8, high: 5.6 }, eadd: { r: 3.7, seed: 5.2, top: 1.75, high: 6.9, also: [[5.3, 0, 6.8]], label: [-0.9, 0, 5.9] }, about: { r: 4.2, seed: 0.6, top: 0.62, high: 4.4 },
};

/* ── things that appear on more than one island ── */
const palm = (k, x, y, z, h, lean, face = 0, s = 1) => {
  let px = x, pz = z, py = y; const n = 7; for (let i = 0; i < n; i++) { const a = lean * (i / n) ** 1.3; k.cyl(0.13 * s * (1 - i * 0.06), h / n + 0.04, i % 2 ? BARK : '#b87a4c', px, py, pz, { top: 0.82, seg: 8, turn: [0, face, -a], lines: false }); px += cos(face) * sin(a) * (h / n); pz -= sin(face) * sin(a) * (h / n); py += cos(a) * (h / n); }
  for (let i = 0; i < 9; i++) k.leaf((1.55 + (i % 3) * 0.16) * s, ['#4fae6e', '#6cc47c', '#3f9a62'][i % 3], px, py, pz, (i / 9) * 2 * PI + face, 0.42 - (i % 2) * 0.3);
  for (let i = 0; i < 3; i++) k.bead(0.13 * s, '#9a6a3f', px + cos(i * 2.1) * 0.14 * s, py - 0.1 * s, pz + sin(i * 2.1) * 0.14 * s);
};
const bush = (k, x, y, z, s = 0.4, c = LEAF) => { k.ball(s, c, x, y + s * 0.5, z, 0.85); k.ball(s * 0.7, '#6cc47c', x + s * 0.75, y + s * 0.35, z + s * 0.2, 0.85); k.ball(s * 0.55, '#3f9a62', x - s * 0.7, y + s * 0.28, z + s * 0.3, 0.85); };
const flowers = (k, rand, x, y, z, w, n, colours) => { for (let i = 0; i < n; i++) { const fx = x + (rand() - 0.5) * w, fz = z + (rand() - 0.5) * w; k.cyl(0.02, 0.18, LEAF, fx, y, fz, { seg: 4, lines: false }); k.bead(0.075, colours[i % colours.length], fx, y + 0.2, fz, 0.7); } };
const rocks = (k, rand, r, seed, n, c = ['#cfc4b2', '#bdb09c', '#ddd3c2']) => { for (let i = 0; i < n; i++) { const a = rand() * 2 * PI, q = r * rim(a, seed) + 0.1 + rand() * 0.25; k.rock(0.14 + rand() * 0.24, c[i % 3], cos(a) * q, 0.04, sin(a) * q); } };
const crate = (k, x, y, z, s = 0.42, ry = 0) => k.at(x, y, z, ry, () => { k.box(s, s, s, '#e2a768', 0, 0, 0); k.box(s * 1.02, s * 0.1, s * 1.02, BARK, 0, s * 0.16, 0, undefined, false); k.box(s * 1.02, s * 0.1, s * 1.02, BARK, 0, s * 0.72, 0, undefined, false); });
const basket = (k, rand, x, y, z, r, c) => { k.cyl(r * 0.78, r * 0.62, '#c98b52', x, y, z, { top: 1.28, seg: 12 }); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = r * 0.72 * Math.sqrt(i / 9); k.bead(r * 0.3, c, x + cos(a) * q, y + r * (0.68 + 0.18 * (1 - i / 9)), z + sin(a) * q); } };
const lamp = (k, x, y, z, h = 1.3) => { k.cyl(0.045, h, NAVY, x, y, z, { seg: 8, lines: false }); k.cyl(0.1, 0.06, NAVY, x, y, z, { seg: 8 }); k.bead(0.13, '#ffe08a', x, y + h + 0.08, z); k.cyl(0.16, 0.09, NAVY, x, y + h + 0.16, z, { top: 0.2, seg: 8 }); };
const parasol = (k, x, y, z, r, a, b, h = 1.5) => { k.cyl(0.04, h, CREAM, x, y, z, { seg: 6, lines: false }); for (let i = 0; i < 8; i++) { const t = (i / 8) * 2 * PI, u = ((i + 1) / 8) * 2 * PI; k.tri([[x, y + h + r * 0.42, z], [x + cos(u) * r, y + h, z + sin(u) * r], [x + cos(t) * r, y + h, z + sin(t) * r]], i % 2 ? a : b); } k.bead(0.06, a, x, y + h + r * 0.44, z); };
const lights = (k, [ax, ay, az], [bx, by, bz], drop = 0.35, n = 9) => { for (let i = 0; i <= n; i++) { const t = i / n, y = ay + (by - ay) * t - drop * 4 * t * (1 - t); if (i < n) { const u = (i + 1) / n, w = ay + (by - ay) * u - drop * 4 * u * (1 - u); k.wire([ax + (bx - ax) * t, y, az + (bz - az) * t], [ax + (bx - ax) * u, w, az + (bz - az) * u]); } if (i && i < n) k.bead(0.065, ['#ffe08a', '#ffb3ad', '#fff3c9'][i % 3], ax + (bx - ax) * t, y - 0.07, az + (bz - az) * t); } };
const jetty = (k, x, z, ry, len, y = 0.42) => k.at(x, 0, z, ry, () => { const n = Math.round(len / 0.24); for (let i = 0; i < n; i++) k.box(0.2, 0.07, 0.92, i % 3 ? WOOD : '#c58750', 0.12 + i * 0.24, y, 0); for (let i = 0; i <= n; i += 4) for (const s of [-0.42, 0.42]) k.cyl(0.06, y + 0.5, BARK, 0.12 + i * 0.24, -0.25, s, { seg: 7 }); });
const steps = (k, x, z, ry, from, to, w = 0.8) => k.at(x, from, z, ry, () => { const n = Math.max(1, Math.round((to - from) / 0.14)), h = (to - from) / n; for (let i = 0; i < n; i++) k.box(w, h * (i + 1) + 0.02, 0.21, STONE, 0, 0, (n - i) * 0.2 - 0.12); });
const edgeOf = (r, seed, a = PI / 2) => [cos(a) * r * rim(a, seed), sin(a) * r * rim(a, seed)]; // where an outline is, a quarter turn being the front
const longtail = (k, x, z, ry, c, load) => k.at(x, 0.05, z, ry, () => {
  k.hull(3.3, c); k.box(1.9, 0.03, 0.4, WOOD, -0.15, 0.16, 0); for (const t of [-1.05, -0.45, 0.35, 0.95]) k.box(0.1, 0.05, 0.56, BARK, t, 0.27, 0);
  for (const [i, r] of [PINK, GOLD, CREAM].entries()) k.cyl(0.075, 0.07, r, 1.52 + i * 0.035, 0.98 + i * 0.075, 0, { seg: 8, lines: false }); k.box(0.7, 0.03, 0.03, NAVY, -1.95, 0.32, 0, [0, 0, 0.3]); k.box(0.26, 0.2, 0.2, '#5a6275', -1.5, 0.36, 0); load?.();
});
const mini = (k, x, y, z, s, ry, dip = false) => k.at(x, y, z, ry, () => { // her family: half a disc, a straight neck, half a head
  k.cyl(0.018, 0.62, RED, 0, 0, 0.03, { seg: 5, lines: false }); if (!dip) k.cyl(0.018, 0.36, RED, 0.02, 0.36, -0.04, { seg: 5, lines: false, turn: [0, 0, 0.9] }); else k.cyl(0.018, 0.62, RED, 0.08, 0, -0.05, { seg: 5, lines: false });
  k.half(0.27, 0.2, PINK, 0, 0.85, 0, [0, 0, 0.12], false); k.half(0.18, 0.24, '#e2565f', -0.03, 0.82, 0, [0, 0, 0.12], false); k.prism(0.12, 0.2, 0.05, '#e2565f', -0.32, 0.76, 0, [0, 0, 0.9], false);
  if (dip) { k.box(0.055, 0.62, 0.055, PINK, 0.24, 0.84, 0, [0, 0, -2.5], false); k.half(0.1, 0.09, PINK, 0.62, 0.3, 0, [0, 0, 2.2], false); k.half(0.075, 0.095, '#2d2a2b', 0.64, 0.2, 0, [0, 0, 1.6], false); }
  else { k.box(0.055, 0.72, 0.055, PINK, 0.23, 0.82, 0, undefined, false); k.half(0.11, 0.1, PINK, 0.24, 1.5, 0, [0, 0, PI], false); k.half(0.09, 0.105, '#2d2a2b', 0.36, 1.54, 0, [0, 0, PI + 0.5], false); k.bead(0.028, CREAM, 0.24, 1.56, 0.05); k.bead(0.028, CREAM, 0.24, 1.56, -0.05); }
}, s);
const ground = (k, { r, seed }, tiers) => { k.land(r, -0.55, 0.95, SAND, DUNE, seed, 0.5); for (const [q, y, h, c, side, s] of tiers) k.land(q, y, h, c, side, s ?? seed, 0.06); };

/* ── StockSense: a floating market. Ten crates are left, sixteen paper order boats race for them, in three colours for three shops ── */
const stocksense = (k, rand) => {
  const L = LAND.stocksense; ground(k, L, [[3.15, 0.4, 0.42, GRASS, BANK]]); for (let i = 0; i < 17; i++) k.box(0.27, 0.13, 3.1, i % 4 ? WOOD : '#c98a55', -2.3 + i * 0.285, 0.85, 0);
  for (const [x, c] of [[-1.75, '#ff8b5e'], [-1.08, '#ffd24f'], [-0.4, '#8fce6a'], [0.3, '#e2565f'], [1, '#ffb13b']]) basket(k, rand, x, 0.98, 1.2, 0.29, c);
  parasol(k, -2.15, 0.98, 0.2, 1.05, RED, CREAM, 2.3); for (const [x, y, z] of [[-2.4, 0, -0.2], [-2.05, 0, -0.45], [-2.6, 0, -0.55], [-2.25, 0.3, -0.38]]) k.bead(0.19, '#7cc46a', x, 1.13 + y, z);
  k.at(2.15, 0.98, -0.55, -0.35, () => { for (const x of [-0.5, 0.5]) k.box(0.07, 1.9, 0.5, BARK, x, 0, 0); for (let i = 0; i < 3; i++) { k.box(1.05, 0.06, 0.52, WOOD, 0, 0.3 + i * 0.6, 0); for (let j = 0; j < 4; j++) k.cyl(0.09, 0.26, [PINK, MINT, GOLD, '#8aa4e8'][(i + j) % 4], -0.36 + j * 0.24, 0.36 + i * 0.6, 0.05, { seg: 10 }); } });
  palm(k, -2.35, 0.8, -1.65, 3.7, 0.55, 2.6); palm(k, 2.35, 0.8, -1.7, 3.1, 0.5, 0.4, 0.9); bush(k, 1.6, 0.82, -2.35); bush(k, -1.2, 0.82, -2.5, 0.36); bush(k, -2.9, 0.82, 0.7, 0.3); lamp(k, 2.5, 0.82, 1.35, 1.5); flowers(k, rand, 2.55, 0.82, 0.7, 0.8, 9, [PINK, GOLD, CREAM]);
  lights(k, [-2.15, 3.2, 0.2], [2.5, 2.4, 1.35], 0.5, 13); steps(k, 0.1, edgeOf(3.15, L.seed)[1], 0, 0.4, 0.82, 1.2); steps(k, 0.1, 1.55, 0, 0.82, 0.98, 1.2);
  jetty(k, 1.75, 3, -1.12, 3.1); k.at(1.75, 0.49, 3, -1.12, () => { for (const [i, [x, y, z]] of [[0.95, 0, 0.16], [1.42, 0, 0.16], [1.89, 0, 0.16], [2.36, 0, 0.16], [1.18, 0.42, 0.16], [1.65, 0.42, 0.16], [2.12, 0.42, 0.16], [1.42, 0.84, 0.16], [1.89, 0.84, 0.16], [2.85, 0, 0.1]].entries()) crate(k, x, y, z, 0.4, (i % 3) * 0.08); });
  for (let i = 0; i < 16; i++) { const row = i % 4, col = (i - row) / 4; k.at(-0.75 - col * 0.98 - (row % 2) * 0.42, 0.03, 4.75 + row * 0.55 - col * 0.16, 0.12 + sin(i * 5) * 0.16, () => { const c = ['#ff8b5e', '#63c274', '#5d86e6'][i % 3]; k.prism(0.72, 0.2, 0.3, c, 0, 0.21, 0, [PI, 0, 0]); k.prism(0.32, 0.4, 0.05, CREAM, 0, 0.19, 0); }); }
  longtail(k, 4.75, 3.1, -0.75, '#3f9a9a', () => { basket(k, rand, -0.75, 0.2, 0, 0.24, '#ffb13b'); basket(k, rand, 0, 0.2, 0, 0.24, '#8fce6a'); basket(k, rand, 0.66, 0.2, 0, 0.22, '#e2565f'); parasol(k, -0.35, 0.2, 0, 0.62, GOLD, CREAM, 1.25); });
  rocks(k, rand, L.r, L.seed, 13);
};

/* ── Diabetes Risk API: a little clinic. Eight coloured markers lead up to the meter: eight measurements in, one risk out ── */
const diabetes = (k, rand) => {
  const L = LAND.diabetes; ground(k, L, [[3, 0.4, 0.42, GRASS, BANK]]); k.at(-0.3, 0, -0.55, 0, () => k.land(2.25, 0.8, 0.45, LAWN, '#6fc07c', 3.4, 0.05));
  k.cyl(1.05, 0.07, STONE, -0.75, 1.24, -0.25, { seg: 28 }); steps(k, -0.75, 1.62, 0, 0.82, 1.25, 0.95);
  for (let i = 0; i < 8; i++) { const t = i / 7, x = 2.35 - 3 * t + 0.35 * sin(t * PI), z = 3.1 - 1.05 * t + 0.5 * sin(t * PI) - 0.25; const y = hypot(x, z) > 2.95 ? 0.4 : 0.82; k.cyl(0.24, 0.06, STONE, x, y, z, { seg: 12 }); k.cyl(0.05, 0.42, CREAM, x, y + 0.05, z, { seg: 8 }); k.cyl(0.13, 0.34, [PINK, GOLD, MINT, '#8aa4e8'][i % 4], x, y + 0.45, z, { seg: 12 }); k.bead(0.13, [PINK, GOLD, MINT, '#8aa4e8'][i % 4], x, y + 0.79, z); }
  k.at(-0.65, 0, -0.47, 0.28, () => { // on the meter: eight marks round the dial, a strip in the top, a grip on each side
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * PI; k.box(0.09, 0.17, 0.05, [PINK, GOLD, MINT, '#8aa4e8'][i % 4], cos(a) * 0.63, 3.27 + sin(a) * 0.63, 0.43, [0, 0, a - PI / 2], false); } k.box(0.42, 0.62, 0.07, CREAM, 0, 4.62, 0); k.box(0.42, 0.18, 0.08, RED, 0, 5.08, 0); for (const x of [-1.07, 1.07]) for (let i = 0; i < 5; i++) k.box(0.05, 0.1, 0.42, '#b9d3dc', x, 1.7 + i * 0.24, 0, undefined, false);
    for (let i = 0; i < 3; i++) k.box(0.9 - i * 0.22, 0.05, 0.03, '#b9d3dc', -0.1 - i * 0.11, 1.62 - i * 0.12, 0.35, undefined, false);
  });
  k.cyl(0.95, 0.34, STONE, 1.55, 0.82, 0.55, { seg: 26 }); k.cyl(0.8, 0.02, '#8fe3e0', 1.55, 1.15, 0.55, { seg: 26, lines: false }); k.cyl(0.42, 0.42, STONE, 1.55, 0.82, 0.55, { seg: 20 });
  k.at(-2.55, 0.82, 0.55, 0.75, () => { k.box(1.1, 0.95, 0.85, CREAM); k.prism(1.35, 0.6, 1.05, PINK, 0, 0.95, 0); k.box(0.3, 0.6, 0.05, NAVY, 0, 0, 0.43); k.box(0.2, 0.2, 0.05, '#bfe9f2', -0.36, 0.42, 0.43); k.box(0.2, 0.2, 0.05, '#bfe9f2', 0.36, 0.42, 0.43); k.bead(0.075, RED, -0.055, 1.2, 0.54); k.bead(0.075, RED, 0.055, 1.2, 0.54); k.prism(0.23, 0.15, 0.06, RED, 0, 1.17, 0.54, [0, 0, PI]); });
  k.at(1.9, 0.82, -1.2, -0.5, () => { k.box(1.15, 0.07, 0.38, WOOD, 0, 0.34, 0); k.box(1.15, 0.3, 0.06, WOOD, 0, 0.5, -0.18); for (const x of [-0.45, 0.45]) k.box(0.07, 0.34, 0.34, NAVY, x, 0, 0); });
  palm(k, 2.3, 0.8, -1.75, 3.5, 0.5, 0.5); palm(k, -2.05, 1.2, -1.65, 2.9, 0.45, 2.7, 0.9); bush(k, 0.9, 1.24, -1.9); bush(k, -2.35, 0.82, -0.75, 0.34); bush(k, 2.7, 0.82, 0, 0.3); lamp(k, 0.4, 1.24, 0.75, 1.2); lamp(k, -1.9, 1.24, 0.75, 1.2);
  flowers(k, rand, -1.6, 0.82, 1.9, 1.1, 14, [PINK, CREAM, '#e2565f']); flowers(k, rand, 2.5, 0.82, 1.5, 0.7, 8, [CREAM, PINK]);
  k.at(-2.7, 0, 2.55, 2.45, () => { k.box(3, 0.09, 0.62, CREAM, 1.3, 0.36, 0); k.box(0.7, 0.1, 0.64, PINK, 2.45, 0.365, 0); k.box(0.2, 0.1, 0.64, NAVY, 1.85, 0.365, 0); for (const x of [0.5, 1.5, 2.6]) for (const s of [-0.24, 0.24]) k.cyl(0.05, 0.65, '#c9d6dd', x, -0.3, s, { seg: 7 }); }); // the landing stage is a test strip
  rocks(k, rand, L.r, L.seed, 12);
};

/* ── Bangkok Air Quality: the city, its Skytrain, a temple, and the station that keeps count ── */
const tower = (k, x, z, w, h, d, c, glass = NAVY, roof = 0) => {
  k.box(w, h, d, c, x, 0.8, z); const n = Math.floor((h - 0.3) / 0.36); for (let i = 0; i < n; i++) { k.box(w * 0.78, 0.17, 0.03, i % 4 === 2 ? '#ffe08a' : glass, x, 1 + i * 0.36, z + d / 2, undefined, false); k.box(0.03, 0.17, d * 0.74, glass, x + w / 2, 1 + i * 0.36, z, undefined, false); }
  if (roof === 1) { k.cyl(0.03, 0.7, RED, x, 0.8 + h, z, { seg: 5 }); k.box(w * 0.5, 0.16, d * 0.5, WALL, x, 0.8 + h, z); } else if (roof === 2) { k.cyl(w * 0.26, 0.3, '#5fae9b', x, 0.8 + h, z, { seg: 12 }); } else { k.box(w * 0.3, 0.14, d * 0.3, WALL, x - w * 0.2, 0.8 + h, z); k.ball(0.14, LEAF, x + w * 0.2, 0.84 + h, z); }
};
const bangkok = (k, rand) => {
  const L = LAND.bangkok; ground(k, L, [[3.5, 0.4, 0.4, STONE, WALL]]);
  for (const t of [[-2.6, -0.4, 0.8, 1.5, 0.7, '#ffd9c7', NAVY, 2], [-1.75, -2.2, 0.9, 3.1, 0.8, CREAM, '#5d86e6', 1], [-0.5, -2.55, 0.95, 4, 0.8, '#f7c4c0', NAVY, 0], [0.75, -2.3, 0.8, 2.7, 0.75, '#d9ecf2', '#5d86e6', 2], [2, -2, 0.85, 3.4, 0.8, '#fff0cf', NAVY, 1], [2.7, -0.35, 0.75, 1.3, 0.7, '#cfe8df', NAVY, 0]]) tower(k, ...t);
  k.at(-2.15, 0.8, 0.75, 0.5, () => { k.box(1.3, 0.16, 1, CREAM); k.box(0.95, 0.5, 0.65, CREAM, 0, 0.16, 0); for (const x of [-0.4, -0.13, 0.13, 0.4]) k.cyl(0.045, 0.5, GOLD, x, 0.16, 0.4, { seg: 8 }); k.prism(1.4, 0.5, 1.1, '#e2643f', 0, 0.66, 0, [0, 0, 0]); k.prism(1, 0.52, 1.22, '#3f9a62', 0, 0.86, 0); k.prism(0.6, 0.5, 1.32, '#e2643f', 0, 1.08, 0); for (const z of [-0.66, 0.66]) k.cyl(0.05, 0.36, GOLD, 0, 1.52, z, { top: 0.1, seg: 6 }); k.box(0.24, 0.4, 0.04, RED, 0, 0.16, 0.34); });
  k.box(7.4, 0.16, 0.52, '#dfe5ea', 0, 2.62, -1.42); k.box(7.4, 0.1, 0.05, '#b9c6d0', 0, 2.78, -1.18); k.box(7.4, 0.1, 0.05, '#b9c6d0', 0, 2.78, -1.66); for (const x of [-3, -1.2, 1.2, 3]) { k.cyl(0.14, 1.9, '#dfe5ea', x, 0.75, -1.42, { seg: 10 }); k.box(0.4, 0.16, 0.6, '#cfd9e0', x, 2.5, -1.42); }
  k.box(2.4, 0.06, 0.3, '#8f98a8', -0.1, 0.8, 2.75); for (const [x, c] of [[-0.55, '#5fae9b'], [0.62, PINK]]) k.at(x, 0.86, 2.75, 0, () => { k.box(0.42, 0.14, 0.26, c, 0, 0.08, 0); k.box(0.34, 0.05, 0.28, GOLD, -0.04, 0.42, 0); for (const q of [-0.18, 0.1]) k.box(0.025, 0.22, 0.25, NAVY, q, 0.2, 0); for (const [q, s] of [[-0.14, -0.13], [-0.14, 0.13], [0.2, 0]]) k.cyl(0.075, 0.05, '#2d2a2b', q, 0.07, s + 0.025, { seg: 10, turn: [PI / 2, 0, 0], lines: false }); });
  k.at(3.05, 0.8, 0.75, -0.35, () => { k.cyl(0.05, 2.1, CREAM, 0, 0, 0, { seg: 8 }); k.box(0.36, 0.44, 0.26, CREAM, 0, 0.85, 0.1); for (let i = 0; i < 4; i++) k.box(0.28, 0.035, 0.02, NAVY, 0, 0.92 + i * 0.085, 0.24, undefined, false); for (let i = 0; i < 3; i++) { const a = i * 2.1; k.box(0.34, 0.025, 0.025, NAVY, cos(a) * 0.17, 2.1, sin(a) * 0.17, [0, -a, 0]); k.bead(0.08, RED, cos(a) * 0.35, 2.12, sin(a) * 0.35); } k.box(0.5, 0.3, 0.03, '#2f5fa8', -0.26, 1.45, 0, [0.5, 0, 0]); });
  for (const [x, z] of [[-3.05, 1.75], [-1.25, 1.55], [1.7, 1.5], [2.5, 1.9], [-3.3, 0.4], [1.95, 0.95]]) { k.cyl(0.06, 0.4, BARK, x, 0.8, z, { seg: 6, lines: false }); k.ball(0.3, LEAF, x, 1.42, z, 1); k.ball(0.18, '#6cc47c', x + 0.15, 1.6, z + 0.06); }
  lamp(k, -1.7, 0.8, 2.72, 0.9); lamp(k, 1.75, 0.8, 2.72, 0.9); longtail(k, 2.3, 4.95, -0.18, '#b24f3c', () => { for (const t of [-0.7, 0.5]) for (const s of [-0.2, 0.2]) k.cyl(0.025, 0.7, CREAM, t, 0.2, s, { seg: 5, lines: false }); k.box(1.5, 0.05, 0.6, '#5d86e6', -0.1, 0.9, 0); }); jetty(k, -1.6, 3.7, -PI / 2, 1.5);
  rocks(k, rand, L.r, L.seed, 9);
};

/* ── EADD Drift Detector: a lighthouse on the rocks. The buoys hold their line, then drift off it, and the red one marks where it was noticed ── */
const eadd = (k, rand) => {
  const L = LAND.eadd, R = ['#d8cdbd', '#b8a995']; k.land(L.r, -0.55, 0.95, R[0], R[1], L.seed, 0.5); k.land(3.05, 0.4, 0.5, '#e6ddcf', R[1], 5.9, 0.12); k.at(0.35, 0, -0.35, 0, () => { k.land(2.2, 0.9, 0.45, GRASS, BANK, 1.9, 0.1); k.land(1.5, 1.35, 0.4, '#e6ddcf', R[1], 4.4, 0.08); });
  k.at(-1.85, 0.9, 0.75, 0.45, () => { k.box(1.25, 0.85, 0.95, CREAM); k.prism(1.1, 0.6, 1.45, RED, 0, 0.85, 0, [0, PI / 2, 0]); k.box(0.18, 0.5, 0.18, WALL, 0.4, 1.15, -0.1); k.box(0.28, 0.55, 0.05, NAVY, 0.28, 0, 0.48); k.box(0.26, 0.24, 0.05, '#ffe08a', -0.26, 0.32, 0.48); k.box(0.34, 0.05, 0.09, NAVY, -0.26, 0.26, 0.5); });
  steps(k, 0.35, -0.35 + edgeOf(1.5, 4.4)[1], 0, 1.35, 1.75, 0.7); steps(k, 0.35, -0.35 + edgeOf(2.2, 1.9)[1], 0, 0.9, 1.35, 0.8); steps(k, 0.2, edgeOf(3.05, 5.9)[1], 0, 0.4, 0.9, 0.9); for (let i = 0; i < 13; i++) { const a = 0.35 + i * 0.4; if (a > 1.2 && a < 1.95) continue; const x = 0.35 + cos(a) * 2.02 * rim(a, 1.9), z = -0.35 + sin(a) * 2.02 * rim(a, 1.9); k.cyl(0.04, 0.42, CREAM, x, 1.33, z, { seg: 6, lines: false }); const b = a + 0.4; if (b < 1.2 || b > 1.95) k.wire([x, 1.68, z], [0.35 + cos(b) * 2.02 * rim(b, 1.9), 1.68, -0.35 + sin(b) * 2.02 * rim(b, 1.9)]); }
  k.at(2.35, 0.9, 0.75, 0, () => { k.cyl(0.05, 2.7, CREAM, 0, 0, 0, { seg: 8 }); for (const [i, c] of [GOLD, '#5d86e6', PINK, MINT].entries()) { k.box(0.62 - i * 0.05, 0.3, 0.03, c, 0.33 - i * 0.02, 2.3 - i * 0.42, 0, [0, 0.12 * i, 0]); k.box(0.2, 0.3, 0.035, CREAM, 0.16 + i * 0.09, 2.3 - i * 0.42, 0, [0, 0.12 * i, 0]); } }); // four flags for four kinds of change
  for (let i = 0; i < 14; i++) { const t = i / 13, off = i > 7 ? ((i - 7) / 6) ** 1.4 * 1.9 : 0; k.at(-4.2 + t * 9.2, 0, 4.75 + off, 0, () => { const c = i === 8 ? RED : i % 2 ? CREAM : '#8aa4e8', s = i === 8 ? 1.5 : 1; k.cyl(0.17 * s, 0.2 * s, c, 0, -0.03, 0, { seg: 12 }); k.cyl(0.11 * s, 0.26 * s, c, 0, 0.16 * s, 0, { top: 0.35, seg: 12 }); if (i === 8) { k.cyl(0.02, 0.6, NAVY, 0, 0.6, 0, { seg: 5, lines: false }); k.box(0.36, 0.22, 0.03, GOLD, 0.18, 0.96, 0); } }); }
  for (let i = 0; i < 26; i++) { const a = rand() * 2 * PI, q = L.r * rim(a, L.seed) - 0.35 + rand() * 0.7; k.rock(0.22 + rand() * 0.42, ['#c9bcaa', '#b3a491', '#ddd2c2'][i % 3], cos(a) * q, 0.12, sin(a) * q, 0.8); }
  for (const [x, z, s] of [[-1.5, -1.2, 0.42], [1.9, -1.35, 0.4], [-0.6, -1.95, 0.34], [2.15, 0.1, 0.28]]) bush(k, x, hypot(x - 0.35, z + 0.35) > 2 ? 0.88 : 1.33, z, s, '#6b9f7c'); flowers(k, rand, -0.7, 1.33, 0.75, 0.8, 10, ['#b69be0', CREAM]); flowers(k, rand, 1.6, 1.33, 0.6, 0.7, 8, ['#b69be0', PINK]);
  k.at(-2.5, 0, 2.7, 2.2, () => { k.hull(1.9, RED, 1.5, 0.05, 0); k.box(1, 0.03, 0.3, WOOD, 1.4, 0.13, 0); }); jetty(k, -2.35, 1.85, 2.55, 1.7); lamp(k, 1.35, 0.9, 1.95, 1);
};

/* ── home: her desk on a deck, books, a hammock, and the family in the shallows ── */
const about = (k, rand) => {
  const L = LAND.about; ground(k, L, []); k.at(-0.2, 0, -2, 0, () => k.land(2.3, 0.38, 0.2, GRASS, BANK, 2.7, 0.05)); k.at(-2.35, 0, 0.6, 0, () => k.land(0.9, 0.38, 0.14, GRASS, BANK, 1.1, 0.05)); for (let i = 0; i < 20; i++) k.box(0.27, 0.12, 4.1, i % 5 ? WOOD : '#c98a55', -1.6 + i * 0.285, 0.5, -0.25); for (const x of [-1.6, 0.9, 3.7]) for (const z of [-2.2, 1.7]) k.cyl(0.09, 0.95, BARK, x, -0.3, z, { seg: 8 });
  palm(k, -2.5, 0.4, -1.75, 4.2, 0.6, 2.9, 1.1); palm(k, 3.35, 0.4, -2.05, 4.4, 0.5, 0.2, 1.1); palm(k, -3.1, 0.4, -0.7, 2.6, 0.7, 3.3, 0.85); bush(k, -1.7, 0.42, -2.4, 0.45); bush(k, 2.5, 0.42, -2.6, 0.4); bush(k, 0.4, 0.42, -2.7, 0.35); flowers(k, rand, -2.2, 0.42, 0.7, 1, 12, [PINK, CREAM, GOLD]);
  k.at(1.6, 0.62, -1.98, -0.12, () => { for (const x of [-0.55, 0.55]) k.box(0.07, 1.7, 0.4, BARK, x, 0, 0); for (let i = 0; i < 4; i++) { k.box(1.1, 0.05, 0.42, WOOD, 0, 0.04 + i * 0.52, 0); if (i < 3) for (let j = 0; j < 7; j++) k.box(0.1, 0.3 + ((i * 3 + j * 5) % 4) * 0.035, 0.28, [RED, NAVY, GOLD, MINT, PINK, CREAM][(i * 2 + j) % 6], -0.42 + j * 0.13, 0.09 + i * 0.52, 0.02, j === 6 ? [0, 0, 0.18] : undefined); } k.bead(0.16, PINK, -0.25, 1.8, 0); k.cyl(0.12, 0.16, CREAM, 0.25, 1.65, 0, { seg: 10 }); k.ball(0.17, LEAF, 0.25, 1.92, 0); });
  lights(k, [-2.4, 3.3, -1.6], [3.3, 3.5, -1.9], 0.75, 16); lamp(k, -1.35, 0.6, 1.45, 1); lamp(k, 3.75, 0.6, 1.45, 1);
  k.at(-2.9, 0.4, 1.35, 0.5, () => { k.box(0.8, 0.05, 1.5, '#ff9f8a', 0, 0.02, 0); for (let i = 0; i < 4; i++) k.box(0.8, 0.052, 0.12, CREAM, 0, 0.022, -0.55 + i * 0.36, undefined, false); }); parasol(k, -3.2, 0.4, 0.75, 0.95, GOLD, CREAM, 1.7);
  k.cyl(0.32, 1.9, MINT, -3.75, 0.35, -0.15, { seg: 16, squash: 0.18, turn: [-0.18, 0.5, -0.1] }); k.cyl(0.33, 0.12, CREAM, -3.72, 1.3, -0.3, { seg: 16, squash: 0.18, turn: [-0.18, 0.5, -0.1], lines: false });
  jetty(k, 3.4, 1.9, -0.5, 2.2); steps(k, 0.4, 1.7, 0, 0.4, 0.62, 1.1);
  for (const [x, z, s, ry, dip] of [[-5.3, 0.6, 1.15, 0.4], [-6, 1.7, 0.95, -0.4, true], [-4.9, 2.6, 0.8, 0.9], [5.7, -0.9, 1.1, 2.7], [6.4, 0.2, 0.85, 3.6, true], [-1.6, 5, 0.62, 0.5], [-0.75, 5.35, 0.55, 0.1]]) mini(k, x, -0.05, z, s, ry, dip);
  rocks(k, rand, L.r, L.seed, 9);
};

/* ── the lagoon itself: cliffs in the haze and a reef under the clear water ── */
export const CLIFFS = [[9.5, -44, 1.9, 3.4], [14, -47, 2.9, 6], [18.6, -43, 1.7, 3.2], [38, -45, 3.4, 5.6], [58, -30, 4.4, 9], [-50, -34, 4.4, 9], [-60, -46, 6, 12]]; // x, z, r, height: along the horizon, and none behind the greeting
const coral = (k, rand, x, z, s) => { for (let i = 0; i < 7; i++) { const a = rand() * 2 * PI, q = s * 0.8 * rand(), c = ['#ff7d78', '#ffab5e', '#a488d6', '#46b48e', '#ff9db4'][Math.floor(rand() * 5)], cx = x + cos(a) * q, cz = z + sin(a) * q; if (i % 2) k.puff(s * (0.2 + rand() * 0.2), c, cx, -0.5, cz, 0.9); else for (let j = 0; j < 5; j++) k.cyl(s * 0.055, s * (0.35 + rand() * 0.2), c, cx, -0.5, cz, { seg: 5, top: 0.6, turn: [cos(j * 1.3) * 0.6, 0, sin(j * 1.3) * 0.6], lines: false }); } };

const DRAW = { stocksense, diabetes, bangkok, eadd, about };
export const buildIsland = (id) => { const k = makeKit(); DRAW[id](k, dice(LAND[id].seed * 977 | 0)); const rand = dice(LAND[id].seed * 313 | 0), { r, seed } = LAND[id]; for (let i = 0; i < 11; i++) { const a = (i / 11) * 2 * PI + rand() * 0.4, q = r * rim(a, seed) + 1.1 + rand() * 0.9; coral(k, rand, cos(a) * q, sin(a) * q, 0.7 + rand() * 0.6); } return k.done(); };
export const buildCliffs = () => { const k = makeKit(), rand = dice(77); for (const [x, z, r, h] of CLIFFS) k.karst(r, h, rand, x, -0.5, z); return k.done(); };
export const buildBoat = () => { const k = makeKit(); longtail(k, 0, 0, 0, '#d9694f', () => { for (const t of [-0.8, 0.45]) for (const s of [-0.2, 0.2]) k.cyl(0.025, 0.72, CREAM, t, 0.2, s, { seg: 5, lines: false }); k.box(1.6, 0.05, 0.62, GOLD, -0.18, 0.92, 0); crate(k, 0.8, 0.2, 0, 0.3); }); return k.done(); };
export const buildTrain = () => { const k = makeKit(); for (let i = 0; i < 3; i++) { k.box(0.78, 0.4, 0.36, CREAM, (i - 1) * 0.82, 0, 0); k.box(0.64, 0.15, 0.37, NAVY, (i - 1) * 0.82, 0.17, 0, undefined, false); k.box(0.79, 0.06, 0.37, RED, (i - 1) * 0.82, 0.05, 0, undefined, false); } return k.done(); };
