# Design Document

## Overview

Changes to tests only, in `kit/core/test/judge-pack/writeup.test.ts` and `kit/core/test/judge-pack/judge-pack.test.ts`. No README or write-up text changes.

`writeup.test.ts` reads a write-up text through pure helpers: `sectionsOf`, `ownProblems`, `withOwn`, `withoutOwn`, `unlinked`, `outsideSource` and `styleBreaks`. The checks run on the real Write_Up, and on copies where `withOwn` swaps the Own_Sections for the Placeholder or for sample prose.

In `judge-pack.test.ts` the "no live link yet" assertion, the release build test and the per-item test of Property 5 are removed. The marker, outside-link and one-sentence checks stay.

## Correctness properties

### Property 1: Tony's sections exist and are not empty
Each Own_Section exists with a body that is not empty. The link, outside-source and style checks give no finding for a Write_Up whose Own_Sections hold the Placeholder or sample prose, and still give findings for the same faults in another section. Validates: Requirements 1.1 to 1.4.

### Property 2: A line may leave Not built yet
No test names an item of the Not_Built_Section. Each remaining line is one sentence. Validates: Requirements 2.1 to 2.3.

### Property 3: The live link line stands alone
The markers keep their form, no live or video link is outside them, and the README says the kit is not published as a package. Nothing ties another line to the marker. Validates: Requirements 3.1 to 3.3.

## Testing

Tests are `Property 4`, `Property 2` and `Property 5` of `writeup.test.ts`, and `Property 4` and `Property 5` of `judge-pack.test.ts`. The test run is `pnpm test`.
