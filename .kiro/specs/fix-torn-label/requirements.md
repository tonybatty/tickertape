# Bugfix Requirements: After a tear-off, the tear-off buttons still say the paper can be torn

## Introduction

A visitor tears off a stub or the whole slip on the Morning Paper. The 'Tear off slip' button and the stub buttons stay as they were, so they still offer a tear that no longer works.

## Current behaviour

- The stub buttons are drawn from a non-reactive list, so a torn stub's button stays on screen, and the numbers 'stub n of count' do not change.
- 'Tear off slip' stays after the slip is torn, and pressing it does nothing.

## Expected behaviour

1. After a stub is torn off, its button goes and the others are numbered again.
2. After the slip is torn off, the slip button reads 'Slip torn off' and is disabled, and no stub button shows.
3. The next print on the screen offers the tear-off buttons again.

## Unchanged behaviour

- `SCREEN_TEXT` (its table is fixed by the browser-printing design).
- The tap-to-tear behaviour and the text copy for screen readers.

## Requirements traceability

| Expected behaviour | Checked by |
| --- | --- |
| 1 | `kit/web/test/screen.torn-label.unit.test.ts` |
| 2 | `kit/web/test/screen.torn-label.unit.test.ts` |
| 3 | `kit/web/test/screen.torn-label.unit.test.ts` |
