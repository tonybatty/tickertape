# Bugfix Requirements: The Halloween tick prints as an X

## Introduction

The release build uses the Halloween skin. Its done mark for a tick list was the cross ✗, so every ticked line on the site's first receipt starts with an X.

## Current behaviour

- `halloweenSkinData.marks.tickList.done` is `\u2717`, a cross.

## Expected behaviour

1. A done item in the Halloween skin starts with a tick, `\u2713`, which the body and small fonts already draw.

## Unchanged behaviour

- The everyday skin (`\u2610`, `\u2611`) and the Halloween to-do mark (`\u2022`).
- The drawn glyph `\u2717` stays in the fonts.

## Requirements traceability

| Expected behaviour | Checked by |
| --- | --- |
| 1 | `kit/core/test/components/tickList.test.ts` (the Halloween tick) |
