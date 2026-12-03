# Design: Story text prints with the source book's marks

## Cause

Nothing between the stored text and the receipt tidied it.

## Change

- `story-library/src/printText.ts`: `cleanForPrint(text)`, exported from the library entry.
- `apps/stories/vite/stories-module.ts`: the virtual module carries the cleaned text, and counts words on the stored text. The browser code does not import library runtime code, so the cleaning runs in Node.
- `apps/brief/src/stories.ts`: `loadPaperStories` cleans each story's text. This is the one file that imports the library.

## Correctness properties

**Property 1: Clean text carries no mark.** For any text, `cleanForPrint` is idempotent and its result has no underscore, bracketed note number, double dash, space run, or line that starts with a space. _Checks expected behaviour 1._

**Property 2: No word is lost.** For every stored story, the words of the cleaned text equal the words of the stored text. _Checks expected behaviour 2._

**Property 3: Storage is untouched.** The loaders return copies; the stored record keeps its text. _Checks expected behaviour 3._

## Choices

- A dash after a comma, semicolon or colon is dropped ("zaka,—which" prints "zaka, which"). A double dash becomes one dash. A footnote's text is not printed, only its mark goes.
- The dispenser's on-screen reader copy shows the cleaned text too, because it is built from the same receipt.
