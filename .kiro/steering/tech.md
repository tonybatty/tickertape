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
- Text uses the kit's own bitmap font.
- Spline is used for type.
- One bundled QR library.

## Runtime

Nothing is fetched from a CDN when the product runs. Every asset is bundled.

## Determinism

The same document and profile always give the same dots and the same bytes.

## Tests

- Vitest, with fast-check for property tests.
- Tests pass with no browser, printer, or network.

## Out of scope

Star printers are not supported.
