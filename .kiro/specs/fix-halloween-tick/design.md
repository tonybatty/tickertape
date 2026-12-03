# Design: The Halloween tick prints as an X

## Cause

The skin data named the cross.

## Change

- `kit/core/src/components/skins.ts`: Halloween `tickList.done` is `\u2713`.

## Correctness properties

**Property 1: Done is a tick.** A done item set in the Halloween skin begins with the character `\u2713`. _Checks expected behaviour 1._

## Choices

- The component-library design note that lists the cross is left as written history.
