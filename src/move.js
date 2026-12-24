/* How things move, without a picture, so the checks can test it on its own. */
const clamp = (t) => Math.min(1, Math.max(0, t));
export const ease = (t) => t * t * (3 - 2 * t), part = (t, from, to) => ease(clamp((t - from) / (to - from))); // part: 0 before from, 1 after to, soft at both ends

/* A spring that never swings past its goal. It starts from rest, slows down before it stops, follows a goal that moves, and does the same at 30 and at 120 frames a second. */
export const spring = (now, speed, key, goal, stiff, dt) => { const e = Math.exp(-stiff * dt), off = now[key] - goal, v = speed[key] ?? 0, j = (v + stiff * off) * dt; speed[key] = (v - stiff * j) * e; now[key] = goal + (off + j) * e; };

/* One flight, t from 0 to 1: she crouches, leaps, glides, brakes and settles.
   way: how far along the path; air: 0 on her legs, 1 flying; work: how hard the wings beat; squash: below 1 she is pressed down */
export const trip = (t, aloft = false) => { // aloft: she is in the air already when it starts
  const up = aloft ? 1 : part(t, 0.07, 0.19), down = part(t, 0.83, 0.94), landed = clamp((t - 0.93) / 0.07);
  return { way: aloft ? 1 - (1 - clamp(t / 0.94)) ** 1.25 : part(t, 0.06, 0.94), air: up * (1 - down), work: Math.max(aloft ? 0.35 : 1 - part(t, 0.22, 0.46), part(t, 0.7, 0.84)), flare: part(t, 0.7, 0.84) * (1 - down), squash: 1 - (aloft ? 0 : 0.2 * Math.sin(Math.PI * clamp(t / 0.09))) - 0.16 * Math.sin(Math.PI * landed) * (1 - landed) };
};
