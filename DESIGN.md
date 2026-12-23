# Design

- **A place, not a diagram.** A lagoon in the south of Thailand:
  limestone cliffs on a clean horizon, clear water in four clean depths, a reef and foam that follow each coast.
- **The opening is one picture.** On a wide screen the camera is low, her island is in front, the four projects recede behind it, and
  she stands in the gap between the two names. On a phone the name comes first and the islands are laid out below it.
- **One horizon line, just under the greeting.** The world bends away behind the islands (`bend` in `kit.js`), so the sea ends
  in a line and not in fog. Clouds are half discs on a flat base, like the flamingo's own shapes. Nothing stands behind the greeting.
- **One sun.** Real light from the upper left with cast shadows, in four clean steps (`lit` in `kit.js`), never a glossy or
  photographic surface. Ink lines mark the edges, thicker up close and thinner far away (`ink` in `kit.js`). The sky is the only
  gradient, from blue `#86d3f3` down to haze `#fff1e4`; it is a picture of its own (`#sky`) so she can stand in front of her name.
- **Every island acts out its proof** (`stories.js`) when she lands, and a button in the card plays it again: 16 orders race for 10
  crates; 8 measurements swing the needle to 72%; the haze follows 21 real monthly averages; the buoys drift until the red one
  raises the alarm. Every number is real. With "reduce motion" on, the button shows the end straight away.
- **Travel** by click, scroll, swipe or arrow keys, one island per gesture. A card with more to read scrolls first.
- **3D Builds are the main objects.** The flamingo ("Vector flamingo") and the stall, meter, city, lighthouse and desk ("Lagoon
  islands") are real models in millimetres. `design/lagoon/export.mjs` in the Portfolio-New repo turns each into a `.glb`; never edit the `.glb` by hand. The land and
  the small things around them are drawn by `islands.js` with the shapes in `kit.js`, one mesh per island.
- **The tall pink one is the flamingo.** Other pinks stay small, so the eye finds her first. She works at a desk on her own
  island, and her idle kick comes down on the keys. With "reduce motion" on, everything stands still and stops redrawing.
- **Text:** ink `#1c2c66` on sky or white, button `#cf4444`, one typeface, Gabarito (variable, OFL, self-hosted). The greeting
  sits in the sky and says name, job, city and "open to internships". One red button starts the tour.
- **One card per project:** one part of the real screen, cropped until its text is readable, name, one sentence, one proven number, its story, two links, next island.
- **Neighbours stay in sight** behind an open island. The ones in front dip under the water, and on a phone all of them do.
- **The flamingo's shape** follows the measurements of
  [Shubhangi Kaushal's animation](https://lottiefiles.com/free-animation/flamingo-v2lht2pMje) (Lottie Simple License: free to
  use, changed versions keep the same licence), with thickness added so it can turn and fly. The credit is in "About me".
- **Slow devices** get a softer picture in small steps, then fewer shadow updates (`LADDER` in `lagoon.js`), never one big drop.
- **Without 3D** (old browser, blocked script, models that take over ten seconds) the same page is an ordinary, readable list of cards.
- **Accessibility:** WCAG 2.1 AA. Text is at least 4.5:1, measured on the drawn water too. Labels are real links, Escape and the
  browser's Back close a card, and focus returns to the island it came from. `npm run check` tests all of this.
