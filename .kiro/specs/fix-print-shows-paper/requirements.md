# Bugfix Requirements: On a phone, Print on the Morning Paper seems to do nothing

## Introduction

A visitor on a phone fills in the Morning Paper form and presses Print paper. The paper comes out below the form, and only its top edge (about 56 px at 390 by 844) shows above the fixed Print bar. The page does not move, so nothing seems to happen.

## Current behaviour

- Pressing Print starts the job and the paper prints below the fold. The page stays at the form.

## Expected behaviour

1. On a phone, pressing Print takes the visitor to the paper, with its top at the top of the screen.
2. With reduced motion on, the page jumps. Otherwise it glides.
3. On a laptop, where the paper is already in the upper half of the screen, the page does not move.

## Unchanged behaviour

- The Print button, its label and its place in the fixed bar.
- The printing job, the screen paper and the kit controls.
- The Story dispenser and the site.

## Requirements traceability

| Expected behaviour | Checked by |
| --- | --- |
| 1 | `apps/brief/test/e2e/print.e2e.test.ts` (phone), `apps/brief/test/ui/show-paper.unit.test.ts` |
| 2 | `apps/brief/test/ui/show-paper.unit.test.ts` |
| 3 | `apps/brief/test/ui/show-paper.unit.test.ts`, `print.e2e.test.ts` (laptop) |
