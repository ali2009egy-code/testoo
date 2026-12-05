# vendor

Open-source libraries kept in the repo so the site does not depend on a CDN.
Load them with a plain `<script src="vendor/...">` only on the page that needs them.

| File | Library | Version | Licence | Global |
|---|---|---|---|---|
| `lottie_light.min.js` | [lottie-web](https://github.com/airbnb/lottie-web) (SVG player) | 5.13.0 | MIT | `lottie` |
| `anime.umd.min.js` | [Anime.js](https://github.com/juliangarnier/anime) | 5.0.0 | MIT | `anime` |
| `confetti.browser.js` | [canvas-confetti](https://github.com/catdad/canvas-confetti) | master | ISC | `confetti` |

Already inside `index.html`: PixiJS v8 and GSAP (with all plugins), reachable as `window.__PX` and `window.__gsap`.
Licence texts are in `licenses/`.
