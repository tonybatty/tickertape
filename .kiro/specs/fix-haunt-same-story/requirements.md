# Bugfix Requirements: The Daily Haunt promises a ghost story and prints none

## Introduction

A visitor turns the Daily Haunt on and expects a ghost story. The one-minute shelf has no ghost story, so the paper prints no story at all and says so. Tony decided: the Haunt changes how the paper looks and nothing else.

## Current behaviour

- With the Haunt on, `pickStory` keeps only ghost stories on shelf 1. There are none, so the story is left out with the reason `No one-minute ghost story.`
- The README, the product steering and the morning-paper spec describe the Haunt as a ghost-story edition.

## Expected behaviour

1. With the Haunt on, the story of the day is chosen exactly as with it off, and prints the same text.
2. No reason, label, help text, page, README line or steering file says the Haunt prints a ghost story.
3. A test shows the Haunt paper carries the same story as the everyday paper for the same day.

## Unchanged behaviour

- The Haunt look, the Dark Hours sky, the moon and the countdown.
- The Story dispenser's Dark tales switch, which still puts ghost and dark tales first.
- `.kiro/steering/roadmap.md` and `unattended.md` are not edited (night brief rule).

## Requirements traceability

| Expected behaviour | Checked by |
| --- | --- |
| 1 | `apps/brief/test/receipt/haunt.property.test.ts`, `build.property.test.ts` |
| 2 | README.md, `.kiro/steering/product.md`, amendment in `.kiro/specs/morning-paper/requirements.md` |
| 3 | `apps/brief/test/receipt/haunt.property.test.ts` (Property 20, story Section and Fit equal on and off) |
