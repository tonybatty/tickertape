# Tickertape: tech

## Stack

- TypeScript
- PNPM workspace
- Node 22

## Apps

- Vue 3 and Vite.
- Installable and usable offline.

## Core

- No DOM. The core runs in Node.
- Output is one page of dots, sent to the printer as raster.
- Text uses the kit's own bitmap font, Spleen.
- One bundled QR library.

## Runtime

Nothing is fetched from a CDN when the product runs. Every asset is bundled.

## Determinism

The same document and profile always give the same dots and the same bytes.

## Tests

- Vitest, with fast-check for property tests.
- Tests need no printer and no network. The browser tests need Playwright's Chromium: run `pnpm browsers` once after `pnpm install` (it downloads Chromium, so that one step needs the network).
- Tests pass in a full clone, a shallow clone and a copy with no git history. A test that needs git history reads it from a committed record, such as `docs/write-up-facts.git.json`, and checks that record against git only in a full clone.

## Out of scope

Star printers are not supported.
