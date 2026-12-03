# Bugfix Requirements: Property 18 fails now and then

## Introduction

`apps/brief/test/receipt/budget-build.property.test.ts` (Property 18) failed once in a full run on night 2 and passed alone. It looked like a load problem. It is not. fast-check picks a new random seed on every run, and about one run in 40 draws an input for which two of the test's own checks are wrong. The paper code is right. Load only changed which run drew the bad input.

Measured on this branch: the test never timed out. It took 7.9 s alone, 15 s in a full run, 20 s with 36 busy processes, 75 s with three full suites and 54 busy processes, and 125 s with 150 busy processes. It passed each time. A vitest 2.1.9 test with no `await` cannot time out (checked with a 3 s busy loop and a 1 s limit: it passed), so the 60 s limit in the file does nothing. Over 17 300 random inputs without a time limit, four failed, with two causes:

1. `unreduced.lengthCm <= budgetCm` compares a length rounded to 0.1 cm. The builder measures the budget in exact millimetres. Seed 381099029 (path `307:523`): the unreduced paper is 290.125 mm, which shows as 29 cm. The budget of 29 cm is 290 mm, so the builder rightly removes On this day, and the test says nothing was to be removed.
2. `expect(text).not.toContain(squash(onThisDay.text))` looks for the removed text anywhere in the paper. A short random text (`Er.`, or a run of `a`) is also part of other words (`December.`, a headline). Seeds 1117461757 (path `1325:89:0:0:0:0:1:6:4:4:4:4`) and 2120988600.

## Current behaviour

- About 1 run in 40 of the property fails with one of the two causes above, whatever the load.
- The failure text names a counterexample and a seed, and it passes when the seed is not drawn again.

## Expected behaviour

1. The "nothing removed when it all fits" check compares the unreduced paper's exact length in millimetres (`page.totalLengthMm`) with the budget in millimetres (`budgetCm * 10`), the same measure the builder uses.
2. The "removed text is gone" check counts how often the text appears in the paper and requires it to be no more often than in the same paper built without On this day. A leak of the removed text still fails.
3. The property keeps 100 runs, the same input and budget generators and every other assertion.
4. Five full `pnpm test` runs in a row are green.

## Unchanged behaviour

- `buildPaper`, the kit layout and every product file.
- The 60 s limit stays (it does no harm, and the body may become async later). The number of runs stays 100.
- All other assertions in the property.

## Requirements traceability

| Expected behaviour | Checked by |
| --- | --- |
| 1 | `apps/brief/test/receipt/budget-build.regression.test.ts` (rounded length), and the property |
| 2 | `apps/brief/test/receipt/budget-build.regression.test.ts` (short text), and the property |
| 3 | review of the diff of `budget-build.property.test.ts` |
| 4 | `records/2026-12-03-round-3-p18.md` |
