# Design: The README and the site do not say what each app starts with

## Cause

The defaults were only written in code.

## Change

- `README.md`: one sentence for each app.
- `site/src/copy.ts`: one sentence on `storiesLine` and on `paperLineTemplate`.

## Correctness properties

**Property 1: The card line is built from the template.** The Morning Paper card line is `paperLineFor(ids)` and holds the sentence about the Haunt. _Checks expected behaviour 2._

## Choices

- The Haunt starts on in the published (release) build only. A local build starts with it off, as the code does. The README says so; the site card says it starts on, because visitors see the published build.
