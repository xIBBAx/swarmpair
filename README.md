# SwarmPair

SwarmPair helps you choose two AI models for a coding task. Pick a main model, choose a helper, and adjust how much work each handles. The workbench compares the pair’s estimated text-token cost with running the main model alone.

![SwarmPair’s connected planning and helper terminals](./public/brand/social-preview.jpg)

## Run locally

Use Node.js 22.12 or later and npm.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. The calculator runs in your browser. It needs no provider accounts or API keys.

## Workbench

- Choose from five main models and thirty preset pairings. Each helper has a suggested job, effort setting, and trade-off.
- Read helper roles in the list or compare their specifications in the table. Adjust the token split, input and output mix, cache hit rate, and DeepSeek pricing tier.
- Open the rate sheet for the December 9, 2026 price snapshot, provider links, and calculation method. Estimates use a fixed token count. Real jobs can use different amounts of tokens on each model.
- Save favorites and custom pairings in the current browser. A preset comparison link includes the two models and workload assumptions. Custom pairings can be shared as a PNG or text summary.
- Open the 3D studio to rotate the pair or inspect either computer. An illustrated CSV example shows how the main AI and helper share a task. The page loads a small still first. The terminal model was authored in Blender and the cutaway was generated using Nano Banana 3 through Google Antigravity.

## Production build

```sh
npm run typecheck
npm run build
npm run preview
```

The static site is built into `dist/`. When building for a hosted site, set `SWARMPAIR_PUBLIC_URL` to the site's full origin to generate absolute social preview image URLs. Comparison links use the origin where the visitor opened the app.

## Browser tests

Install the test browser once with `npx playwright install chromium`, then run `npm test`. The suite checks comparison links in a fresh browser context and covers 3D rotation, reversible camera transitions, and pointer and keyboard focus in the rate sheet.

## Edit the terminal illustration

The Blender scene is scripted in `design/terminals.py`. To regenerate the GLB mesh and transparent WebP still in a working directory, run the following with Blender 5.2.

```sh
blender --background --python-exit-code 1 --python design/terminals.py -- ./terminal-art
```

Add `--portraits` after the output directory to render the individual role illustrations. The website serves the finished artwork from `public/models/`.
