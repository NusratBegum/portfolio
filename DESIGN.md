# Design

- **A place, not a diagram.** A lagoon in the south of Thailand:
  limestone cliffs on a clean horizon, clear water in four clean depths, a reef and foam that follow each coast.
- **The loading screen** (`#load` in `index.html`) is a drawing on paper: a compass draws the flamingo and one circle for each project, and a sketch of its
  island appears in it. The percentage is real: the script, the two models and the finished scene are a quarter each, and each quarter draws one project.
  The sketches (`ink-*.webp`) are pictures of the islands in their ink state; take new ones when an island changes.
- **The opening is one shot without a cut.** The paper becomes the lagoon, still in ink. She flies one round over it, each island bursts into colour as she
  passes, the camera follows her, she lands at her desk, the last colour runs out over the sea and the name rises. `wash` and `dry` in `kit.js` do the colouring.
  "Skip intro", or any key, tap or scroll, goes straight to the end. With "reduce motion" on there is none of it.
- **Movement starts softly and stops softly** (`move.js`), and is the same on a slow and on a fast screen. The camera flies along with her. Scrolling carries her:
  faster if you keep going, back if you turn round. Nothing is ever quite still, except with "reduce motion" on.
- **The map is one picture.** Her name in capitals stands on the horizon like letters on a shelf, in one line on a wide screen and two on a
  phone. Her island is in front, the four projects recede behind it. Islands may touch the letters, never hide one.
- **One horizon line, exactly under the name.** The world bends away behind the islands (`bend` in `kit.js`), so the sea ends
  in a line and not in fog. Clouds are half discs on a flat base, like the flamingo's own shapes. Nothing stands behind the greeting.
- **One sun.** Real light from the upper left with cast shadows, in four clean steps (`lit` in `kit.js`), never a glossy or
  photographic surface. Every shape has an ink outline, thicker up close and thinner far away (`ink` and `rind` in `kit.js`). The sky is the only
  gradient, from blue `#86d3f3` down to haze `#fff1e4`; it is a picture of its own (`#sky`) behind the name, and the scene is in front of both.
- **Every island acts out its proof** (`stories.js`) when she lands, and the bar under it hands the visitor the controls, one button and one slider:
  send the 16 orders for 10 crates; move the glucose and read the risk; go through the 21 months of air; shift the data until the alarm goes up.
  The number also stands on the island, on a board or as a chart in the water. Every number is the project's own output, never a guess in between. With "reduce motion" on, the button shows the end straight away.
- **Travel** by click, scroll, swipe or arrow keys, one island per gesture. A card with more to read scrolls first.
- **3D Builds are the main objects.** The flamingo ("Vector flamingo") and the stall, meter, city, lighthouse and desk ("Lagoon
  islands") are real models in millimetres. `design/lagoon/export.mjs` in the Portfolio-New repo turns each into a `.glb`; never edit the `.glb` by hand. The land and
  the small things around them are drawn by `islands.js` with the shapes in `kit.js`, one mesh per island.
- **She is the only flamingo, and she belongs there:** the same ink and the same round shapes as the islands, shorter than the palms.
  She works at a desk on her own island, and her idle kick comes down on the keys. Press her and she jumps. With "reduce motion" on, everything stands still and stops redrawing.
- **Text:** ink `#1c2c66` on sky or white, button `#cf4444`, one typeface, Gabarito (variable, OFL, self-hosted). The greeting
  sits in the sky and says name, job, city and "open to internships". One red button starts the tour.
- **One card per project:** one part of the real screen, cropped until its text is readable, name, one sentence, one proven number, two links, next island.
  Its top edge comes from its island: awning, test strips, temple roof, lighthouse stripes.
- **Neighbours stay in sight** behind an open island. The ones in front dip under the water, and on a phone all of them do.
- **The flamingo's shape** follows the measurements of
  [Shubhangi Kaushal's animation](https://lottiefiles.com/free-animation/flamingo-v2lht2pMje) (Lottie Simple License: free to
  use, changed versions keep the same licence), with thickness added so it can turn and fly. The credit is in "About me".
- **Slow devices** get a softer picture, then fewer shadow updates (`LADDER` in `lagoon.js`). The right step is tried out behind the loading screen, so the opening already runs smoothly.
- **Without 3D** (old browser, blocked script, models that take over ten seconds) the same page is an ordinary, readable list of cards.
- **Accessibility:** WCAG 2.1 AA. Text is at least 4.5:1, measured on the drawn water too. Labels are real links, Escape and the
  browser's Back close a card, and focus returns to the island it came from. `npm run check` tests all of this.
