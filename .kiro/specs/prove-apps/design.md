# Design Document

## Overview

A new package `tools/prove` (`@tickertape/prove`) holds one browser test and a small static server. The test builds with Vite's `build` API into scratch folders, assembles with `main` from `kit/deploy/scripts/assemble.ts`, serves the result and drives it with Playwright. Chromium comes from the same Playwright the apps use.

## Components

- `tools/prove/src/pages-server.ts`: `servePages(root, base)` returns `{ url, close }`. It maps `/tickertape/x/` to `root/x/index.html`, a file path to the file, and anything else under the Base to `404.html` with status 404. A request outside the Base also gets 404.
- `tools/prove/src/build-artifact.ts`: `buildArtifact()` builds the three apps and assembles them. It sets `TICKERTAPE_RELEASE`, `TICKERTAPE_COMMIT` and `TICKERTAPE_COMMIT_DATE` for the child builds only.
  The Story dispenser is the one exception: it is built without `TICKERTAPE_RELEASE`, because a release build ships only reviewed stories and none is reviewed yet. `buildReleaseStories()` builds it in release mode as well, and the Prover checks that build loads and says it has no stories.
- `tools/prove/src/fakes.ts`: the weather and news route fakes, from the Morning Paper test fixtures.
- `tools/prove/test/prove.browser.test.ts`: the Prover.
- `tools/prove/test/pages-server.unit.test.ts`: tests of the server.

## Correctness Properties

1. Property 1: Artifact is sound. For the assembled Artifact, `checkArtifact` returns no defect. Validates: Requirements 1.1, 1.2.
2. Property 2: Pages-like serving. For any path under the Base that is not a file or a folder with an index, the server gives 404 and the body of `404.html`; for every file in the Artifact, it gives the file. Validates: Requirement 1.3, 4.2.
3. Property 3: First load to receipt. For each page and each size, the printed receipt has ink, there are no off-host requests, no page errors and no horizontal scroll. Validates: Requirements 2.1 to 2.5.
4. Property 4: Offline repeat. For each app, after its worker is active and the context is offline, a reload loads and prints a receipt. Validates: Requirements 3.1, 3.2.
5. Property 5: The site offline. The site has no worker, and its offline outcome is the one the test asserts. Validates: Requirement 3.3.
6. Property 6: Addresses survive refresh. For each Address, a fresh page and a reload both give status 200 and show the receipt area. Validates: Requirement 4.1.
7. Property 7: Missing pages. Missing addresses at depth one, two and three give the 404 page with a working link to the Base. Validates: Requirements 4.2, 4.3.

## Testing

All of these run in Chromium only. Time is real, not faked, because offline needs a real worker. The Prover builds once in `beforeAll` and has a long timeout. Fixes found by the Prover get their own tests next to the code they fix.
