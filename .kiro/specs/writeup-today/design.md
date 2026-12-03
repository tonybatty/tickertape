# Design Document

## Overview

Tests change first, in `kit/core/test/judge-pack/writeup.test.ts`, `kit/core/test/judge-pack/judge-pack.test.ts` and `kit/core/test/judge-pack/history.ts`. Then the text of `docs/kiro-writeup.md`, `docs/write-up-facts.md` and `README.md`, and the Snapshot. No other code changes.

`history.ts`: the opening paragraph pattern takes four days (30 November, 1, 2 and 3 December). `computeSnapshot` already counts every day found in git, so the Snapshot needs no new code, only a new run.

`judge-pack.test.ts`: the heading list of the Facts_File gains the Plan_Facts heading, last. A new test reads every list line whose only source is `night plan` and checks that it sits under that heading and no other line does. README claims for commits, properties, spec folders and tests are checked against the Facts_File and the Snapshot.

`writeup.test.ts`: the section order starts with "Summary for judges". Tests read the Feature_Table and check its rows.

## Correctness properties

### Property 1: The table is complete and honest
The Feature_Table has one row for each of the eight Features. Each row links a file that exists, and says "ran live" or "built, not yet run". A row that says "ran live" links a record or the run audit. Validates: Requirements 1.1 to 1.4.

### Property 2: Each tool has its record
The Write_Up says the Kiro IDE did the early planning as Tony states, links a steering file and a spec file, and links a record for each of the first night, night 2, round 3, polish and finish-up. Validates: Requirements 2.1, 2.2, 3.1.

### Property 3: The write-up states and does not hedge
The Own_Sections are unchanged. The opening paragraph holds no "not recorded" hedge and does not say that parts are left out. Validates: Requirements 3.2, 3.3.

### Property 4: The counts match
The opening paragraph, the tag count, the spec folder count, the test counts and the README counts equal the Snapshot and the tree. On a full clone the Snapshot equals `computeSnapshot()`. Validates: Requirements 4.1 to 4.4.

### Property 5: Plan facts stand apart
Every line whose only source is `night plan` sits under the Plan_Facts heading, no other line does, and the heading is followed by the sentence about git. The Write_Up never says "night plan". Validates: Requirements 5.1 to 5.3.

## Testing

Tests are `Property 1`, `Property 2` and `Property 5` of `writeup.test.ts`, and `Property 7` of `judge-pack.test.ts`, with `Property 1` of this spec added to `writeup.test.ts`. The test run is `pnpm test`.
