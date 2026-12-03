# Bugfix Requirements: The site's Use the kit steps leave out the browser install

## Introduction

The README tells a developer to run `pnpm browsers` after `pnpm install`, because the tests open Playwright's Chromium. The site's steps go from `pnpm install` straight to `pnpm test`, so a visitor who follows them sees the browser tests fail.

## Current behaviour

- `REPO_STEPS` in `site/src/copy.ts` has clone, install, test, then the prose step.

## Expected behaviour

1. The command steps are clone, `pnpm install`, `pnpm browsers`, `pnpm test`, in that order, and the page shows each one.

## Unchanged behaviour

- The prose step, the repository address, and every other word on the page.

## Requirements traceability

| Expected behaviour | Checked by |
| --- | --- |
| 1 | `site/test/copy.unit.test.ts`, `site/test/built-page.test.ts`, `site/test/claims.property.test.ts` (every pnpm command names a real script) |
