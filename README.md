# 🟩 Digital Rain Canvas

[![Live Demo: Enter](./images/demo-badge.svg)](https://dziamid-harbatsevich.github.io/digital-rain-canvas)
[![npm version](./images/npm-badge.svg)](https://www.npmjs.com/package/digital-rain-canvas)
[![License: MIT](./images/license-badge.svg)](LICENSE)
[![Dependencies: 0](./images/deps-badge.svg)](#-features)
[![TypeScript: Included](./images/ts-badge.svg)](#-headless-api-reference)

> *"Inspired by the iconic digital rain aesthetic from [The Matrix](https://en.wikipedia.org/wiki/The_Matrix_(franchise))."*

[**Live Demo**](https://dziamid-harbatsevich.github.io/digital-rain-canvas) · [**npm Package**](https://www.npmjs.com/package/digital-rain-canvas) · [**Quick Start**](#-quick-start) · [**API Reference**](#-headless-api-reference) · [**Controls**](#%EF%B8%8F-interactive-controls--shortcuts) · [**Architecture**](#-architecture-of-the-simulation)

An interactive, zero-dependency **Digital Rain Simulation Engine** (`createDigitalRain`) and full-screen web showcase built with pure HTML5 Canvas, modern CSS, and native browser ES modules. No frameworks. No bundlers. Just raw code cascading through the void.

---

## ✨ Features

* **🔒 Stateful Glyph Memory:** Once a symbol materializes in a cell, it stays locked in place while decaying smoothly into darkness. A cell only mutates into a new random Katakana or alphanumeric glyph *after* it has completely faded out—preventing overlapping streams from scrambling active trails.
* **⚡ Organic Glitch & Mutation:** Driven by a skewed cubic probability curve (`Math.random()³`), most glyphs hold steady in the stream while a select few flicker rapidly like unstable anomalies in the code.
* **🌌 Parallax Depth & Luminance:** Streams fall across the viewport at independent velocities (`0.55×` to `1.45×`). Foreground code burns bright phosphor green, while slower background streams recede into the shadows.
* **🚀 Hardware-Accelerated Engine:** Backed by contiguous `TypedArray` buffers (Structure-of-Arrays), an offscreen GPU glyph sprite atlas with CJK monospace fallbacks, opaque `{ alpha: false }` compositing, and axis-culled spatial math for high-FPS performance even on 4K displays.
* **🔋 Adaptive Power & Battery Efficiency:** Automatically caps mobile `devicePixelRatio` (`1.5×`), paces idle mobile frames at `30 FPS` while unlocking full `60–120 FPS` during touch/ripple interactions, and scales down automatically when `Save-Data` or low battery (`≤ 20%`) is detected.
* **🧩 Headless Engine API (`createDigitalRain`):** Decoupled from the demo HUD with full TypeScript declarations (`js/engine.d.ts` and `js/config.d.ts`)—mount onto any `<canvas>` in vanilla JS, React, Vue, Svelte, or browser extensions.
* **⏸️ Standby / Opt-Out Mode:** Prefer a static screen or running on constrained hardware? Toggle **Effect → Disable (Off)** to tear down the canvas, disconnect observers/listeners via `AbortController`, and persist your opt-out in `localStorage`—ensuring zero simulation modules or assets are downloaded on future visits until you click **Activate Digital Rain**.
* **🖐️ Tactile Pointer & Touch Physics:**
  * **Radial Spotlight & Repulsion:** Moving your cursor or finger illuminates nearby glyphs with a smooth quadratic falloff and gently parts the code outward.
  * **Shockwave Ripples:** Clicking or tapping sends an expanding kinetic ring across the grid, displacing and flashing symbols in its path.
  * **Overdrive (`2×`):** Holding down click or touch doubles the stream velocity.
* **🎛️ Persistent HUD Console:** Pointer-safe, glassmorphic overlays (`About`, `Controls`, `Privacy`, `Reset`) that save your custom preferences locally in `localStorage` across sessions—with a one-click **Defaults → Restore** option to wipe saved settings.
* **📊 Live Telemetry & Snapshot (`1200×630`):** Toggle a live **FPS / frame-time / cell-count** HUD readout or export a clean, center-cropped Open Graph preview image (`og-preview.png`) directly from **Controls**.
* **📱 Adaptive & Accessible:** Automatically shifts to `Dense (12px)` on mobile viewports (`≤ 600px`), respects OS `prefers-reduced-motion`, `<noscript>`, and safe-area notches, and supports full keyboard navigation.

---

## 🚀 Quick Start

### 1. Install via npm (Headless Engine)

Install the package from npm:

```bash
npm install digital-rain-canvas
```

Import `createDigitalRain` (and optional presets/constants from `digital-rain-canvas/config`) and mount onto any `<canvas>` element:

```javascript
import { createDigitalRain } from 'digital-rain-canvas';
import { CONFIG, THEMES, SPEED_PRESETS, DENSITY_PRESETS } from 'digital-rain-canvas/config';

const canvas = document.getElementById('rain-canvas');

const rain = createDigitalRain(canvas, {
  theme: THEMES[0], // 'Classic'
  speed: SPEED_PRESETS[0].value, // 5.4 ('1x')
  density: DENSITY_PRESETS[0].size, // 14 ('Normal (14px)')
  backgroundColor: '#000000',
  config: {
    ...CONFIG,
    fadeSpeed: 0.22,
    rippleSpeed: 140
  },
  onStats: ({ fps, frameTimeMs, cellCount }) => {
    console.log(`${fps} FPS · ${frameTimeMs} ms · ${cellCount} cells`);
  }
});

// Control playback or update parameters at runtime
// rain.setTheme('Cyber');
// rain.togglePause();
// rain.destroy();
```

### 2. Running Locally (Interactive Demo)

Because native ES modules require HTTP/HTTPS (`file://` is blocked by browser CORS policy), spin up any lightweight local server in the project root:

```bash
# Node.js
npx serve

# Python 3
python3 -m http.server 8000

# PHP
php -S localhost:8000
```

Then open `http://localhost:3000` (or `http://localhost:8000`) in your browser.

### 3. Using the Headless Engine Directly (No Bundler)

Import `createDigitalRain` directly from `./js/engine.js` via native ES modules:

```html
<canvas id="rain-canvas" style="width: 100%; height: 400px; display: block;"></canvas>

<script type="module">
  import { createDigitalRain } from './js/engine.js';

  const canvas = document.getElementById('rain-canvas');

  const rain = createDigitalRain(canvas, {
    theme: 'Classic',
    speed: 5.4,
    density: 14,
    backgroundColor: '#000000',
    config: {
      fadeSpeed: 0.22,
      rippleSpeed: 140
    },
    onStats: ({ fps, frameTimeMs, cellCount }) => {
      console.log(`${fps} FPS · ${frameTimeMs} ms · ${cellCount} cells`);
    }
  });

  // Control playback or update parameters at runtime
  // rain.setTheme('Cyber');
  // rain.togglePause();
  // rain.destroy();
</script>
```

---

## 🧩 Headless API Reference

### `createDigitalRain(canvas, options?)`

Creates and starts a digital rain simulation instance bound to `canvas`, returning a `DigitalRainEngine` controller.

#### `DigitalRainOptions`

| Option | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `theme` | `string \| RainTheme` | `'Classic'` | Built-in theme name (`'Classic'`, `'Cyber'`, `'Amber'`, `'Crimson'`) or a custom `RainTheme` object (`{ name, trail, head, hover }` with `[r, g, b]` tuples). |
| `speed` | `number` | `5.4` | Base fall velocity multiplier in rows per second. |
| `density` | `number` | `14` | Glyph cell size in CSS pixels (`10` = Ultra, `12` = Dense, `14` = Normal, `18` = Large, `22` = XLarge). |
| `paused` | `boolean` | `false`* | Initial paused state. *Defaults to `true` when `respectReducedMotion` is enabled and the user prefers reduced motion. |
| `interactive` | `boolean` | `true` | Enables pointer hover repulsion, press acceleration, and click/tap shockwave ripples. |
| `pointerTarget` | `EventTarget` | `canvas` | Event target used to listen for `pointerdown`, `pointermove`, and `pointerleave` events. |
| `pauseOffscreen` | `boolean` | `true` | Pauses the `requestAnimationFrame` loop while `canvas` is outside the viewport via `IntersectionObserver`. |
| `respectReducedMotion` | `boolean` | `true` | Starts paused if `(prefers-reduced-motion: reduce)` matches and `paused` is not explicitly set. |
| `backgroundColor` | `string` | `'#000000'` | CSS background fill color rendered behind the glyph grid. |
| `config` | `Partial<RainConfig>` | `{}` | Per-instance simulation physics and character set overrides (see `RainConfig` below). |
| `onStats` | `(stats: RainStats) => void` | `undefined` | Callback invoked every `0.5s` with `{ fps, frameTimeMs, cellCount }`. |
| `onPauseChange` | `(isPaused: boolean) => void` | `undefined` | Callback invoked whenever `setPaused()` or `togglePause()` changes the paused state. |

#### `RainConfig` Overrides (`options.config`)

| Property | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `fadeSpeed` | `number` | `0.22` | Alpha decay per second (`0.22` yields ~4.5s full trail decay). |
| `minColSpeed` | `number` | `0.55` | Minimum per-column random speed multiplier. |
| `speedRange` | `number` | `0.9` | Random speed spread added to `minColSpeed` (default max = `1.45x`). |
| `rippleSpeed` | `number` | `140` | Expansion speed of click/tap shockwave rings in CSS pixels per second. |
| `minVisibleAlpha` | `number` | `0.015` | Minimum cell alpha threshold below which glyphs are skipped during rendering. |
| `chars` | `string` | Katakana + Alphanumeric | Character pool string sampled for falling glyphs and mutations. |

#### `DigitalRainEngine` Methods

| Method | Signature | Description |
| :--- | :--- | :--- |
| `setTheme` | `(nextTheme: string \| RainTheme) => void` | Switches the active color palette and rebuilds the offscreen glyph atlas on the next frame. |
| `setSpeed` | `(nextSpeed: number) => void` | Updates the active fall speed multiplier. |
| `setDensity` | `(nextDensity: number) => void` | Updates glyph font size in CSS pixels and recalculates the column/row grid. |
| `setBackgroundColor` | `(nextColor: string) => void` | Updates the canvas background fill color at runtime. |
| `setPaused` | `(nextPaused: boolean) => void` | Sets the manual pause state and triggers `onPauseChange` if changed. |
| `togglePause` | `() => boolean` | Toggles playback and returns the new `paused` boolean. |
| `reset` | `() => void` | Unpauses playback, clears active ripples, centers pointer coordinates, and re-initializes all columns. |
| `snapshot` | `() => void` | Renders a fresh frame and downloads a centered `1200×630` PNG (`og-preview.png`). |
| `getState` | `() => RainState` | Returns `{ theme, speed, density, paused, visible, cellCount }`. |
| `destroy` | `() => void` | Aborts the internal `AbortController`, canceling `requestAnimationFrame`, disconnecting observers, and removing all event listeners. |

#### Subpath Export: `digital-rain-canvas/config`

Import built-in presets, themes, and default physics constants directly from `digital-rain-canvas/config` (or `./js/config.js`):

```javascript
import { CONFIG, THEMES, SPEED_PRESETS, DENSITY_PRESETS } from 'digital-rain-canvas/config';
```

| Export | Type | Description |
| :--- | :--- | :--- |
| `CONFIG` | `RainConfig` | Default simulation constants (`fadeSpeed`, `minColSpeed`, `speedRange`, `rippleSpeed`, `minVisibleAlpha`, and `chars`). |
| `THEMES` | `RainTheme[]` | Built-in color palettes (`Classic`, `Cyber`, `Amber`, `Crimson`), each defining `name`, `trail`, `head`, and `hover` `[r, g, b]` tuples. |
| `SPEED_PRESETS` | `Array<{ label: string, value: number }>` | Built-in speed presets (`1x` = `5.4`, `1.5x` = `8.1`, `2x` = `10.8`, `0.5x` = `2.7`). |
| `DENSITY_PRESETS` | `Array<{ label: string, size: number }>` | Built-in cell size presets (`Normal (14px)`, `Dense (12px)`, `Ultra (10px)`, `Large (18px)`, `XLarge (22px)`). |

---

## 🕹️ Interactive Controls & Shortcuts

| Signal / Input | System Response |
| :--- | :--- |
| **Move Cursor / Drag** | Illuminate and radially repel glyphs around the pointer |
| **Click / Tap** | Detonate an expanding shockwave ripple across the grid (and close open panels) |
| **Hold Click / Touch** | Accelerate fall velocity (`2×` boost) |
| **`Space`** | Pause or resume the simulation |
| **`Esc`** | Dismiss any active HUD panel and focus the `<canvas>` directly so `Space` controls playback immediately |
| **Controls → Speed** | Cycle stream velocity (`1x`, `1.5x`, `2x`, `0.5x`) |
| **Controls → Density** | Adjust glyph resolution (`14px`, `12px`, `10px`, `18px`, `22px`) |
| **Controls → Theme** | Shift spectrum (`Classic`, `Cyber`, `Amber`, `Crimson`) |
| **Controls → Playback** | Toggle simulation pause / resume |
| **Controls → Snapshot** | Export a clean `1200×630` PNG frame (`og-preview.png`) |
| **Controls → Stats** | Toggle live `FPS · ms · cells` telemetry readout |
| **Controls → Defaults** | Restore initial OS/viewport defaults and clear `localStorage` |
| **Controls → Effect** | Shut down the simulation engine and switch to zero-asset Standby Mode (`Disable (Off)`) |
| **Reset** | Purge the buffer, unpause if paused, and seed a new cascade |

---

## 🧬 Architecture of the Simulation

Written in clean, modular vanilla JavaScript (`<script type="module">`) with zero external dependencies:

```text
├── index.html                  # Semantic HTML5 shell, Open Graph meta tags, HUD panels & standby fallback
├── package.json                # npm package metadata, ESM exports, and TypeScript definitions entry
├── icon.svg                    # Scalable vector favicon (plus favicon.ico & apple-touch-icon.png)
├── images/
│   ├── demo-badge.svg          # Self-hosted Live Demo badge
│   ├── npm-badge.svg           # Self-hosted npm version badge
│   ├── license-badge.svg       # Self-hosted MIT License badge
│   ├── deps-badge.svg          # Self-hosted Zero Dependencies badge
│   ├── ts-badge.svg            # Self-hosted TypeScript Included badge
│   ├── standby.svg             # Standby emblem for static fallback view
│   ├── power-off.svg           # Standby status & disable action icon
│   ├── power-on.svg            # Re-enable simulation action icon
│   └── glyph.svg               # Glowing Katakana "ネ" glyph icon
├── css/
│   └── style.css               # Full-bleed canvas layout, glassmorphic HUD, fallback & mobile rules
├── js/
│   ├── app.js                  # Lightweight zero-import gatekeeper & dynamic engine loader
│   ├── engine.js               # Main orchestrator, AbortController lifecycle, ResizeObserver & loop
│   ├── engine.d.ts             # TypeScript interfaces and function declarations for createDigitalRain
│   ├── config.js               # Physics constants, Katakana/Latin glyph set, presets & themes
│   ├── config.d.ts             # TypeScript declarations for CONFIG, THEMES, and presets
│   ├── cell.js                 # TypedArray Structure-of-Arrays grid state & glitch timers
│   ├── simulation.js           # Viewport sizing, column velocities, drop physics & grid state
│   ├── pointer.js              # Unified pointer tracking & expanding shockwave ripples
│   ├── renderer.js             # Offscreen GPU glyph atlas, depth shading & repulsion math
│   ├── power.js                # Battery API, Save-Data detection, DPR caps & FPS pacing
│   ├── snapshot.js             # 1200×630 center-cropped PNG exporter & OG meta URL sync
│   └── hud.js                  # HUD panels, localStorage persistence, stats & shortcuts
└── .github/
    └── workflows/
        ├── pages.yml           # Automated zero-config deployment to GitHub Pages
        └── publish.yml         # Automated npm package publishing with provenance on version tags
```

---

## 📡 GitHub Pages Deployment

This repository includes `.github/workflows/pages.yml` for automated static deployment:

1. Push your code to the `main` branch.
2. Open your repository **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. *(Optional)* Open **Controls → Snapshot** on the live site to download `og-preview.png`, commit it to your root directory, and verify the `og:url` and `og:image` meta tags in `index.html`.

---

## 📜 License

Licensed under the [MIT License](LICENSE).
