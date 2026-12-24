# Nusrat Begum: portfolio

The site at [nusratbegum.dev](https://www.nusratbegum.dev): a small 3D lagoon with one island per project. Pick an island, or scroll, swipe or use the
arrow keys: the flamingo flies there and the island acts out its result. Its button and slider let you try it yourself, while a card shows the project, its real screen, one proven number and its links.

Plain HTML, CSS and JavaScript with [three.js](https://threejs.org), built with Vite.

```
index.html            all the text, the styles, the loading screen, and the plain page that shows when 3D is not available
src/lagoon.js         the scene: light, sky, camera, the opening, the flights, opening and closing an island
src/sea.js            the water, which knows every coast
src/move.js           how things speed up and slow down
src/islands.js        the land, the reef and the small things on each island
src/stories.js        the parts that move: each island acts out its project's proof
src/flamingo.js       the flamingo: her parts, joints and poses
src/kit.js            simple shapes, one mesh per island, the four-step light, and ink turning into colour
public/share.jpg      the picture a shared link shows: the map at 1200 x 630 without buttons; take a new one when the map changes
vercel.json           files with a code in their name never change, so browsers may keep them
src/assets/           the 3D models, screenshots and the Gabarito typeface
scripts/check.mjs     drives the finished build in a real browser
```

```bash
npm install
npm run dev
npm run build && npm run check                  # every check, about three minutes
npm run check 'map phone'                       # one of them
PW_CHROMIUM=/path/to/chromium npm run check     # with your own Chromium
```

Pushing to `main` puts the site live (Vercel). The design rules are in [DESIGN.md](DESIGN.md).

The flamingo follows a [drawing by Shubhangi Kaushal](https://lottiefiles.com/free-animation/flamingo-v2lht2pMje) (Lottie Simple
License, which also covers the model and `src/flamingo.js`). Gabarito is under the [SIL Open Font License](src/assets/Gabarito-OFL.txt).
