# Tickertape

This power helps you build receipts for thermal printers with the Tickertape kit. A receipt is a JSON document of parts. The kit lays it out and draws it as dots for 58 mm and 80 mm paper.

## What it covers

- Composing a receipt from the kit's standard parts and pieces
- Checking a document and seeing a picture of it before any paper is used
- Starting a third app on the kit by writing its spec first

## Where to start

- Ask to design, write or fix a receipt, and the `compose-receipt` skill walks through it.
- Ask to plan a new app on the kit, and the `start-third-app` skill writes the spec.

## Tools

The `tickertape` server has two read-only tools:

- `check_document` checks a document and reports its length on both papers, or each error with a suggestion.
- `preview_document` returns a PNG of the document for 58 or 80 mm paper.

The server's paths start at the Tickertape repository root, so open that folder in Kiro. Kiro's docs do not say which folder a Power's server runs from; this is not yet tried in a live session.
