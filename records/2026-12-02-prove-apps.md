# Prove apps, 2 December 2026

Finish-early item 1. Branch `prove/apps`, spec `.kiro/specs/prove-apps/`. Built unattended.

## What was driven

`tools/prove/test/prove.browser.test.ts` (run alone with `pnpm prove`, and part of `pnpm test`) does this in headless Chromium:

1. Builds the site, the Story dispenser and the Morning Paper with `vite build` as the publish workflow does, with `TICKERTAPE_RELEASE=1` and a sample commit, then runs the assembly script and `checkArtifact` on the result.
2. Serves the Artifact on 127.0.0.1 under `/tickertape/`, the way GitHub Pages does: a folder gives its `index.html`, a folder with no closing slash is sent to the one with it, anything else gives `404.html` with status 404.
3. For the site, the Story dispenser and the Morning Paper, at 1366x768 and 390x844: first load to a printed receipt with ink on the screen printer. It fails on any page error, console error, request off 127.0.0.1, or sideways scroll. Weather and news come from route fakes of the committed fixtures, and Chromium resolves no other host name.
4. Offline, for each app at both sizes: service workers allowed, load once, wait for the worker to be active and in control, set the context offline, reload, and print again.
5. The site offline: it registers no service worker, so an offline reload fails with Chromium's own `ERR_INTERNET_DISCONNECTED` page. The test asserts exactly that.
6. Every address pasted into a fresh page, then refreshed: status 200 and the page shows. The address without its closing slash also works.
7. Four missing addresses, up to four folders deep: status 404, the "We could not find that page" heading, no relative address, and the "Go to Tickertape" link lands on the site.

The Story dispenser is built without release mode in steps 1 to 6. In release mode only reviewed stories ship and none is reviewed yet, so it has nothing to print. A separate test builds it in release mode and checks it loads and says "This build has no stories yet." with no error.

## What broke

- **The publish workflow would stop at `pnpm deploy:check`.** The Morning Paper's `index.html` had relative `manifest.webmanifest` and `icon-192.png` addresses, and no link back to the site in the page itself (the link is drawn by the script). Three defects.
- **The Morning Paper did not work offline.** Its `sw.js` listed `/tickertape/paper/manifest.webmanifest` twice. `Cache.addAll` refuses a list with a repeat, so the worker never installed.
- **The Story dispenser on 80 mm paper at 576 dots** was 576 px wide in a 390 px window at 1 pixel per CSS pixel. The page scrolled sideways by 186 px and the right of every line was cut off.
- The Story dispenser built under vitest did not register its worker, because vitest sets `NODE_ENV` to `test`. This was a fault in the Prover's build, not the app. The Prover now builds with `NODE_ENV=production`, as the workflow does.

Everything else passed first time: the site and both apps print at both sizes, the Story dispenser works offline, refresh and deep links work, and the 404 page works at any depth.

## What was fixed

- `apps/brief/index.html` and `apps/brief/vite.config.ts`: manifest and icon addresses are filled in as absolute addresses under `/tickertape/paper/`, in a `pre` page transform. A `<noscript>` "More from Tickertape" link to the site is in the page. Test: `apps/brief/test/build-output.unit.test.ts`, "passes the publish check".
- `apps/brief/vite.config.ts`: the worker's file list is de-duplicated. Test: `apps/brief/test/build-output.unit.test.ts`, "lists each file the worker keeps once only". Both tests failed on the old code.
- `apps/stories/src/style.css`: a receipt canvas wider than its box shrinks to fit and keeps its shape. Test: `apps/stories/test/browser/layout.browser.test.ts`, "phone: 80 mm paper at 576 dots fits the window after printing". It failed on the old code with 186 px of sideways scroll.

No test was weakened, skipped or deleted. No kit code changed.

## Can wait items

Four of the ten result files named in the brief do not exist: `0af7f7ff3e200bce` (component library), `3f756ffa01d7eeae` (dispenser), `b44e11adaacceb5e` (Morning Paper) and `e5e9580804aa1e62` (site). Three that do exist have no Can wait section: `47af96eb0774ce48`, `bcf6ad4a1d2fa5f8`, `f325c1cee636aab8`. So only `3d47d8b5885a9213`, `09e02448237214d2` and `f12de12cd598449b` were read.

Fixed:

- 80 mm paper option not tested, 576 dots will not fit (`09e02448237214d2`). On screen it overflowed. Fixed as above.

Skipped:

- Daily Haunt on in release leaves the story out, as there is no one-minute ghost story (`3d47d8b5885a9213`). Still true: shelf 1 has no ghost story, and the Fits panel says "Story Left out. No one-minute ghost story." It needs a new story, fetched from the network, or a rule change. Tony's call.
- 60 cm default budget will cut a normal paper. Not seen: today's sample paper is 24.7 cm, nothing is cut.
- Last good data only used for the same date. A behaviour choice that is stricter than Tony's answer, not a visible defect.
- No link to the CC BY-SA and CC BY texts. The credit lines are on the paper, which cannot carry a link. Adding a credits line to the screen is a new feature.
- News "not usable" gives no Fit. Already fixed: news is now in `SECTIONS_BUILT`.
- Requirement 3.3 wording, Requirement 21.8 timing, the design text of "No stories in this build", slice order, and `.gitignore` for `apps/brief/out/`. None shows on screen or paper.
- Zoom under 384 px checked only by the no-overflow test (`09e02448237214d2`). Not a defect.
- Drop cap. Tony's question.
- The `======` rule running to the paper's right edge. A kit piece's look, which the reviewer called a kit issue; changing a merged kit piece's look is not a bug fix.
- The `_Shadow._` underscores in "Shadow, a Parable" and nine other stories. They are Gutenberg italic marks and print as underscores. Removing them at print time changes the dispenser's Property 13 oracle ("keeps every word") and its goldens, and changing the story text would lapse its review. Left for Tony.
- The site's receipt sits off centre in its box, and the phone code block wraps without keeping its indent (`f12de12cd598449b`). The design-pass builder left both for Tony as questions. The wrap was a choice between wrapping and sideways scroll.
- Chromium only, and `zoom` needs Firefox 126. Not a defect on screen in Chromium.
- The faint right end of "A layout for 58 mm paper" on the phone picture. Looked at the phone picture from this run: the line is whole and not faint.

Seen and not fixed (not on any list): on the Morning Paper the page below the app is the light page colour, with the build line on it, so a full-page picture shows a large light area under the dark app.

## How to run each app on this machine

From `/Users/tony/dev/apps/tickertape` (or any worktree), after `pnpm install --frozen-lockfile`. All bind 127.0.0.1. Checked on 2 December with `curl`: all three dev addresses answered 200.

Dev server:

- Site: `pnpm --filter @tickertape/site dev`, then open http://127.0.0.1:5173/tickertape/
- Story dispenser: `pnpm --filter @tickertape/app-stories dev`, then open http://127.0.0.1:5173/tickertape/stories/
- Morning Paper: `pnpm --filter @tickertape/app-brief dev`, then open http://127.0.0.1:5173/tickertape/paper/

Vite takes the next free port if 5173 is in use, and prints the address it chose.

Built preview (no service worker in dev; the preview has one for the two apps):

- Site: `pnpm --filter @tickertape/site build && pnpm --filter @tickertape/site preview`, then http://127.0.0.1:4173/tickertape/
- Story dispenser: `pnpm --filter @tickertape/app-stories build && pnpm --filter @tickertape/app-stories preview`, then http://127.0.0.1:4173/tickertape/stories/
- Morning Paper: `pnpm --filter @tickertape/app-brief build && pnpm --filter @tickertape/app-brief preview`, then http://127.0.0.1:4173/tickertape/paper/

The whole published folder, as the workflow makes it: `pnpm --filter ./site build && pnpm --filter ./apps/stories build && pnpm --filter ./apps/brief build && pnpm deploy:assemble && pnpm deploy:check`. It writes `out/pages`. Run with `TICKERTAPE_RELEASE=1` and the Story dispenser has no stories until stories are reviewed.

The proof alone: `pnpm prove` (about 4 minutes).

## Test runs

- `pnpm test` before the spec commit: 400 files, 2571 tests passed.
- `pnpm test` before the first build commit (8ae9c53): 402 files, 2602 tests passed.
- `pnpm test` before the 80 mm commit (3c3a0e2): 402 files, 2603 tests passed.
