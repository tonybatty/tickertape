# Judge pack links and run audit, 3 December 2026

Night 2, job 3 parts (a) and (b). Spec: `.kiro/specs/judge-pack-links/`.

## What was done

- The judge pack spec is approved, so it was not edited. A small new spec, `judge-pack-links`, amends its Requirement 1.7. Where the two differ, the new spec wins.
- `README.md` has two marked places, `live-site-link` and `video-link`, each an HTML comment pair around a visible line: `Live site: (add link)` and `Video: (add link)`. No other README prose changed.
- `kit/core/test/judge-pack/judge-pack.test.ts`: the two old `Property 4` tests are replaced by three. Each place exists once and holds the placeholder or an `https` link. No `github.io`, `youtube.com`, `youtu.be` or `vimeo.com` link outside the places, and no word "video" before "Not built yet". "No live link yet" is in the README if and only if the live place still holds the placeholder.
- The heading list of `Property 7` gains the new part of the facts file.
- `records/2026-12-03-run-audit.md` lists every run of the night of 1 to 2 December with agent, backend, model and credits. `docs/write-up-facts.md` has the counts and the comparison with `records/2026-12-02-night-build.md`.

## What Tony does when the links exist

1. Replace `(add link)` in each place with a link.
2. Delete the line "There is no live link yet" under "Not built yet". The test fails while that line stays beside a real link.

## Run audit result

The ledger shows 112 runs (118 finishes) for the night of 1 to 2 December, and the night record says 103. The ledger is right. See `docs/write-up-facts.md`. The night of 2 to 3 December had no finished run when this was read, so it must be counted again after the night.

## Tests

`pnpm test` has 3 files failing before and after this change, all caused by Tony's reviews and rejections now on master (f657121): `story-library/test/stories.unit.test.ts`, `tools/prove/test/prove.browser.test.ts` (release build now holds stories) and `Property 2` of the judge pack test (`story.json`). Job 2 owns them.
