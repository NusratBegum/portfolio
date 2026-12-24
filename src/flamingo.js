import * as THREE from 'three';
import { drawn, lit } from './kit.js';

/* The flamingo is the 3D Build in flamingo.glb (made with export.mjs): every shape, angle and pink in it is measured from "Flamingo"
   by Shubhangi Kaushal (https://lottiefiles.com/free-animation/flamingo-v2lht2pMje), then given thickness so it can turn and fly.
   Like the original, the model and this file are shared under the Lottie Simple License: https://lottiefiles.com/page/license */

const { PI, sin, cos } = Math, mix = (a, b, t) => a + (b - a) * t;

const paints = {}, paint = (color) => (paints[color] ??= lit({ color })), pinks = {}, pink = (color) => (pinks[color] ??= lit({ color, defines: { TOON: '', BRIGHT: '' } })); // she is in colour from the start, also while the lagoon is still a drawing
/* a 3D Build, standing in the lagoon's own light and ink: its parts by name */
export const dress = (gltf, plain = /^$/, paint_ = paint) => { const parts = {}; gltf.scene.updateMatrixWorld(true); gltf.scene.traverse((o) => { if (o.isMesh) { o.material = paint_(o.material.name); o.castShadow = o.receiveShadow = true; parts[o.name] = o; } }); for (const o of Object.values(parts)) if (!plain.test(o.name)) o.add(drawn(o.geometry)); return parts; };

/* A curve drawn with a compass: [radius, angle] arcs one after another, each starting where and how the last one ended */
const arcs = (heading, list) => { const at = [new THREE.Vector3()]; for (const [r, turn] of list) for (let i = 0, n = 14; i < n; i++) { heading += turn / n / 2; at.push(at.at(-1).clone().add(new THREE.Vector3(Math.cos(heading), Math.sin(heading), 0).multiplyScalar(r * Math.abs(turn) / n))); heading += turn / n / 2; } return at; };
const tube = (points, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), points.length * 2, r, 14);

/* A flat piece with round corners, laid in the plane of a wing: x along her body, z out to the side */
const slab = (outline, thick) => new THREE.ExtrudeGeometry(new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, z))), { depth: thick, bevelEnabled: false, curveSegments: 6 }).rotateX(PI / 2).translate(0, thick / 2, 0);
const blade = (long, wide) => { const o = [], n = 9; for (let i = 0; i <= n; i++) { const a = -PI / 2 + (i / n) * PI; o.push([sin(a) * wide / 2, long - wide / 2 + cos(a) * wide / 2]); } return [[-wide * 0.3, 0], ...o, [wide * 0.3, 0]]; }; // a feather: narrow where it grows, round at the tip

/* set({ fly, look, flap, ... }) moves it. fly 0 stands and 1 flies; flap lifts the arms and tip the feathers at their ends; look 0 looks back over its body as in the drawing, 1 looks ahead.
   The drawing's bird is 3830 units tall and mostly leg and neck. Here she is a character among small houses: short legs, a neck of two arcs, a big head. */
export const makeFlamingo = (gltf) => {
  const bird = new THREE.Group(), art = new THREE.Group(); art.rotation.y = -PI / 2; art.scale.setScalar(1 / 760); bird.add(art); // drawn facing right, in the drawing's own units
  gltf.scene.scale.setScalar(3830 / 340); art.add(gltf.scene); const parts = dress(gltf, /^(white|pupil|neck|standing|thigh|shin|foot|knee)/, pink); // the model is 340 mm tall, the drawing 3830 units
  const LEG = 1766, SHORT = 980, X = (x) => x - 2657, Y = (y) => 4755 - y;
  const group = (to, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); to.add(g); return g; }, hang = (to, ...names) => { for (const n of names) to.attach(parts[n]); };
  const limb = (to, geo, color, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, pink(color)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; m.add(drawn(geo, 0)); to.add(m); return m; }, bar = (len, r = 52) => new THREE.CapsuleGeometry(r, len, 4, 12).translate(0, -len / 2, 0), ball = (r) => new THREE.SphereGeometry(r, 18, 12);

  const torso = group(art), body = group(torso);
  const tail = [5, 35, 65].map((a, i) => ({ g: group(torso, X(2136), Y(2606), (i - 1) * 46), a }));
  const wings = [-1, 1].map((side) => ({ side, g: group(torso, X(2744), Y(2663), side * 206) }));
  /* the wings she flies with unfold from under the folded ones: an arm, and a fan of dark feathers that bends after it */
  const sails = [-1, 1].map((side) => { const arm = group(torso, X(2744) + 40, Y(2663) + 40, side * 190), hand = group(arm, 0, 0, side * 760); arm.scale.z = 1; return { side, arm, hand }; });
  const bow = arcs(0.15, [[300, 2.2], [420, -1.05]]), top = bow.at(-1);
  const neck = group(torso, X(2832), Y(2640)), joint = group(neck, 0, 1425), head = group(joint), eye = group(head, -50, 227), pupils = [-1, 1].map(() => group(eye, 30));
  const post = group(torso, 0, Y(2989), 70), heel = group(post, 0, -SHORT);
  const thigh = group(torso, X(2487), Y(2989), -70), shin = group(thigh, 0, -200), foot = group(shin, 0, -760);

  const set = ({ fly = 0, look = 0, flap = 0, tip = 0, kick = 0, flutter = 0, fan = 0, blink = 0, gaze = [0, 0] }) => {
    const on = 1 - fly, rad = PI / 180, lean = fly * 52 * rad;
    neck.rotation.z = -lean; head.rotation.set(0, PI * look, 0); head.rotation.order = 'ZYX'; head.rotation.z = lean;
    wings.forEach(({ g }) => { g.rotation.z = -flutter * 25 * rad * on; });
    sails.forEach(({ side, arm, hand }) => { arm.visible = fly > 0.02; arm.scale.setScalar(0.25 + 0.75 * fly); arm.rotation.set(-side * (flap + 0.1), side * (1 - fly) * 1.2, 0); hand.rotation.set(-side * tip, side * (0.12 + (1 - fly) * 0.9), 0); });
    tail.forEach(({ g, a }, i) => { g.rotation.z = -mix(a + 30 * fan * (1 - i), 12 + i * 9, fly) * rad; });
    const t = mix(-34, -16, kick), s = mix(80, 48, kick); // the drawing's lazy kick
    thigh.rotation.z = mix(t, -78, fly) * rad; shin.rotation.z = mix(s - t, 0, fly) * rad; foot.rotation.z = -shin.rotation.z * on - thigh.rotation.z * on;
    post.rotation.z = -80 * rad * fly; heel.visible = fly > 0.05;
    eye.scale.y = 1 - 0.8 * blink; for (const p of pupils) { p.position.x = 30 * (1 - Math.abs(gaze[0])) + gaze[0] * 46; p.position.y = gaze[1] * 40; }
  };
  set({}); bird.updateMatrixWorld(true); // the model is saved in the drawing's pose, so each part joins its pivot in that pose
  hang(body, 'body'); hang(head, 'head', 'beak', 'eye_front', 'eye_back'); hang(eye, 'white_front', 'white_back'); pupils.forEach((g, i) => hang(g, ['pupil_back', 'pupil_front'][i]));
  wings.forEach(({ g }, i) => hang(g, ['wing_back', 'wing_front'][i])); tail.forEach(({ g }, i) => hang(g, ['feather_low', 'feather_mid', 'feather_high'][i]));
  gltf.scene.removeFromParent();
  /* then the new proportions */
  torso.position.y = SHORT - LEG; neck.position.y -= 130; neck.position.x -= 40; joint.position.copy(top); joint.scale.setScalar(1.45);
  limb(neck, tube([new THREE.Vector3(-90, -60, 0), ...bow, top.clone().add(new THREE.Vector3(0, 130, 0))], 92), '#ff9393');
  limb(post, bar(SHORT), '#cf4444'); limb(post, ball(105), '#e2565f', 0, -SHORT * 0.45); limb(thigh, bar(200), '#cf4444'); limb(shin, ball(105), '#e2565f'); limb(shin, bar(760), '#cf4444');
  for (const { side, arm, hand } of sails) { const out = (list) => list.map(([x, z]) => [x, z * side]);
    limb(arm, slab(out([[250, -120], [290, 200], [270, 500], [215, 800], [60, 850], [-240, 800], [-330, 640], [-300, 560], [-400, 420], [-370, 330], [-450, 190], [-400, 60], [-430, -120]]), 70), '#ff9393'); limb(arm, slab(out([[215, -60], [240, 260], [190, 700], [20, 700], [-60, 420], [-110, -60]]), 96), '#e2565f');
    for (let i = 0; i < 6; i++) { const f = limb(hand, slab(out(blade(900 - i * 62, 190)), 56 - i * 3), i < 5 ? '#2d2a2b' : '#ff9393', 150 - i * 62, -i * 7, 0); f.rotation.y = -side * (0.02 + i * 0.235); }
  }
  for (const g of [foot, heel]) limb(g, new THREE.SphereGeometry(150, 16, 8, 0, 2 * PI, 0, PI / 2).scale(1.35, 0.55, 0.95).translate(70, -20, 0), '#cf4444');
  return { bird, set, tall: (SHORT + Y(2640) - LEG - 130 + top.y + 620) / 760 };
};
