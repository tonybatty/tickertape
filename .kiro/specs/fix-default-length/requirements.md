# Bugfix Requirements: The default paper length is 60 cm, real papers measure 28 to 35 cm

## Introduction

A first-time visitor to the Morning Paper gets a paper limit of 60 cm, so nothing is cut and the demo paper is about twice the length of the papers Tony measured (28 to 35 cm).

## Current behaviour

- `DEFAULT_BUDGET_CM` is 60 and the choices are 30, 45, 60 and 90.

## Expected behaviour

1. The default is 35 cm, and 35 is one of the choices.
2. A saved choice, including a saved 60, still wins.

## Unchanged behaviour

- The other choices, the length budget rules and what is cut first.

## Requirements traceability

| Expected behaviour | Checked by |
| --- | --- |
| 1 | `apps/brief/test/receipt/store.property.test.ts` (starts at 35 cm) |
| 2 | `apps/brief/test/receipt/store.property.test.ts` |
