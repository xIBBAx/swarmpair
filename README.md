# SwarmPair

Choose a main AI and a helper, try a handoff, and estimate how the cost changes when you move work between them. The workbench runs in the browser without provider accounts or model calls.

![SwarmPair’s connected planning and helper terminals](./public/brand/social-preview.jpg)

## Run locally

Use Node.js 22.12 or later and npm.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. For a production build, run `npm run build` followed by `npm run preview`. The build writes static files to `dist/`. Set `SWARMPAIR_PUBLIC_URL` to a site's full origin at build time to give social preview images an absolute URL.

## Using the workbench

- Select **Take a walkthrough** to work through one task at a time. Try a handoff, choose the models and review points, then bring your example into the starter prompt. Jump between steps or leave with your choices intact. [Open the local walkthrough](http://127.0.0.1:5173/#walkthrough).
- Try one of three local examples. The main AI plans, the helper carries out the agreed work, and the brass checkpoint lets you approve or change direction. **Watch through** plays an example. Only an explicit click marks it reviewed. Reduced motion shows the outcome immediately and offers **Review steps**.
- Compare five main models and 30 preset pairs. Each helper’s **Details & setup** opens in place with strengths, trade-offs and starter configurations for OpenCode or Claude Code. Configure the provider and model IDs supported by your own tool.
- Move the slider from helper only to main only. The reference estimate holds the total text budget constant, weights each model’s read, cached-read and write prices, then allocates the budget between them. The reference snapshot is dated December 9, 2026. A million tokens is roughly 750,000 English words. The 10-page example assumes 7,500 words across all reads and writes.
- Open the workload calculator to change the reading mix, cached fraction or word count. DeepSeek comparisons also offer peak and off-peak rates. The rate sheet links to provider conditions.
- Save a pair, set a checkpoint preference or add a custom helper in this browser. A preset comparison link restores the selected pair, split and workload. A custom helper can be shared as a text estimate or a card. Both share and poll cards export at 2400 × 1350 pixels.
- Under **Run your pair**, copy a starter prompt for the selected models and review preference. The goal stays in the tab. Six open-source tools link to their repositories and actual approval settings.

## Verify

```sh
npm run typecheck
npx playwright install chromium
npm test
```

The browser suite runs against a production preview at three viewport sizes. With Google Chrome installed and the dev server on port 5173, `SWARMPAIR_LIVE_TEST=1 npm test` repeats the suite against the running app.

## Regenerate the bot portraits

The two transparent 896 × 896 WebP portraits come from the Blender scene in `design/terminals.py`. With Blender 5.2, run:

```sh
blender --background --python-exit-code 1 --python design/terminals.py -- ./terminal-art --portraits
```

Copy the resulting `main.webp` and `helper.webp` into `public/models/`.
