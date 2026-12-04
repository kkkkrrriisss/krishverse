# KrishVerse

A concept preview of Krish P's portfolio site - Signal × Orbit direction.

## Structure

- `index.html` - Home
- `work.html` - the full project map, grouped by capability
- `about.html` - story + timeline
- `capabilities.html` - Understand → Build → Optimize → Grow
- `contact.html` - contact
- `css/style.css` - design system (tokens, components, both themes)
- `js/main.js` - neural-network background, sliders, reveal-on-scroll, magnetic buttons, theme toggle
- `js/fx.js` - site-wide effects: comet cursor, warp page transitions, and the hidden constellation (type "krish" anywhere, or click the logo five times on Home)
- `js/home.js` - Home: the stats orbiting a small KrishVerse, and the "Launch a campaign" mini-game
- `js/orbit.js` - Work page solar system (categories as planets, projects as moons). Clicking a moon opens its mission brief. Optional fields on a project in `js/main.js` fill the brief out: `brief`, `result`, and `before` / `after` image paths for a before/after slider
- `js/about.js` - About: the timeline as a flight path the ship flies as you scroll (the "Currently orbiting" card is plain HTML in `about.html`)
- `js/capabilities.js` - Capabilities: a signal down the throughline, and related tools sparking across phases (the tool groups live at the top of the file)
- `js/contact.js` - Contact: the "send a transmission" form. Set `FORMSPREE_ID` at the top of the file to send messages through Formspree; while it is empty the form opens the visitor's mail app instead
- `js/playground.js` - Home page physics playground (uses Matter.js from cdnjs)
- `js/hero.js` - Home hero: the KrishVerse planet inside a turning network shell, with an opening sequence (network draws in, star rises, eclipse, title reveal) and interaction (drag to spin, pointer-reactive nodes, click pulses)
- `js/planet.js` - the KrishVerse planet, a WebGL gas giant: the footer horizon (falls back to the CSS `.footer-horizon` without WebGL) and, via `window.KVPlanet`, the centre of the Work page solar system
- `assets/fonts/` - Bricolage Grotesque, Instrument Serif (italic), Instrument Sans
- `assets/favicon.svg` - brand mark

## Local preview

```bash
powershell -File serve.ps1
```

Then open `http://localhost:8934/`.

No build step or dependencies - plain HTML/CSS/JS.
