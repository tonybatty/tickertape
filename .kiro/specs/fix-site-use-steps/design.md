# Design: The site's Use the kit steps leave out the browser install

## Cause

The README gained the browser step after the site copy was written.

## Change

- `site/src/copy.ts`: add `pnpm browsers` to `REPO_STEPS`.

## Correctness properties

**Property 1: The page shows the steps in order.** The built page's code lines equal the command steps, and `pnpm browsers` is a script in the root package.json. _Checks expected behaviour 1._

## Choices

- The step text is `pnpm browsers`, the root script the README names, with no Linux flag.
