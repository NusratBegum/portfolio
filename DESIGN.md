# Design

- **A place, not a diagram.** A lagoon in the south of Thailand:
  limestone cliffs on a clean horizon, clear water in four clean depths, a reef and foam that follow each coast.
- **One horizon line, just under the greeting.** The world bends away behind the islands (`bend` in `kit.js`), so the sea ends
  in a line and not in fog. Clouds are half discs on a flat base, like the flamingo's own shapes. Nothing stands behind the greeting.
- **One sun.** Real light from the upper left with cast shadows, in four clean steps (`lit` in `kit.js`), never a glossy or
  photographic surface. Thin ink lines mark the edges. The sky is the only gradient,
  from blue `#aee0f3` down to haze `#ffeee4`.
- **Every island tells its project's story**, and the card says where to look: 16 paper order boats race for 10 crates;
  8 markers lead to the meter; the white station stands in for the script; the buoys drift and the red one is the alarm.
- **3D Builds are the main objects.** The flamingo ("Vector flamingo") and the stall, meter, city, lighthouse and desk ("Lagoon
  islands") are real models in millimetres. `design/lagoon/export.mjs` in the Portfolio-New repo turns each into a `.glb`; never edit the `.glb` by hand. The land and
  the small things around them are drawn by `islands.js` with the shapes in `kit.js`, one mesh per island.
- **The tall pink one is the flamingo.** Other pinks stay small, so the eye finds her first. She works at a desk on her own
  island, and her idle kick comes down on the keys. With "reduce motion" on, everything stands still and stops redrawing.
- **Text:** ink `#1c2c66` on sky or white, button `#cf4444`, one typeface, Gabarito (variable, OFL, self-hosted). The greeting
  sits in the sky, top left on a wide screen and centred on a phone, and says name, job, city and "open to internships".
- **One card per project:** one part of the real screen, cropped until its text is readable, name, one sentence, one proven number, where to look, two links, next island.
- **Neighbours stay in sight** behind an open island. The ones in front dip under the water, and on a phone all of them do.
- **The flamingo's shape** follows the measurements of
  [Shubhangi Kaushal's animation](https://lottiefiles.com/free-animation/flamingo-v2lht2pMje) (Lottie Simple License: free to
  use, changed versions keep the same licence), with thickness added so it can turn and fly. The credit is in "About me".
- **Slow devices** get a softer picture in small steps, then fewer shadow updates (`LADDER` in `lagoon.js`), never one big drop.
- **Without 3D** (old browser, blocked script, models that take over ten seconds) the same page is an ordinary, readable list of cards.
- **Accessibility:** WCAG 2.1 AA. Text is at least 4.5:1, measured on the drawn water too. Labels are real links, Escape and the
  browser's Back close a card, and focus returns to the island it came from. `npm run check` tests all of this.
