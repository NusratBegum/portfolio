/* A box of simple shapes. Everything put into one kit becomes a single mesh with ink lines on its edges, so a detailed island stays light to draw. */
import * as THREE from 'three';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';

const { PI, sin, cos } = Math;
export const clock = { value: 0 };
/* the world falls away behind what you look at, like a small planet, so the sea ends in a clean horizon. bend: where that starts, and how fast */
export const bend = { value: new THREE.Vector2(1e4, 0) };
/* the lagoon starts as an ink drawing on paper, and colour spreads over it in circles: wash holds the x, z and radius of each one. dry is 1 while any of it is still paper */
export const wash = { value: Array.from({ length: 6 }, () => new THREE.Vector3()) }, dry = { value: 0 };
THREE.ShaderChunk.common += `
uniform vec2 bend;
#if defined(TOON) && !defined(BRIGHT)
  varying vec2 place; uniform float dry; uniform vec3 wash[6]; float mark = 0.;
  float soaked(vec2 p) { float w = -9.; for (int i = 0; i < 6; i++) if (wash[i].z > 0.) { vec2 q = p - wash[i].xy; float a = atan(q.y, q.x); w = max(w, wash[i].z - length(q) + .4 * sin(a * 5. + wash[i].z * .8) + .22 * sin(a * 11. - wash[i].z)); } return w; }
  vec3 paper(vec3 c) {
    float w = soaked(place); if (w > .55) return c; if (w > 0.) return vec3(1., .576, .576); // her pink runs ahead of the other colours
    #ifdef SEA
      vec3 p = vec3(.985, .98, .957);
    #else
      vec3 p = mix(vec3(.82, .87, .935), vec3(.995, .992, .975), smoothstep(.34, .5, dot(c, vec3(.3, .59, .11))));
    #endif
    return mix(p, vec3(.11, .173, .4), mark);
  }
#endif`;
THREE.ShaderChunk.colorspace_fragment += '\n#if defined(TOON) && !defined(BRIGHT)\n  if (dry > .5) gl_FragColor.rgb = paper(gl_FragColor.rgb);\n#endif';
THREE.ShaderChunk.project_vertex += '\n#if defined(TOON) && !defined(BRIGHT)\n  vec4 spot_ = vec4(transformed, 1.);\n  #ifdef USE_INSTANCING\n    spot_ = instanceMatrix * spot_;\n  #endif\n  place = (modelMatrix * spot_).xz;\n#endif\nif (!isOrthographic) { float past = max(0., -mvPosition.z - bend.x); mvPosition.y -= bend.y * past * past; gl_Position = projectionMatrix * mvPosition; }'; // the sun's shadow camera is orthographic and stays straight
THREE.Material.prototype.onBeforeCompile = (s) => { Object.assign(s.uniforms, { bend, wash, dry }); };
export const rim = (a, seed) => 1 + 0.06 * sin(2 * a + seed) + 0.045 * sin(3 * a + 2.1 * seed) + 0.025 * sin(5 * a + 3.7 * seed); // the outline of an island; the water draws the same one
export const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; // the same "random" lagoon on every visit

/* sunlight in four clean steps */
const steps = new THREE.DataTexture(new Uint8Array([120, 135, 205, 255]), 4, 1, THREE.RedFormat); steps.minFilter = steps.magFilter = THREE.NearestFilter; steps.needsUpdate = true;
export const lit = (more) => new THREE.MeshToonMaterial({ gradientMap: steps, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2, ...more }); // a hair behind their own ink lines
const solid = lit({ vertexColors: true, side: THREE.DoubleSide });
/* ink lines with a real width: plain WebGL lines are a hair thin on a sharp screen */
export const ink = new LineMaterial({ color: '#1c2c66', linewidth: 1.2, fog: true });
const WIND = 'uniform float clock; vec3 blow(vec3 p, float sway) { p.xz += sway * vec2(sin(clock * 1.4 + p.x * .6 + p.z), cos(clock * 1.1 + p.z * .7)) * .16; return p; }\n'; // leaves move in the wind, and their lines with them
ink.onBeforeCompile = (s) => { Object.assign(s.uniforms, { clock, bend }); s.vertexShader = 'attribute vec2 gust;\n' + WIND + s.vertexShader; for (const [p, q, g] of [['start', 'instanceStart', 'x'], ['end', 'instanceEnd', 'y']]) s.vertexShader = s.vertexShader.replace(`vec4 ${p} = modelViewMatrix * vec4( ${q}, 1.0 )`, `vec4 ${p}; ${p} = modelViewMatrix * vec4( blow(${q}, gust.${g}), 1.0 )`); s.vertexShader = s.vertexShader.replace('vec4 clipStart =', 'start.y -= bend.y * pow(max(0., -start.z - bend.x), 2.); end.y -= bend.y * pow(max(0., -end.z - bend.x), 2.);\nvec4 clipStart ='); };
export const outline = (edges, gust) => { const g = new LineSegmentsGeometry().setPositions(edges); if (gust) g.setAttribute('gust', new THREE.InstancedBufferAttribute(new Float32Array(gust), 2)); return new LineSegments2(g, ink); };
/* the outline round a shape, also where it is smooth: the same shape again in ink, a line's width bigger, seen from the inside. puff: which way each corner grows, 0 for none */
const size = { value: ink.resolution }, thick = { get value() { return ink.linewidth; } };
const rind = new THREE.MeshBasicMaterial({ color: '#1c2c66', side: THREE.BackSide });
rind.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, { clock, bend, size, thick }); s.vertexShader = 'attribute vec3 puff; attribute float sway; uniform vec2 size; uniform float thick;\n' + WIND + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = blow(position, sway);')
    .replace('#include <project_vertex>', '#include <project_vertex>\nvec2 grow = (projectionMatrix * vec4(normalMatrix * puff, 0.)).xy * size; gl_Position = dot(puff, puff) < .01 ? vec4(2., 2., 2., 1.) : gl_Position + vec4(grow / max(length(grow), 1e-5) / size * thick * 2. * gl_Position.w, 0., 0.);');
};
const swell = (p, n) => { const sum = {}, key = (i) => `${Math.round(p[i] * 1e3)},${Math.round(p[i + 1] * 1e3)},${Math.round(p[i + 2] * 1e3)}`, out = new Float32Array(p.length); for (let i = 0; i < p.length; i += 3) { const s = (sum[key(i)] ??= [0, 0, 0]); for (let k = 0; k < 3; k++) s[k] += n[i + k]; } for (let i = 0; i < p.length; i += 3) out.set(sum[key(i)], i); return out; }; // corners that touch grow together
export const drawn = (g, crease = 32) => { const f = g.index ? g.toNonIndexed() : g; f.setAttribute('puff', new THREE.BufferAttribute(swell(f.attributes.position.array, f.attributes.normal.array), 3)); const both = new THREE.Group(); both.add(new THREE.Mesh(f, rind)); if (crease) both.add(outline(new THREE.EdgesGeometry(g, crease).attributes.position.array)); return both; };
solid.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, { clock, bend, wash, dry });
  s.vertexShader = 'attribute float sway;\n' + WIND + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = blow(position, sway);');
};

const shapes = {}, shape = (key, make, crease = 38) => (shapes[key] ??= (() => { const g = make(), flat = g.index ? g.toNonIndexed() : g, p = flat.attributes.position.array, n = flat.attributes.normal.array; return { p, n, m: swell(p, n), e: g.userData.lines ?? (crease ? new THREE.EdgesGeometry(g, crease).attributes.position.array : []) }; })());
const facet = (g) => { const f = g.index ? g.toNonIndexed() : g; f.computeVertexNormals(); return f; };
const mesh = (list) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list, 3)); return facet(g); };
const quad = (a, b, c, d) => [...a, ...b, ...c, ...a, ...c, ...d];

/* one palm leaf, one unit long: folded along the middle and hanging at the tip */
const leaf = () => { const out = [], line = [], N = 6, y = (t) => 0.34 * t - 0.8 * t * t, w = (t) => 0.15 * sin(PI * Math.min(1, t * 0.86 + 0.1)) + 0.004; for (let i = 0; i < N; i++) for (const s of [-1, 1]) { const a = i / N, b = (i + 1) / N; const tip = [b, y(b) - w(b) * 0.55, s * w(b)], root = [a + 0.05, y(a) - w(a) * 0.55 - 0.02, s * w(a) * 0.72]; out.push(...quad([a, y(a), 0], [b, y(b), 0], tip, root)); line.push(...root, ...tip, ...tip, b + 0.05, y(b) - w(b) * 0.55 - 0.02, s * w(b) * 0.72); if (s > 0) line.push(a, y(a) + 0.005, 0, b, y(b) + 0.005, 0); } const g = mesh(out); g.userData.lines = line; return g; };
/* a longtail boat's hull, one unit long, bow to +x */
const hull = () => {
  const out = [], N = 14, at = (i) => { const t = i / N, w = 0.105 * Math.pow(sin(PI * Math.min(1, 0.12 + t * 0.88)), 0.7) + 0.004, top = 0.1 + 0.3 * t ** 5 + 0.03 * (1 - t) ** 3, low = -0.05 + 0.24 * t ** 5; return [[t - 0.5, top, -w], [t - 0.5, low + 0.03, -w * 0.72], [t - 0.5, low, 0], [t - 0.5, low + 0.03, w * 0.72], [t - 0.5, top, w], [t - 0.5, top - 0.035, w * 0.86], [t - 0.5, top - 0.035, -w * 0.86]]; };
  for (let i = 0; i < N; i++) { const a = at(i), b = at(i + 1); for (let k = 0; k < 7; k++) out.push(...quad(a[k], a[(k + 1) % 7], b[(k + 1) % 7], b[k])); }
  const s = at(0); out.push(...quad(s[0], s[1], s[3], s[4]), ...s[1], ...s[2], ...s[3]); return mesh(out);
};

export const makeKit = () => {
  const pos = [], nor = [], col = [], sway = [], line = [], gust = [], puff = [], stack = [new THREE.Matrix4()], V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), L = new THREE.Matrix4(), W = new THREE.Matrix4(), N = new THREE.Matrix3(), C = {};
  const tone = (c) => (C[c] ??= new THREE.Color(c)); let wind = 0;
  const put = (s, c, x, y, z, sx, sy, sz, [rx = 0, ry = 0, rz = 0] = [], lines = true) => {
    W.multiplyMatrices(stack.at(-1), L.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.set(sx, sy, sz))); N.getNormalMatrix(W); const { r, g, b } = tone(c);
    for (let i = 0; i < s.p.length; i += 3) { V.fromArray(s.p, i).applyMatrix4(W); pos.push(V.x, V.y, V.z); V.fromArray(s.n, i).applyMatrix3(N).normalize(); nor.push(V.x, V.y, V.z); if (s.m) { V.fromArray(s.m, i).applyMatrix3(N).normalize(); puff.push(V.x, V.y, V.z); } else puff.push(0, 0, 0); col.push(r, g, b); sway.push(wind * s.p[i]); }
    if (lines) for (let i = 0; i < s.e.length; i += 3) { V.fromArray(s.e, i).applyMatrix4(W); line.push(V.x, V.y, V.z); gust.push(wind * s.e[i]); }
  };
  const kit = {
    /* every shape stands on its base: x, y, z is the middle of its underside; turn is [x, y, z] in radians */
    box: (w, h, d, c, x = 0, y = 0, z = 0, turn, lines) => put(shape('box', () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)), c, x, y, z, w, h, d, turn, lines),
    cyl: (r, h, c, x = 0, y = 0, z = 0, { top = 1, seg = 14, turn, lines, squash = 1 } = {}) => put(shape(`cyl${top}/${seg}`, () => { const g = new THREE.CylinderGeometry(top, 1, 1, seg).translate(0, 0.5, 0); return seg < 9 ? facet(g) : g; }), c, x, y, z, r, h, r * squash, turn, lines),
    ball: (r, c, x = 0, y = 0, z = 0, tall = 1, turn) => put(shape('ball', () => facet(new THREE.IcosahedronGeometry(1, 1)), 0), c, x, y, z, r, r * tall, r, turn),
    bead: (r, c, x = 0, y = 0, z = 0, tall = 1) => put(shape('bead', () => new THREE.SphereGeometry(1, 12, 8), 0), c, x, y, z, r, r * tall, r),
    puff: (r, c, x = 0, y = 0, z = 0, tall = 0.8) => put(shape('puff', () => new THREE.SphereGeometry(1, 28, 10, 0, 2 * PI, 0, PI / 2), 0), c, x, y, z, r, r * tall, r),
    rock: (r, c, x = 0, y = 0, z = 0, tall = 0.7, turn = [0, x * 7 + z * 3, 0]) => put(shape('rock', () => facet(new THREE.DodecahedronGeometry(1, 0)), 20), c, x, y, z, r, r * tall, r * 0.85, turn),
    prism: (w, h, d, c, x = 0, y = 0, z = 0, turn, lines) => put(shape('prism', () => mesh([...quad([-0.5, 0, 0.5], [0, 1, 0.5], [0, 1, -0.5], [-0.5, 0, -0.5]), ...quad([0.5, 0, -0.5], [0, 1, -0.5], [0, 1, 0.5], [0.5, 0, 0.5]), -0.5, 0, 0.5, 0.5, 0, 0.5, 0, 1, 0.5, 0.5, 0, -0.5, -0.5, 0, -0.5, 0, 1, -0.5, ...quad([-0.5, 0, -0.5], [0.5, 0, -0.5], [0.5, 0, 0.5], [-0.5, 0, 0.5])])), c, x, y, z, w, h, d, turn, lines),
    half: (r, d, c, x = 0, y = 0, z = 0, turn, lines) => put(shape('half', () => new THREE.CylinderGeometry(1, 1, 1, 20, 1, false, PI / 2, PI).rotateX(PI / 2)), c, x, y, z, r, r, d, turn, lines), // half a disc, flat side up
    hull: (len, c, x = 0, y = 0, z = 0, ry = 0) => put(shape('hull', hull, 50), c, x, y, z, len, len, len, [0, ry, 0]),
    tri: (points, c) => { const g = mesh(points.flat()); put({ p: g.attributes.position.array, n: g.attributes.normal.array, e: [...points[0], ...points[1], ...points[1], ...points[2]] }, c, 0, 0, 0, 1, 1, 1); },
    wire: (a, b) => { for (const q of [a, b]) { V.fromArray(q).applyMatrix4(stack.at(-1)); line.push(V.x, V.y, V.z); gust.push(0); } },
    leaf: (len, c, x, y, z, ry, rz = 0) => { wind = 1; const s = shape('leaf', leaf, 0); s.m = null; put(s, c, x, y, z, len, len, len, [0, ry, rz]); wind = 0; },
    /* one step of an island, from y up h, with a small bevel; it follows the same outline as the water */
    land: (r, y, h, c, side, seed, spread = 0) => {
      const n = 96, b = Math.min(0.14, h / 2), ring = (k, yy) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI, q = r * rim(a, seed) + k; return [cos(a) * q, yy, sin(a) * q]; }), low = ring(spread, y), mid = ring(0, y + h - b), top = ring(-b, y + h), wall = [], roof = [], edge = [];
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; wall.push(...quad(low[i], mid[i], mid[j], low[j])); roof.push(...quad(mid[i], top[i], top[j], mid[j]), ...top[i], 0, y + h, 0, ...top[j]); edge.push(...mid[i], ...mid[j]); }
      for (const [l, k, e] of [[wall, side, []], [roof, c, edge]]) { const g = mesh(l), p = g.attributes.position.array, q = g.attributes.normal.array; put({ p, n: q, m: swell(p, q), e }, k, 0, 0, 0, 1, 1, 1); }
    },
    /* a limestone tower that rises straight out of the sea */
    karst: (r, h, rand, x = 0, y = 0, z = 0) => {
      const n = 11, m = 7, ring = Array.from({ length: m + 1 }, (_, k) => { const t = k / m, w = (k === 0 ? 0.82 : 1 - 0.38 * t ** 2.4) * (0.9 + rand() * 0.2); return Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI + k * 0.13, q = r * w * (0.8 + rand() * 0.4); return [cos(a) * q, h * (t + (k && k < m ? (rand() - 0.5) * 0.07 : 0)), sin(a) * q]; }); });
      for (let k = 0; k < m; k++) { const l = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n; l.push(...quad(ring[k][i], ring[k + 1][i], ring[k + 1][j], ring[k][j])); } const g = mesh(l), p = g.attributes.position.array, q = g.attributes.normal.array; put({ p, n: q, m: swell(p, q), e: [] }, k === 0 ? '#8f9590' : ['#e2d9c5', '#d3cbb9', '#dcd0b6'][k % 3], x, y, z, 1, 1, 1); }
      for (let i = 0; i < 9; i++) { const a = rand() * 2 * PI, q = r * 0.62 * Math.sqrt(rand()); kit.ball(r * (0.3 + rand() * 0.16), ['#4c9a63', '#5fae6b', '#3f8a5a'][i % 3], x + cos(a) * q, y + h * (0.98 + rand() * 0.05), z + sin(a) * q, 0.7); }
      for (let i = 0; i < 7; i++) { const a = rand() * 2 * PI; kit.ball(r * (0.14 + rand() * 0.12), '#5fae6b', x + cos(a) * r * 0.84, y + h * (0.3 + rand() * 0.55), z + sin(a) * r * 0.84, 0.9); }
    },
    at: (x, y, z, ry, draw, s = 1) => { stack.push(stack.at(-1).clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s)))); draw(); stack.pop(); },
    done: () => {
      const g = new THREE.BufferGeometry(), out = new THREE.Group(); for (const [k, l, n] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['sway', sway, 1], ['puff', puff, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, n));
      const m = new THREE.Mesh(g, solid); m.castShadow = m.receiveShadow = true; out.add(m, new THREE.Mesh(g, rind)); if (line.length) out.add(outline(line, gust)); return out;
    },
  };
  return kit;
};
