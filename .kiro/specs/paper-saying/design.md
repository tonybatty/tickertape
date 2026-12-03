# Design: Saying of the day

## Overview

- `apps/brief/src/receipt/extras/sayings.ts`: `SayingRecord` and `SAYINGS`. Data only.
- `apps/brief/src/receipt/extras/picks.ts`: `sayingFor(date)`, `SAYINGS[mod(dayNumber(date), 30)]`.
- `apps/brief/src/receipt/broadsheet/compose.ts`: `saying(input, env)`: `label`, the text with `copiedText`, `storyCredit` of "Poor Richard, <year>".
- `apps/brief/src/receipt/sections.ts`: id `saying` (after `riddle` in `SECTION_ORDER`), `PRIORITY.saying = 3`, `CUT_ORDER` starts `saying`, `tarot`, `riddle`. In the Daily Haunt the Fit is left out with `WORDS.onlyEveryday`.
- `apps/brief/src/receipt/words.ts`: `sayingHeading`, `onlyEveryday`. `apps/brief/src/ui/text.ts`: part name.

## Properties

1. The pick is deterministic, in range and covers all 30 over 30 days. Checks 2.2.
2. The paper text holds the saying's words and "Poor Richard, <year>" in the Morning Paper. Checks 2.3, 1.2.
3. The Daily Haunt has no saying and the Fit says "Only in the Morning Paper." Checks 2.1.
4. Each record has a year from 1733 to 1758, a page, a link and one sentence of at most 25 words. Checks 1.1 to 1.3.
5. The Saying is the first section cut, and the older sections are the same without it. Checks 3.1.
6. Length and ink at 35 cm, 80 and 58 mm. Checks 3.2.

Tests: `apps/brief/test/receipt/sayings.property.test.ts`, tagged `// Feature: paper-saying, Property <n>`.
