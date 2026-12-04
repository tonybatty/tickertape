# Design: README picture, app titles, merge marks, site icon and hello receipt

## Changes

- `README.md`: the picture under the title. `kit/core/test/judge-pack/finish-readme.test.ts` and `judge-pack.test.ts` allow it.
- `apps/stories/index.html`, `apps/brief/index.html`: the `<title>`. `og:title` follows through `addPreviewTags`. The visible heading (`TEXT.pageTitle`) is not the tab title and stays.
- `site/public/icon-192.png` (the apps' icon) and a `<link rel="icon" href="%LINK_HOME%icon-192.png" />` in the three site pages.
- `kit/core/test/judge-pack/merge-marks.test.ts`: reads `git ls-files`.
- `site/test/hello-clearance.browser.test.ts`: waits until the press is no longer feeding, then finds the first dark canvas row of `#hello-paper` and compares it with the bottom of `.tt-press-lip`.

## Correctness properties

- Property 1: the README opens with the picture and its alt text, and the four screen pictures follow For judges. Validates: Requirements 1.1 to 1.3.
- Property 2: the built Story dispenser and Morning Paper pages have the new `<title>` and `og:title`. Validates: Requirements 2.1 to 2.3.
- Property 5: no committed text file has a merge mark. Validates: Requirement 5.2.
- Property 6: every built site page links an icon that the pages server answers with 200, and the hello receipt's first ink row is at least 8 px below the tear bar at four widths. Validates: Requirements 6.1 and 6.2.
