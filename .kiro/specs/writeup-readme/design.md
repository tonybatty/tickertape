# Design Document

## Overview

Two documents and one sentence of site copy, with tests that read them.

- `docs/kiro-writeup.md` is new. It is written from `docs/write-up-facts.md`, the files in `records/` and the repository. Each paragraph or list item carries a relative link to the file that proves it.
- `README.md` gets a section "How Kiro built this" after the two marked places and before "What is in it". "Not built yet" is already the last section before the licence and stays there.
- `site/src/copy.ts` `SITE_TEXT.sentence` gets the Who_For sentence appended, because master has no `data-slot="who-for"` element and job 7 is restyling `site/index.html` in parallel. No HTML or CSS changes.
- `docs/write-up-facts.md` gets the spec count and a fact line for the write-up.

## Write-up order

1. Features (text description).
2. The unattended night: which Kiro product, agents, backend, models, counts.
3. The reviewer agent.
4. What surprised us.
5. The real bugs the property tests caught.
6. One heading for each question of the rules: Kiro IDE, CLI, Web and Crew; custom agents; agent hooks; spec-driven development; steering docs; MCP; property-based testing; Kiro powers.
7. Category and bonus category. The category is in the README. The bonus category is an Empty_Section.
8. Outside help: Empty_Section.
9. Other tools: Empty_Section.

## What the weather and news statement rests on

`apps/brief/src/receipt/data.ts` `loadWeather` and `loadNews` return `null` when a fetch fails and no usable copy saved earlier the same day exists. `apps/brief/src/ui/usePaper.ts` hands that `null` to `buildPaper`. `apps/brief/src/receipt/fits.ts` marks the part "left-out" with the reason "No data for today." `apps/brief/test/receipt/build.unit.test.ts` builds a paper with `weather: null` and `news: null` and expects `ok`. The README therefore says: if a fetch fails, the paper uses the copy saved earlier the same day, and with no copy it leaves that part out and still prints.

## Correctness properties

### Property 1: Every question has its heading
The Writeup holds one heading for each of the eight questions of the Rules_File, a category heading and a features heading, and the four lead parts come first in order. Validates: Requirements 1.1 to 1.4.

### Property 2: Every claim is linked and every link resolves
Outside an Empty_Section each paragraph and list item has a link to a repository path, and each such path exists. No http link is a claim's only proof. Validates: Requirements 2.1 to 2.3.

### Property 3: The run counts match the audit
The Writeup names the agents, backend, provider and models, says the model `auto` resolved to is not recorded, and gives the ledger's run count and the night record's count. Both numbers are read from `records/2026-12-03-run-audit.md` and `records/2026-12-02-night-build.md`, and the Writeup says the ledger is right. Validates: Requirements 3.1 to 3.4.

### Property 4: Empty sections stay empty
The three Empty_Sections hold only `(Tony writes this)`. Validates: Requirements 4.1 to 4.3.

### Property 5: The write-up follows the style
No em dash, en dash, exclamation mark, praise word or home folder path. Validates: Requirements 5.1 to 5.3.

### Property 6: The README opens with how Kiro built this
The section exists before "What is in it", opens with the Who_For sentence, links the Writeup, and "Not built yet" is still the last section before the licence. The two marked places are intact (the existing `judge-pack-links` properties still pass). Validates: Requirements 6.1 to 6.5.

### Property 7: The site says who it is for
The Who_For sentence ends `SITE_TEXT.sentence` (or fills `data-slot="who-for"` where that element exists). Validates: Requirements 7.1 to 7.3.

### Property 8: The README data paragraph is true
It names Wikimedia, Open-Meteo, "non-commercial" and "still prints". The paper length equals `DEFAULT_BUDGET_CM`. A paper built with no weather and no news is `ok`, prints no weather and no news part, and the two Fits are "left-out". Validates: Requirements 8.1 to 8.6.

### Property 9: Counts stay true
The Facts_File states the folder count of `.kiro/specs/` (the existing Property 7 test). Validates: Requirements 9.1, 9.2.

## Testing

- New: `kit/core/test/judge-pack/writeup.test.ts`, one test per property above, named `Property N: <title>`.
- Changed: `kit/core/test/judge-pack/judge-pack.test.ts` gains two claims in `CLAIMS` (paper length in cm, years of the Wikimedia retirement). No check is removed or loosened. The facts heading list is unchanged.
- The missing-data test of Property 8 is `apps/brief/test/receipt/missing-data.unit.test.ts`.
- The command is `pnpm test`.

shortcut: the retirement years come from Tony's request and the Wikifeeds page on mediawiki.org, not from code, so the test checks only that the README states the years Tony gave. Replace it with a check against a record when one exists.
