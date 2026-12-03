# Design: The default paper length is 60 cm, real papers measure 28 to 35 cm

## Cause

The default was chosen before real papers were measured.

## Change

- `apps/brief/src/receipt/store.ts`: `BUDGET_CHOICES` gains 35, `DEFAULT_BUDGET_CM` is 35.

## Correctness properties

**Property 1: The default is a real choice.** With nothing saved, the loaded budget is 35 and is in BUDGET_CHOICES; any saved value in the choices is kept. _Checks expected behaviour 1, 2._

## Choices

- 35 had to be added to the choices, because the loader accepts only listed values.
- Whether the real paper fits under 35 cm at both widths is job 4's check, not this fix.
