# Two columns (night 2, job 8)

Spec: `.kiro/specs/two-columns/`. Branch: `night2/job8`, from master `1f351f3`.

## Result

**Two columns are on by default at 80 mm.** Every check passed, so `TWO_COLUMNS_ON` in `kit/core/src/raster/type/columns.ts` is `true`. At 58 mm (and 72 mm) the text stays one column. To turn the change off, set that constant to `false`: both apps then set one column again, and the only golden image that changed (`apps/stories/test/golden/story-80mm.png`) goes back to the old one.

What is in two columns: the body of a story receipt, and the story in the Morning Paper (everyday and Daily Haunt). Headlines, labels, the title lines, the running head and the credit span the full width. News lines, the note and the to-dos were already short blocks and stay as they were.

## How it is set

- Two columns of 260 dots (story receipt) and 264 dots (paper) with a 24 dot gutter and a one dot rule in it.
- The whole text is balanced: lines are filled into pages, and each page is cut at the split that makes the higher column lowest. A column breaks only between lines or paragraph gaps. Lines are left aligned, not justified, so no line has a wide gap.
- Story receipt: pages stay about 7 cm deep (capacity of two one column pages less one line), with the running head between pages. The first letter sits at the top of the left column.
- Paper: the story is one picture of at most 16 lines a column. A story with a character the serif cannot draw stays one column, so no word changes.

## Checks

| Check | Result |
| --- | --- |
| Legibility: column width in characters | 32.5 (story, serif 20) and 34.8 (paper, serif 19). Minimum 28. Passed |
| Ink limit, every library story at 80 mm, two columns | Passed (`apps/stories/test/receipt.columns.test.ts`) |
| Paper at 80 mm, 12 dates, everyday and Haunt: at most 35 cm, same sections kept, ink limit | Passed (`apps/brief/test/receipt/columns.test.ts`) |
| 35 cm limit, sample paper (London, 1 December) | Everyday 80 mm 29.0 cm (before 29.1), Haunt 80 mm 33.3 cm (before 33.4). 58 mm unchanged: 30.4 cm and 35.0 cm |
| Same words in one and two columns | Passed, every library story and the paper |
| `pnpm test` | See the last line of the report |

Two columns do not make a paper shorter. The area is the same, and ragged lines add a few. The gain is the look, and a short story reads in a block about half as wide.

## Pictures

In `records/images/night2/job8/`. `before-*` and `*-before.png` are master `1f351f3`, `after-*` and `*-after.png` have two columns.

| Picture | Before | After |
| --- | --- | --- |
| Morning Paper 80 mm | `before-paper-80mm.png` | `after-paper-80mm.png` |
| Morning Paper 58 mm | `before-paper-58mm.png` | `after-paper-58mm.png` |
| Daily Haunt 80 mm | `before-haunt-80mm.png` | `after-haunt-80mm.png` |
| Daily Haunt 58 mm | `before-haunt-58mm.png` | `after-haunt-58mm.png` |
| Story with picture 80 mm, 58 mm | `story-with-picture-80mm-before.png`, `-58mm-before.png` | `story-with-picture-80mm-after.png`, `-58mm-after.png` |
| Story without picture 80 mm, 58 mm | `story-without-picture-80mm-before.png`, `-58mm-before.png` | `story-without-picture-80mm-after.png`, `-58mm-after.png` |
| Dark tale 80 mm, 58 mm | `story-dark-tale-80mm-before.png`, `-58mm-before.png` | `story-dark-tale-80mm-after.png`, `-58mm-after.png` |

The 58 mm pictures are the same before and after. The story pictures come from `apps/stories/scripts/supplement-shots.ts` and show the raw library text, so a Poe story shows its underscores; the print path cleans them.

## Choices

- Column text in the paper means the story only. The other paper text is headlines and short blocks.
- 72 mm paper (512 dots) is one column, like 58 mm. The paper's "wide" layout starts at 70 mm, but a column there holds only about 28.7 characters, on the edge of the 28 limit, so it stays one column (Requirement 5.1: narrower than 576 dots).
- The switch is a kit constant, and each setting function takes `twoColumns` as an argument that defaults to it.
- A page may run one line over a one column page, because the columns are cut between lines.
- Spec count in `docs/write-up-facts.md` is 41.

## Not checked

- A real print. Everything is checked as dots.
- Tony's eye on the look of the narrow columns with the first letter. The first three lines beside it are about 21 characters.
- No story text changed: nothing under `story-library/` is touched.
