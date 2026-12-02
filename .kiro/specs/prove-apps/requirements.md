# Requirements Document

## Introduction

Prove-apps checks the three published pages as a visitor meets them. It builds the site, the Story dispenser and the Morning Paper as the publish workflow does, assembles them into one Artifact, serves it on 127.0.0.1 under the site base, and drives it in headless Chromium. It adds one test file and one script. It fixes any bug it finds, in the app or kit where the bug is, with a test for each fix.

## Glossary

- **Artifact**: the folder `out/pages` that `pnpm deploy:assemble` writes.
- **Base**: the site path, `/tickertape/`, from `kit/deploy/site.config.json`.
- **Address**: one of `/tickertape/`, `/tickertape/stories/`, `/tickertape/paper/`.
- **Laptop**: a 1366 by 768 viewport. **Phone**: a 390 by 844 viewport.
- **Receipt**: the paper drawn on the screen printer after a print.
- **Prover**: the test in `tools/prove/test/prove.browser.test.ts`.

## Requirements

### Requirement 1: The Artifact is built as the publish workflow builds it

**User Story:** As Tony, I want to know the published folder is sound before anyone publishes it.

#### Acceptance Criteria

1. THE Prover SHALL build the site, the Story dispenser and the Morning Paper with `TICKERTAPE_RELEASE=1` and a commit and date, then run the assembly script on the three folders, into a scratch folder.
2. THE Prover SHALL run `checkArtifact` on the assembled files and fail on any defect.
3. THE Prover SHALL serve the Artifact on 127.0.0.1 under the Base, as GitHub Pages does: a folder address gives its `index.html`, and a missing address gives `404.html` with status 404.

### Requirement 2: Each address prints a receipt online

**User Story:** As a visitor, I want to land on a page and see a receipt print.

#### Acceptance Criteria

1. WHEN the site is opened at the Laptop and at the Phone size, THE page SHALL draw its receipt on the screen printer with ink in it, with no click.
2. WHEN the Story dispenser is opened and "Print a 5 minute story" is pressed, at both sizes, THE page SHALL show "Your story is ready to read." and a receipt with ink in it.
3. WHEN the Morning Paper is opened and its print button is pressed, at both sizes, with weather and news answered by route fakes, THE page SHALL reach the done state and show a receipt with ink in it.
4. THE Prover SHALL fail on any request to a host other than 127.0.0.1, on any page error, and on any console error.
5. THE page SHALL have no horizontal scroll at either size.

### Requirement 3: The apps work offline

**User Story:** As a visitor on a train, I want a page I opened once to print again with no signal.

#### Acceptance Criteria

1. WHEN an app has been loaded online with service workers allowed, THE Prover SHALL wait until the worker for that app is active and controls the page.
2. WHEN the context is then set offline and the app is reloaded, THE app SHALL load and print a receipt as in Requirement 2.
3. THE site SHALL register no service worker. WHEN the site is reloaded offline, THE Prover SHALL record what the browser shows, and the test SHALL assert that outcome.

### Requirement 4: Refresh, deep links and missing pages

**User Story:** As a visitor, I want a pasted address or a refresh to work, and a wrong address to say so.

#### Acceptance Criteria

1. WHEN each Address is opened by pasting it into a fresh page and then refreshed, THE page SHALL load with status 200 and show its receipt area.
2. WHEN an address under the Base that has no file is opened, THE server SHALL answer 404 with `404.html`, and the page SHALL say it could not find the page and link to the Base.
3. THE 404 page SHALL work at a depth of three folders, so its links and styles do not depend on the address that was asked for.

### Requirement 5: Fixes carry tests

**User Story:** As Tony, I want each bug fixed once and kept fixed.

#### Acceptance Criteria

1. WHEN the Prover finds a defect, THE fix SHALL be made where the bug is, and SHALL come with a test that fails on the old code.
2. THE work SHALL NOT weaken, skip or delete any existing test.
3. THE work SHALL NOT change the drop cap look or the Halloween tick mark.

### Requirement 6: Visible items from the reviewers' Can wait lists

**User Story:** As a judge, I want to see no rough edges that were known.

#### Acceptance Criteria

1. THE work SHALL fix each Can wait item that shows on screen or on paper, with a test.
2. THE record SHALL list each item fixed and each item skipped, with one line why.

### Requirement 7: The morning record

#### Acceptance Criteria

1. THE work SHALL write `records/2026-12-02-prove-apps.md` with what was driven, what broke, what was fixed, the Can wait items fixed and skipped, and the exact commands to run each app here, in dev and in built preview.
2. THE package SHALL have a script `prove` that runs the Prover alone, and `pnpm test` SHALL run the Prover.
