# Requirements Document

## Introduction

Finish-up round, Groups 3 and 4. Two small page details in the Morning Paper, and the README and site made true today. It amends one rule of `.kiro/specs/judge-pack/requirements.md`: the README may state the count of reviewed stories in the release build. No other check is loosened. The approved requirements are not edited.

## Glossary

- **Waiting_Line**: the paragraph `[data-testid="machine-waiting"]` in the Morning Paper, shown before anything has printed.
- **Switch**: the Daily Haunt control, an input with `role="switch"`.
- **Looks**: the everyday look and the Daily Haunt look (`.desk.haunt`).
- **README**: `README.md` at the repository root.
- **Release_Build**: the build made with the release setting, which holds only reviewed stories.
- **Dev_Configs**: the Vite configs of `site/`, `apps/stories/` and `apps/brief/`.

## Requirements

### Requirement 1: The Waiting_Line is easy to read in both Looks

**User Story:** As a visitor with the Daily Haunt on, I want to read what the press is waiting for, so that I know to press Print paper.

#### Acceptance Criteria

1. THE Waiting_Line SHALL have a text colour with a contrast ratio of at least 4.5 to 1 against the machine background behind it, in the everyday look and in the Daily Haunt look.
2. THE Waiting_Line SHALL have a font size of at least 16 px.
3. THE Waiting_Line SHALL keep its words.

### Requirement 2: The Switch shows its state once

**User Story:** As a visitor, I want the Daily Haunt switch to show On or Off in the switch alone, so that the label is not cluttered.

#### Acceptance Criteria

1. THE Morning Paper SHALL NOT show the words "On" or "Off" as text beside the Switch.
2. THE Switch SHALL keep `role="switch"`, an accessible name that contains "Daily Haunt", and `aria-checked` that follows its state.
3. THE Switch SHALL keep the words ON and OFF drawn inside its track.

### Requirement 3: The README opens with two pictures

**User Story:** As a judge, I want to see the apps before reading, so that I know what the entry does.

#### Acceptance Criteria

1. THE README SHALL show, after the For judges list and before "How Kiro built this", a picture of the Morning Paper printing and a picture of the Story dispenser with a story out.
2. EACH picture SHALL be a PNG of 1920 by 1080 pixels under `docs/images/`, taken from the real app by `site/scripts/readme-shots.ts`.
3. THE README SHALL name each picture with alt text longer than ten characters, and every PNG in `docs/images/` SHALL be named in the README.

### Requirement 11: For judges and the live link

#### Acceptance Criteria

1. THE README SHALL open, after its title and first paragraphs, with a section "For judges" that links the site, the Morning Paper, the Story dispenser, the playground and the gallery at the address and paths of `kit/deploy/site.config.json`, says the on-screen preview needs no printer, and gives three steps for each app to see it print.
2. THE live marker SHALL hold `Live site: https://tonybatty.github.io/tickertape/` and the video marker SHALL keep its placeholder.
3. THE README MAY link pages under the site address outside the markers. No video link and no other `github.io` link may stand outside them (amends judge-pack-links Property 2).
4. EVERY repository path linked in the section SHALL exist, and every page path SHALL exist in the output of `pnpm deploy:assemble`.

### Requirement 4: The README is true about the release build

**User Story:** As a judge, I want every line to be true today.

#### Acceptance Criteria

1. THE README SHALL say that the Release_Build ships the reviewed stories, and how many per shelf.
2. THE counts it states SHALL equal the number of stories `loadStories({ release: true })` returns, in total and for each shelf.
3. THE README SHALL NOT say that no story has been reviewed.

### Requirement 5: The playground and the gallery are linked

#### Acceptance Criteria

1. THE README SHALL link the playground and the gallery of the site, with the repository paths of their pages (`site/playground/index.html` and `site/gallery/index.html`) and their addresses under the site base.
2. THE site footer SHALL link both pages, and the first screen of the site SHALL NOT.

### Requirement 6: The dev ports are distinct and documented

**User Story:** As a developer, I want to run the site and both apps together without a port clash.

#### Acceptance Criteria

1. EACH of the Dev_Configs SHALL set `server.port` and `preview.port`, with `strictPort` true for both.
2. NO port SHALL appear twice among the six.
3. THE README SHALL give each dev address with the port from its config, and SHALL say that the playground and the gallery are served by the site.

### Requirement 7: How Kiro built this is a short list

#### Acceptance Criteria

1. THE README section "How Kiro built this" SHALL keep its opening sentence and the link to `docs/kiro-writeup.md`.
2. THE section SHALL hold a list with one line for each of: the specs, the steering, the hooks, the reviewer agent, the MCP server, the Power and the night records, each linking a path.
3. EVERY path linked in the section SHALL exist in the repository.

### Requirement 8: The kit gallery sheets are collapsed

#### Acceptance Criteria

1. THE two gallery sheets SHALL stand inside one `<details>` block whose `<summary>` reads "All ten pieces".
2. THE block SHALL come after the hello and story receipts.

### Requirement 9: An Inspired by note

#### Acceptance Criteria

1. THE README SHALL hold a section "Inspired by" that credits BERG's Little Printer and Short Edition's story dispensers.
2. THE section SHALL say what Tickertape adds, using only what the repository shows: it runs in a web page, needs no cloud service of its own and no hardware of its own, is a kit anyone can use, and draws in dots.
3. THE section SHALL NOT say that Tickertape is the first or the only one.

### Requirement 10: Records

#### Acceptance Criteria

1. BEFORE and AFTER pictures of the Waiting_Line in the Daily Haunt and of the Switch SHALL be at 1920 by 1080 in `records/images/finish/g34/`.
2. A "Group 3 and 4" section SHALL be appended to `records/2026-12-03-finish-up.md`.
3. THE spec folder count in `docs/write-up-facts.md` SHALL be recounted.

## Traceability

| Tony's item | Requirement |
| --- | --- |
| 3.1 waiting line | 1.1 to 1.3 |
| 3.2 extra On/Off word | 2.1 to 2.3 |
| 4.1 two pictures | 3.1 to 3.3 |
| 4.3 nine stories, three per shelf | 4.1 to 4.3 |
| 4.3 playground and gallery | 5.1, 5.2 |
| 4.3 dev ports | 6.1 to 6.3 |
| 4.5 short list | 7.1 to 7.3 |
| 4.6 collapsed sheets | 8.1, 8.2 |
| 4.7 Inspired by | 9.1 to 9.3 |
| Pictures and record | 10.1 to 10.3 |

## Amends

| Earlier rule | Now |
| --- | --- |
| judge-pack Property 1: no number word in the README prose that no claim covers | Two claims are added: "reviewed stories" and "per shelf", checked against `loadStories({ release: true })`. |
