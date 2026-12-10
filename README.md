# SwarmPair

SwarmPair pairs a planning AI with a helper for writing, research, code, or bulk edits. Try a handoff, choose which decisions you approve, and compare the pair’s estimated text cost with using the main model alone.

![SwarmPair’s connected planning and helper terminals](./public/brand/social-preview.jpg)

## Run locally

Use Node.js 22.12 or later and npm.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. The calculator runs in your browser. It needs no provider accounts or API keys.

## Workbench

- Watch a handoff play once, open the sample directly, or step in to approve a plan, edit, or final result. Watching leaves approvals untouched. Reduced-motion mode opens the finished sample immediately.
- Try three fictional tasks with inspectable inputs. Change the reading order of a bakery page and download its HTML. Explore four findings from 40 field notes and download the cited Markdown report. Compare before and after on 20 workshop listings and download the formatted JSON files as a ZIP. All three examples run locally without model calls.
- Choose among five main models and thirty preset pairings. Highlight helpers for your kind of work, check their strengths and trade-offs, or compare specifications in the table.
- Drag the token split and watch both instruments respond. Enter a total English word count to estimate a task at the current split and rates. The calculator uses the December 9, 2026 reference rates, the reading and writing mix, cache hits, and the selected DeepSeek pricing tier. It holds total tokens constant. Actual projects can consume different amounts on each model.
- Save favorites, custom pairs, and an explicitly chosen review preference in your browser. Preset comparison links restore the sender’s models, workload, and oversight for that view. Export a 2400×1350 pair or community poll in either theme, copy a text summary, or download a shortlist.
- Open **Run your pair** for six open-source tools, their approval controls, and official setup guides. You can also write a goal and copy or download a Markdown brief that includes your selected pair and review instructions. The draft stays in the tab. Configure provider access and permissions in the tool you choose.
- Open **View in 3D** to rotate or inspect either original Blender character. The studio loads its 3D viewer on demand.

## Production build

```sh
npm run typecheck
npm run build
npm run preview
```

The static site is built into `dist/`. When building for a hosted site, set `SWARMPAIR_PUBLIC_URL` to the site's full origin to generate absolute social preview image URLs. Comparison links use the origin where the visitor opened the app.

## Browser tests

Install the test browser once with `npx playwright install chromium`, then run `npm test` against a production preview. With the dev server on port 5173 and Google Chrome installed, `SWARMPAIR_LIVE_TEST=1 npm test` checks the same flows on the running app. The suite covers playback, human checkpoints, sample files and their sources, exported briefs, estimate controls, directory filters, PNG downloads, comparison links, 3D rotation, and keyboard focus.

## Edit the terminal illustration

The Blender scene is scripted in `design/terminals.py`. To regenerate the GLB mesh and transparent WebP still in a working directory, run the following with Blender 5.2.

```sh
blender --background --python-exit-code 1 --python design/terminals.py -- ./terminal-art
```

Add `--portraits` after the output directory to render the individual role illustrations. The website serves the finished artwork from `public/models/`.
