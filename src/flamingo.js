import * as THREE from 'three';
import { lit, outline } from './kit.js';

/* The flamingo is the 3D Build in flamingo.glb (made with export.mjs): every shape, angle and pink in it is measured from "Flamingo"
   by Shubhangi Kaushal (https://lottiefiles.com/free-animation/flamingo-v2lht2pMje), then given thickness so it can turn and fly.
   Like the original, the model and this file are shared under the Lottie Simple License: https://lottiefiles.com/page/license */

const { PI } = Math, mix = (a, b, t) => a + (b - a) * t;

const paints = {}, paint = (color) => (paints[color] ??= lit({ color }));
/* a 3D Build, standing in the lagoon's own light: its parts by name */
export const dress = (gltf) => { const parts = {}; gltf.scene.updateMatrixWorld(true); gltf.scene.traverse((o) => { if (o.isMesh) { o.material = paint(o.material.name); o.castShadow = o.receiveShadow = true; parts[o.name] = o; } }); for (const o of Object.values(parts)) if (!/^(white|pupil|eye|foot|shin|thigh|standing|knee)/.test(o.name)) o.add(outline(new THREE.EdgesGeometry(o.geometry, 32).attributes.position.array)); return parts; };

/* set({ fly, look, flap, ... }) moves it. fly 0 stands and 1 flies; look 0 looks back over its body as in the drawing, 1 looks ahead. */
export const makeFlamingo = (gltf) => {
  const bird = new THREE.Group(), art = new THREE.Group(); art.rotation.y = -PI / 2; art.scale.setScalar(1 / 760); bird.add(art); // drawn facing right, in the drawing's own units
  gltf.scene.scale.setScalar(3830 / 340); art.add(gltf.scene); const parts = dress(gltf); // the model is 340 mm tall, the drawing 3830 units
  const X = (x) => x - 2657, Y = (y) => 4755 - y;
  const group = (to, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); to.add(g); return g; }, hang = (to, ...names) => { for (const n of names) to.attach(parts[n]); };

  const body = group(art);
  const tail = [5, 35, 65].map((a, i) => ({ g: group(art, X(2136), Y(2606), (i - 1) * 46), a }));
  const wings = [-1, 1].map((side) => ({ side, g: group(art, X(2744), Y(2663), side * 206) }));
  const neck = group(art, X(2832), Y(2640)), head = group(neck, 0, 1425), eye = group(head, -50, 227), pupils = [-1, 1].map(() => group(eye, 30));
  const post = group(art, 0, Y(2989), 70), heel = group(post, 0, -1766);
  const thigh = group(art, X(2487), Y(2989), -70), shin = group(thigh, 0, -251), foot = group(shin, 0, -1405);

  const set = ({ fly = 0, look = 0, flap = 0, kick = 0, flutter = 0, fan = 0, blink = 0, gaze = [0, 0] }) => {
    const on = 1 - fly, rad = PI / 180, lean = fly * 68 * rad;
    neck.rotation.z = -lean; head.rotation.set(0, PI * look, 0); head.rotation.order = 'ZYX'; head.rotation.z = lean;
    wings.forEach(({ side, g }) => { g.rotation.set(-side * fly * (PI / 2 + flap), 0, -flutter * 25 * rad * on); g.scale.setScalar(1 + fly * 0.9); g.position.x = X(2744) + fly * 90; });
    tail.forEach(({ g, a }, i) => { g.rotation.z = -mix(a + 30 * fan * (1 - i), 12 + i * 9, fly) * rad; });
    const t = mix(-34, -16, kick), s = mix(80, 48, kick); // the drawing's lazy kick
    thigh.rotation.z = mix(t, -78, fly) * rad; shin.rotation.z = mix(s - t, 0, fly) * rad; foot.rotation.z = -shin.rotation.z * on - thigh.rotation.z * on;
    post.rotation.z = -80 * rad * fly; heel.visible = fly > 0.05;
    eye.scale.y = 1 - 0.8 * blink; for (const p of pupils) { p.position.x = 30 * (1 - Math.abs(gaze[0])) + gaze[0] * 46; p.position.y = gaze[1] * 40; }
  };
  set({}); bird.updateMatrixWorld(true); // the model is saved in the drawing's pose, so each part joins its pivot in that pose
  hang(body, 'body'); hang(neck, 'neck'); hang(head, 'head', 'beak', 'eye_front', 'eye_back'); hang(eye, 'white_front', 'white_back'); pupils.forEach((g, i) => hang(g, ['pupil_back', 'pupil_front'][i]));
  wings.forEach(({ g }, i) => hang(g, ['wing_back', 'wing_front'][i])); tail.forEach(({ g }, i) => hang(g, ['feather_low', 'feather_mid', 'feather_high'][i]));
  hang(post, 'standing_leg', 'knee_bead'); hang(thigh, 'thigh'); hang(shin, 'knee_joint', 'shin'); hang(foot, 'foot'); heel.add(parts.foot.clone());
  gltf.scene.removeFromParent();
  return { bird, set };
};
