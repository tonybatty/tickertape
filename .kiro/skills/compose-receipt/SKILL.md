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

Use these for anything a piece does not cover. Every standard part except `cut` also takes `priority` and `variants`, which the kit uses when a narrow page must drop parts. Options are listed in the kit's order.

- `textLine`: a line of styled text. A long line wraps.
  - `text`: styled text, required. A list of runs, each `{ "text": "...", "bold": false }`.
  - `indent`: whole number from 0, optional, default 0. Character cells to shift right.
  - `size`: 1 or 2, optional, default 1. 2 is double size.
- `blankLine`: an empty row. It has no options.
- `bar`: a bar drawn from a number.
  - `value`: number from -1,000,000,000 to 1,000,000,000, required. May be negative.
  - `indent`: whole number from 0, optional, default 0.
- `image`: a picture embedded as base64 data. There is no URL or file option.
  - `image`: required. An object with exactly four keys: `data` (base64 text), `width` (whole number of dots, above 0), `height` (whole number of dots, above 0) and `byteSize` (the number of bytes `data` decodes to). `byteSize` must match the data, and width and height can be at most 4096 dots.
  - `alignment`: `left`, `center` or `right`, optional, default `left`.
  - `fill`: true or false, optional, default false. Stretches to the full width and wins over `widthMm`.
  - `widthMm`: number above 0 and at most 200, optional. Width in millimetres.
  - `indent`: whole number from 0, optional, default 0.
- `qrCode`: a QR code from its text.
  - `data`: text, required, not empty. Limited by UTF-8 bytes.
  - `indent`: whole number from 0, optional, default 0.
- `group`: a container for other parts.
  - `children`: parts, required, at least one.
  - `indent`: whole number from 0, optional, default 0.
- `list`: a bulleted or numbered list.
  - `items`: `listItem` parts, required, at least one.
  - `markerStyle`: `numbered` or `bullet`, optional, default `bullet`.
  - `indent`: whole number from 0, optional, default 0.
- `listItem`: one entry of a list. It is valid only inside a list's `items`, and has no `indent`.
  - `text`: styled text, required. The item's own line.
  - `children`: parts, optional. Shown under the item's text.
- `table`: cells in rows under columns. A cell is styled text, not a part.
  - `columns`: required, at least one. Each column is an object with optional `priority` and `minWidth` (whole numbers). The number of columns is limited by the kit.
  - `rows`: required, at least one row. Each row is a list of cells, and each cell is styled text.
  - `headerRows`: optional. Rows shown before the body rows.
  - `footerRows`: optional. Rows shown after the body rows.
  - `gap`: whole number from 0 to 4, optional, default 1. Empty cells between columns.
  - `indent`: whole number from 0, optional, default 0.
- `cut`: the cut. Put it last.
  - `style`: `full`, `partial` or `tear`, optional, default `full`.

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
