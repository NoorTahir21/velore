# VELORÉ — The Art of Electric Performance (Homepage Stage 1)

Static luxury electric automotive digital showroom homepage built with **HTML5**, **Tailwind CSS**, **Vanilla JavaScript**, **GSAP + ScrollTrigger**, and **Lenis Smooth Scroll**.

## Project Structure

```text
velore/
├── index.html            # Stage 1 Homepage
├── tailwind.config.js    # VELORÉ design tokens (Obsidian, Graphite, Champagne, Electric Red)
├── package.json          # Tailwind CSS build script
├── css/
│   ├── input.css         # Tailwind source & custom editorial utilities
│   └── styles.css        # Compiled static stylesheet
├── js/
│   ├── main.js           # App entry point
│   ├── animations.js     # GSAP timelines, ScrollTrigger parallax, Lenis, Detail Points dock
│   ├── enquiry.js        # Pre-book Enquiry Modal & Spec Drawer (WhatsApp / Email handoff)
│   ├── configurator.js   # "Make it yours" configurator: OPTIONS (paint, wheels, interior) and state
│   └── navigation.js     # Adaptive header contrast, mobile drawer, placeholder route handling
└── assets/
    └── images/           # Studio automotive photography
```

## Build CSS (Optional — `css/styles.css` is pre-compiled)

```bash
npm run build:css
# or watch during development:
npm run watch:css
```

You can also open `index.html` directly in a browser or serve the directory via any static HTTP server.

## Configuring Pre-Book Contact Details

Open `js/enquiry.js` and edit `VELORE_CONTACT_CONFIG` at the top of the file:

```js
const VELORE_CONTACT_CONFIG = {
  // International format digits only (no +, spaces, or dashes)
  whatsappNumber: "41440000000",
  conciergeEmail: "concierge@velore-automobiles.example",
};
```

> **Note:** Because this is a static frontend experience, submitting the Pre-book Enquiry form prepares a pre-filled WhatsApp or Email message without processing real reservations or payments.

## Future Multi-Page Placeholders (Stage 2)

Navigation and Showroom links include `data-future-route` attributes pointing to planned Stage 2 pages (`showroom.html`, `vision.html`, `contact.html`). In Stage 1, clicking placeholder links displays a brief status notice and scrolls smoothly to the corresponding homepage section.

## Photo sources

Files named `stock-*.jpg` in `assets/images/` are free photos from Pexels (Pexels license: free for commercial use, no attribution required). Badges are hidden by cropping where possible. Original pages:

| File | Pexels photo |
| --- | --- |
| stock-hypercar-concept.jpg | https://www.pexels.com/photo/26614363/ |
| stock-doors-open-black.jpg | https://www.pexels.com/photo/30210184/ |
| stock-white-coupe-studio.jpg | https://www.pexels.com/photo/37519992/ |
| stock-headlight-signature.jpg | https://www.pexels.com/photo/17753501/ |
| stock-charging-port.jpg | https://www.pexels.com/photo/8349487/ |
| stock-silver-surface.jpg | https://www.pexels.com/photo/30473988/ |
| stock-dark-front.jpg | https://www.pexels.com/photo/27968215/ |
| stock-dark-garage.jpg | https://www.pexels.com/photo/4157182/ |
| stock-interior-black.jpg | https://www.pexels.com/photo/29593267/ |
| stock-hood-topdown.jpg | https://www.pexels.com/photo/32726112/ |

## Hero 3D car

The hero car is a real-time 3D model rendered with Three.js (`js/car3d.js`); the scroll choreography that drives it lives in `js/hero.js`.

- **Run it from a local server.** The car is an ES module and loads a model file, which browsers block on `file://`. From this folder run `python -m http.server 8080` and open http://localhost:8080 (or use VS Code's Live Server).
- **Model:** `assets/models/carconcept/` — "CarConcept" by Eric Chadwick (Darmstadt Graphics Group), based on a CC0 model by Unity Fan. License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (credit is in the footer; keep it). Source: https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept. Paint, interior and tyres are recoloured in code; its plate and steering-hub logos are hidden.
- **Tuning:** door hinge and opening angle (`HINGE`, `DOOR_LIFT`, `DOOR_OUT`), framing (`frame()`), and the four dark "Detail points" camera angles (`SHOTS`) are at the top of `js/car3d.js`. Scroll timings are the `T` table in `js/hero.js`.
- **Configurator:** `js/configurator.js` renders stills of the same 3D car through `renderStill()` in `js/car3d.js` (camera angles in `STILLS`). To add a paint, wheel or interior, add an entry to `OPTIONS`: display name, swatch colour, and the model materials to recolour. The model has one wheel design, so wheel options change finish (rims and calipers), not spokes. Its stills are lit by `assets/env/studio_small_09_1k.hdr` ("Studio Small 09", Poly Haven, CC0) and use a long lens; the hero keeps its own lighting.
- **Fallback:** if WebGL or the model fails, the hero shows `assets/images/hero-velore-profile.jpg` instead.
- **Size:** the model is about 11 MB. Compressing it (for example with gltf-transform + meshopt) would cut load time substantially.

## Fonts

- Headings: **Orbitron** 700 (Google Fonts, OFL).
- Everything else: **Space Mono** (Google Fonts, OFL).
