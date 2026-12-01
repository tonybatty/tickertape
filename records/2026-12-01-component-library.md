# Run record: component-library

Date: 2026-12-01 (night build)
Branch: `feature/component-library`, pushed, not merged
Spec: `.kiro/specs/component-library/` (requirements and design untouched; only `tasks.md` ticked)

## Result

All 18 tasks are ticked. `pnpm test` (typecheck, then vitest) passed before every commit. `pnpm gallery` writes four PNGs to `kit/core/out/gallery/`, and git ignores that folder.

| | Test files | Tests |
| --- | --- | --- |
| Before this run (master) | 124 | 837 |
| After this run | 152 | 999 |

## What was built

In `kit/core/src/components/`: `types.ts`, `sizes.ts`, `context.ts`, `options.ts`, `text.ts`, `define.ts`, `skin.ts`, `skins.ts`, the ten pieces and `index.ts`. `expand` takes an optional fifth argument, and `kit/core/src/index.ts` exports the names of Requirement 18.5. The generated suite is `kit/core/test/components/describeComponent.ts`.

## Tasks and commits

| Task | Commit |
| --- | --- |
| 1 Paper context for `expand` | `ea248a8` |
| 2 and 3 Base, skins, generated suite, checkpoint | `c53e7a1` |
| 4 Masthead | `f29e6f0` |
| 5 Section bar | `2933af4` |
| 6 Field | `899af64` |
| 7 and 8 Stub, tick list | `a653c0a` |
| 9 and 10 Drop cap, ornament | `d679e44` |
| 11 Safe minimum checkpoint | `50513e5` |
| 12 to 14 Badge, callout, bar chart | `515ee0c` |
| 15 Library list and exports | `7e9735b` |
| 16 Gallery and goldens | `a3e2799` |
| 17 and 18 Record, final checkpoint | see `git log` |

## What the property tests caught

- The bar chart at 512 dots: 512 is not a whole number of 12 dot cells, so an indent of `columns - bandColumns` left 164 dots for the bars, over the 160 dot limit. The generated "no black slab" check failed at 512 dots. The indent is now rounded up so the room is at most 156 dots (152 at 512).
- A build that edits its options was missed at first, because `toCustomPart` handed `build` a copy. It now passes the options as given, so the self-test of the harness sees the edit.

## Where the spec and the tasks disagreed

- **Masthead height.** The tasks and the design say 5 Rows for `The Evening Post` with a tagline. The listed content is 4 Rows (ornament, title, tagline, rule). The masthead ends with a `blankLine` to make 5.
- **Field example.** A 60 character label with a 12 character value is 76 cells, so it fits on neither paper. The test uses a 29 character label and a 9 character value (two Rows at 384 dots, one at 576).
- **Skin marks.** Requirement 4.8 says every Halloween Mark differs from everyday, but the design table gave `tickList.todo` as `☐` in both. Halloween `todo` is `•`.
- **No black slab.** A 156 by 24 block must pass, but it fills 97.5 per cent of a 160 by 8 window. The scan looks for a run of 160 or more near-solid columns, so a 156 dot bar passes.
- **Past the edge.** Layout clamps an indent, so no item can lie outside the paper. The "inside the paper" check also fails on a `truncated` indent note.
- **Bar chart axis.** At 512 dots the axis row is 12 cells and the bars start one cell later.

## Surprises

- Upper case from a Role also changes a Mark that sits in that Role: the Halloween ornament `}x{` prints as `}X{`.
- The drop cap table has a one cell column gap, so the cap and the rest show as `"T he lantern`. Fixing that needs a design change.

## Real heights of the gallery pictures

Measured with `pnpm gallery`: 1240 dots at 384 wide (both skins), 1168 dots at 576 wide (both skins).

## Cut

Nothing.
