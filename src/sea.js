/* The water. It knows every coast, so foam, shallows and depth follow the land; and while the lagoon is still a drawing it shows the coasts as ink lines on paper. */
import * as THREE from 'three';
import { bend, clock, dry, lit, wash } from './kit.js';

const { sin, cos } = Math;
/* coasts: [{ seed }], each with a THREE.Vector4(x, z, radius, 0) in `coast` that may change; the outline is the same as rim() in kit.js */
export const makeSea = (renderer, coasts) => {
  const N = coasts.length, coast = { value: coasts.map(() => new THREE.Vector4()) }, turns = (f) => ({ value: coasts.map(({ seed }) => new THREE.Vector3(f(seed), f(2.1 * seed), f(3.7 * seed))) }), seedSin = turns(sin), seedCos = turns(cos);
  /* how far every place is from the nearest coast, drawn into a small picture once, and again only when a coast changes. Working it out for every pixel of every frame was a third of all the drawing */
  const SIDE = 176, MID = [0, -8], field = new THREE.WebGLRenderTarget(1024, 1024, { type: ['EXT_color_buffer_float', 'EXT_color_buffer_half_float'].some((e) => renderer.extensions.has(e)) ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: false }), eye = new THREE.Camera(), page = new THREE.Scene();
  page.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, uniforms: { coast, seedSin, seedCos }, vertexShader: `varying vec2 W; void main() { W = position.xy * ${SIDE / 2}. + vec2(${MID.map((v) => v.toFixed(1))}); gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: `varying vec2 W; uniform vec4 coast[${N}]; uniform vec3 seedSin[${N}], seedCos[${N}];
      void main() { float d = 14.; for (int i = 0; i < ${N}; i++) { vec2 q = W - coast[i].xy; if (coast[i].z < .1) continue; float l = length(q) + 1e-4; q /= l; vec2 u = vec2(q.x * q.x - q.y * q.y, 2. * q.x * q.y), v = vec2(u.x * q.x - u.y * q.y, u.x * q.y + u.y * q.x), w = vec2(v.x * u.x - v.y * u.y, v.x * u.y + v.y * u.x); float e = l - coast[i].z * (1. + dot(vec3(.06, .045, .025), vec3(u.y, v.y, w.y) * seedCos[i] + vec3(u.x, v.x, w.x) * seedSin[i])), h = max(2.6 - abs(d - e), 0.) / 2.6; d = min(d, e) - h * h * .65; } gl_FragColor = vec4(d / 14., 0., 0., 1.); }` })));
  let known = ''; const survey = () => { const key = coast.value.map((v) => v.toArray()).join(); if (key === known) return; known = key; renderer.setRenderTarget(field); renderer.render(page, eye); renderer.setRenderTarget(null); };

  const sea = lit({ color: '#ffffff', transparent: true });
  sea.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { clock, bend, wash, dry, field: { value: field.texture } });
    s.fragmentShader = '#define SEA\n' + s.fragmentShader.replace('void main() {', `uniform float clock; uniform sampler2D field;
      float edge(float v, float at) { float w = fwidth(v) * .8 + 1e-4; return smoothstep(at - w, at + w, v); }
      float rule(float v, float at) { float w = fwidth(v) * .7 + .012; return 1. - smoothstep(w, w * 2., abs(v - at)); }
      vec2 roll(vec2 p) { vec3 q = fract(p.xyx * vec3(.1031, .103, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
      float hills(vec2 p) { vec2 c = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(roll(c).x, roll(c + vec2(1., 0.)).x, f.x), mix(roll(c + vec2(0., 1.)).x, roll(c + 1.).x, f.x), f.y); }
      float web(vec2 p) { vec2 c = floor(p), f = fract(p); float a = 8., b = 8.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(x, y), o = .5 + .38 * sin(clock * .7 + 6.28 * roll(c + g)); float d = length(g + o - f); if (d < a) { b = a; a = d; } else b = min(b, d); } return b - a; }
      vec3 water(out float solid) {
        vec2 W = place, m = (W - vec2(${MID.map((v) => v.toFixed(1))})) / ${SIDE}. + .5; float flat_ = any(greaterThan(abs(m - .5), vec2(.495))) ? 14. : texture2D(field, m).r * 14., far = 1. - smoothstep(40., 150., length(vViewPosition));
        float d = flat_ + .1 * sin(W.x * 1.3 + clock * .8) + .1 * sin(W.y * 1.7 - clock * .6), bed = hills(W * vec2(.075, .11) + 3.) * .7 + hills(W * vec2(.19, .27)) * .3;
        if (dry > .5) mark = max(max(rule(flat_, 1.25), rule(flat_, 2.9) * .55), rule(flat_, 5.2) * .3) * far; // the depths, as lines on a chart
        vec3 c = mix(mix(mix(vec3(.64, .94, .87), vec3(.33, .82, .81), edge(d, 1.25)), vec3(.1, .64, .73), edge(d, 2.9)), vec3(.03, .51, .65), edge(d, 5.2)); // clean depths
        float open_ = smoothstep(5.6, 8., d) * far; c = mix(c, vec3(.018, .43, .585), edge(bed, .53) * open_); c = mix(c, vec3(.05, .575, .7), (1. - edge(bed, .35)) * open_); // sand banks and deep places far out
        if (d < 3.4 && far > .02) c = mix(c, vec3(.86, .99, .95), (1. - smoothstep(.045, .085, web(W * 1.15))) * .34 * (1. - smoothstep(.6, 3.4, d)) * far); // sunlight on the shallow floor
        float foam = edge(d, .02) * (1. - edge(d, .24 + .07 * sin(clock * .9 + W.x))), ring = d + .5 - fract(clock * .11) * 1.1; foam = max(foam, edge(ring, 1.05) * (1. - edge(ring, 1.12)) * .8);
        vec2 g = W * vec2(.3, .55), id = floor(g), q = fract(g) - .5, r = roll(id); q -= (r - .5) * vec2(.4, .5); float life = max(0., sin(clock * .6 + r.x * 40.)), y = q.y + .07 * cos(q.x * 19.); // short wave marks out on the deep
        foam = max(foam, step(r.y, .55) * step(3.3, d) * (1. - edge(abs(y), .028)) * (1. - edge(abs(q.x), .17 * life)) * .75 * far);
        solid = mix(.42, 1., smoothstep(1.7, 3.9, d)); solid = max(solid, foam); if (dry > .5 && soaked(W) < .7) solid = 1.; return mix(c, vec3(1.), foam);
      }
      void main() {`).replace('#include <color_fragment>', 'float solid; vec3 tint = water(solid); diffuseColor = vec4(pow(tint, vec3(2.2)), solid);');
  };
  const flat = new THREE.PlaneGeometry(560, 560, 120, 120).rotateX(-Math.PI / 2), water = new THREE.Mesh(flat, sea), floor = new THREE.Mesh(flat, new THREE.MeshBasicMaterial({ color: '#b9ecd9' })); water.receiveShadow = true; floor.position.y = -0.52; // the sandy floor under it
  const both = new THREE.Group(); both.add(water, floor); return { water: both, coast: coast.value, survey };
};
