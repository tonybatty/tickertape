# Design Document

## Overview

`tools/prove/src/page-checks.ts` holds the shared functions: `axeCounts`, `loadNumbers`, `checkLinks`, `previewTags` and the list `PAGES`. The test and the report script both use them. `tools/prove/scripts/previews.ts` writes `site/public/previews/<page>.png` (1200 by 630, a screenshot of the built page), which Vite copies to `out/pages/previews/`. Each of the five `index.html` sources holds its `<title>` and a `meta name="description"`. `addPreviewTags` in `kit/deploy/src/preview.ts`, called by `assembleArtifact`, adds `og:title`, `og:description`, `og:url`, `og:image` and `twitter:card` from them and from `siteAddress()`, because the absolute address may be made in one place only (deploy-workflow, Property 4).

Fixes: the Story dispenser's length buttons get a name that starts with their visible text, "3 minutes: Choose a 3 minute story", and their two spans are no longer hidden from screen readers (`apps/stories/src/ui/dock.ts`); its page head and dock become labelled regions (`apps/stories/index.html`, `apps/stories/src/app.ts`); the Morning Paper's second `header` becomes a labelled region `div` (`apps/brief/index.html`).

Shortcuts: transfer sizes come from a local server that does not compress, so they are larger than on GitHub Pages. External links are listed from the HTML and never fetched.

## Correctness properties

### Property 1: No serious or critical axe violation
For each of the Pages at each of the Widths, axe-core finds no serious or critical violation. Validates: Requirements 1.1 to 1.3.

### Property 2: No broken relative link
Each in-page, relative and site-absolute link of each of the Pages resolves in the built folder. Validates: Requirement 2.1.

### Property 3: Every page has its preview
Each of the Pages has all Preview_Tags, an absolute `og:image` under the site address that exists in the built folder as a PNG of at least 1200 by 630, and its own `og:url`. Validates: Requirements 4.1 to 4.3.

## Testing

`kit/deploy/test/preview.unit.test.ts` checks `addPreviewTags` on its own.

`tools/prove/test/a11y-speed-previews.browser.test.ts`, run by `pnpm test`. Each test is named after its property. Chromium only, as `round7-cd.browser.test.ts`.
