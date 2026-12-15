# SwarmPair

Pick a main AI, choose a helper swarm by specialty and inspect the community reports behind it. The workbench runs in the browser without provider accounts or model calls.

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
- Choose a flagship, small model or a local model as the main. Search also loads a dated directory of tool-capable OpenRouter text routes. Each catalog entry identifies a specific endpoint and price basis. An unlisted main can be used without a price estimate.
- Filter the helper list by specialty. **Community Favorite** requires multiple reports of the exact pair. **Specialist Pick** identifies a published setup or a reported helper role. The disclosure states which. **Same-Model Swarm** distinguishes a reported setup from a suggested parallel strategy. **Community Vote Open** invites reports where evidence is missing.
- Open **Why devs pair this & setup** for firsthand links, trade-offs and an OpenCode configuration. Compatible Claude pairs also include a native worker file. Configure the provider endpoints in your own tool.
- Choose human oversight in **Your Swarm Setup**. Its optional cost comparison uses the same text budget at both ends of the slider, with selectable cache, workload and DeepSeek peak pricing. Local API fees exclude hardware, and additional worker context can increase real usage.
- **I run this** marks a pair on this device. Share a setup link, a 2400 × 1350 pair card, or a poll to collect replies in your own community. Custom helpers stay in browser storage and can be shared as text or artwork.
- Under **Run your pair**, copy a scoped starter prompt or ask the community. Six tool guides explain what their approval settings control.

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

## Offline benchmark verification

Run `npm run test:bench` and see [bench/README.md](./bench/README.md) for the
mock-only experiment runner, artifact verification and export commands. Open
`#benchmarks` to inspect the offline smoke report. Scripted fixture outcomes are
not measured AI performance; real-model results are not available.
