# Requirements Document

## Introduction

Before the pages are shown to people, a first-time visitor must be able to use each of the five pages (the site, the Story dispenser, the Morning Paper, the playground and the gallery) with a screen reader, at a phone width and at a laptop width, must meet no dead link, and must see a picture and a sentence when a link to a page is pasted into a chat. This spec fixes what the check finds and adds a check that keeps it fixed. It does not restyle any page.

## Glossary

- **Pages**: the five built pages of `out/pages`: `index.html`, `stories/`, `paper/`, `playground/`, `gallery/`.
- **Widths**: 390 and 1920 CSS pixels.
- **Preview_Tags**: `<title>`, `meta name="description"`, `og:title`, `og:description`, `og:image`, `og:url` and `twitter:card`.
- **Preview_Image**: a PNG in `out/pages/previews/` named by the page, made from the finished page by `tools/prove/scripts/previews.ts`.

## Requirements

### Requirement 1: No serious accessibility problem

**User Story:** As a visitor who uses a screen reader, I want every control to have a name and every page its landmarks, so that I can use each page.

#### Acceptance Criteria

1. WHEN axe-core runs on each of the Pages at each of the Widths, THE page SHALL have no violation of impact serious or critical.
2. THE Story dispenser's length buttons SHALL have an accessible name that contains their visible text.
3. THE Pages SHALL each have one banner landmark.

### Requirement 2: No broken link

**User Story:** As a visitor, I want every link on a page to lead somewhere.

#### Acceptance Criteria

1. THE in-page, relative and site-absolute links of each of the Pages SHALL resolve to an element or a file of `out/pages`.
2. THE external links of each of the Pages SHALL be recorded in the stage record and SHALL NOT be fetched by a test.

### Requirement 3: First load is measured

**Acceptance Criteria**

1. THE stage record SHALL give, for each of the Pages at each of the Widths with the cache off, the number of requests, the transfer size and the load time.
2. THE script `tools/prove/scripts/a11y-report.ts` SHALL print those numbers and the axe counts.

### Requirement 4: A link preview on each page

**User Story:** As someone who pastes a link to a page in a chat, I want the chat to show a title, a sentence and a picture.

#### Acceptance Criteria

1. EACH of the Pages SHALL have all of the Preview_Tags with a non-empty value.
2. THE `og:image` of each of the Pages SHALL be an absolute `https://tonybatty.github.io/tickertape/previews/<page>.png` URL, and that file SHALL exist in `out/pages` and be a PNG of at least 1200 by 630 pixels.
3. THE `og:url` of each of the Pages SHALL be that page's own absolute URL under `https://tonybatty.github.io/tickertape/`.
4. THE Preview_Images SHALL be made from the finished pages by a committed script, and SHALL be pictures of the pages as they ship.

### Requirement 5: A check keeps it so

**Acceptance Criteria**

1. THE test `tools/prove/test/a11y-speed-previews.browser.test.ts` SHALL check Requirements 1.1, 2.1 and 4.1 to 4.3 on a build of the pages as the publish workflow builds them.
2. THE test SHALL use no network beyond `127.0.0.1`.
3. THE `@axe-core/playwright` dev dependency (MPL-2.0, with `axe-core`) SHALL be named in `NOTICE`.
