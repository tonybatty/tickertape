---
name: compose-receipt
description: Compose a receipt document from the Tickertape kit's pieces and parts, check it with the kit, and preview it as a picture. Use when asked to design, write, fix or preview a receipt, or to add a piece to a receipt.
---

# Compose a receipt

A receipt is a JSON document: `{ "version": "1", "parts": [ ... ] }`. Each part is an object with a `name` and that part's options. A piece is a ready-made part from `kit/core/src/components/`, such as a masthead or a stub. A standard part is a plain building block from `kit/core/src/parts/`, such as a line of text.

Pieces expand into standard parts before the document is checked. Wider paper never makes a piece taller unless the narrow page had to drop something.

## Steps

1. Write the document as JSON. Start from `.kiro/skills/compose-receipt/references/example-receipt.json`. Put pieces and standard parts in the parts list, in the order they print. End with a cut part.
2. Get the paper's facts with `contextFor`, from a printer profile such as `PROFILE_58MM` or `PROFILE_80MM`.
3. Get the piece definitions with `componentParts` for a skin. Then expand the pieces with `expand`. Pass the document, those definitions, `standardRegistry`, no limits, and the context from step 2.
4. Check the expanded document with `validate` and `standardRegistry`. It returns the document, or a list of errors with a path and a message.
5. Lay it out with `layout`, and draw it with `render`. `layout` fails with a field and a message when the document cannot fit.
6. Look at it. Run `pnpm receipt:preview <file>` to write `receipt-58mm.png` and `receipt-80mm.png` to the folder kit/core/out/preview (git ignores it), or give a folder as the second argument. Open both pictures. The command runs steps 2 to 5 for you, and prints one message if any step fails.

`apps/stories/src/receipt/index.ts` is a real example of steps 2 and 3 in code.

## Pieces

Each piece has options. A text option has a length limit in characters. A document that goes over a limit fails at step 4, and the message names the piece and the option.

### `masthead`

- `title`: text, 1 to 40 characters, required. The name of the paper.
- `tagline`: text, 1 to 60 characters, optional. A line under the name.

### `sectionBar`

- `title`: text, 1 to 60 characters, required. The heading.

### `field`

- `label`: text, 1 to 60 characters, required. Printed at the left.
- `value`: text, 1 to 30 characters, required. Printed at the right edge, with leader dots between.

### `stub`

- `title`: text, 1 to 60 characters, required. What the stub is for.
- `code`: text, 1 to 24 characters, optional.
- `note`: text, 1 to 30 characters, optional.
- `big`: true or false, optional. Large title that wraps, for a to-do. Leaves out the tear lines.

### `tickList`

- `items`: 1 to 12 rows, required. Each row has `text` (1 to 80 characters, required) and `done` (true or false, optional).

### `dropCap`

- `text`: text, 1 to 600 characters, required. A paragraph that starts with a large first letter. Split a longer paragraph and put the rest in a `textLine`.

### `ornament`

- `length`: `short` or `full`, optional, default `full`. Short is 24 mm on every paper.

### `badge`

- `text`: text, 1 to 24 characters, required.
- `align`: `left`, `centre` or `right`, optional, default `left`.

### `callout`

- `text`: text, 1 to 400 characters, required. The note.
- `label`: text, 1 to 20 characters, optional. A short label above the note.

### `barChart`

- `title`: text, 1 to 40 characters, optional.
- `items`: 2 to 8 rows, required. Each row has `label` (1 to 20 characters, required) and `value` (a whole number from 0 to 1,000,000, required).

## Standard parts

Use these for anything a piece does not cover.

- `textLine`: a line of styled text. The `text` option is a list of runs, each `{ "text": "...", "bold": false }`. A long line wraps.
- `blankLine`: an empty row.
- `bar`: a bar drawn from a `value`.
- `image`: a picture, from PNG data.
- `qrCode`: a QR code from its `data` text.
- `cut`: the cut. Put it last.

## Skins and paper

- `everydaySkin` is the plain look. `halloweenSkin` is the Halloween look. A skin changes weight, case, rules and ornaments. It never changes a column count.
- The paper is 58 mm (384 dots) or 80 mm (576 dots). A piece fills the width, or keeps its size and sits in the middle. Write one document for both.
- `pnpm receipt:preview` draws the everyday skin. To see the Halloween look, call `componentParts` with `halloweenSkin` in code.

## Rules

- Follow `.kiro/steering/receipt-design.md` and `.kiro/steering/writing-style.md` for what goes on a receipt and how it reads.
- Use only the pieces and options above. Do not invent an option.
- When a step fails, stop and report. Quote the message from `validate` or `layout` as it is, and say which part it names. Then fix the document.
- Never edit `kit/` to make a document pass. A limit in a piece is a rule of the kit, not a bug in your document.
- Look at the pictures before you say a receipt is done. Say which command you ran and what it printed.
