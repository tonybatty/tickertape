# Requirements Document

## Introduction

This spec covers night 2, job 3, parts after 3a: the Kiro write-up, a short "How Kiro built this" section at the top of the README, a plain-words paragraph about where the news and weather come from, and the same one-sentence audience line on the site's first screen. It amends `.kiro/specs/judge-pack/requirements.md` only where it says the README states no number the tests do not check: two new claims (a paper length in cm and the years of Wikimedia's retirement) join the checked claims. The approved judge-pack and judge-pack-links specs are not edited.

The write-up claims only what the repository proves. Where a fact is not in the repository, it is left out. The outside-help answer and any part about other tools stay empty for Tony.

## Glossary

- **Writeup**: `docs/kiro-writeup.md`.
- **Facts_File**: `docs/write-up-facts.md`.
- **Rules_File**: `.kiro/steering/hackathon-rules.md`.
- **README**: `README.md` at the repository root.
- **Who_For**: the one sentence saying who Tickertape is for.
- **Empty_Section**: a Writeup heading followed only by the line `(Tony writes this)`.

## Requirements

### Requirement 1: The write-up answers the rules' questions

**User Story:** As a judge, I want each question the rules suggest answered under its own heading, so that I can see how effectively Kiro was used.

#### Acceptance Criteria

1. THE Writeup SHALL hold one heading for each example question in the Write-up part of the Rules_File: Kiro IDE, CLI, Web and Crew; custom agents; agent hooks; spec-driven development; steering docs; MCP; property-based testing; Kiro powers.
2. THE Writeup SHALL hold a heading naming the category and bonus category.
3. THE Writeup SHALL open, before any of those headings, with four parts in this order: the unattended night, the reviewer agent, what surprised us, and the real bugs the property tests caught.
4. THE Writeup SHALL hold a part with a text description of the features, since the rules ask for one.

### Requirement 2: Every claim is linked

**User Story:** As a judge, I want each claim to link the file that proves it, so that I can check it.

#### Acceptance Criteria

1. THE Writeup SHALL give every paragraph and every list item outside an Empty_Section at least one link to a path in the repository.
2. THE path of every such link SHALL exist in the repository.
3. THE Writeup SHALL draw only on the Facts_File, the files in `records/` and the repository, and SHALL name no outside source.

### Requirement 3: Which Kiro product and which agent ran the nights

**User Story:** As Tony, I want the write-up to say plainly which Kiro product and which agent ran the unattended nights, so that nothing is claimed that the run records do not show.

#### Acceptance Criteria

1. THE Writeup SHALL say that Kiro Crew ran the unattended nights, and name the agents `kirocrew`, `kirocrew-worker` and `reviewer`.
2. THE Writeup SHALL give the backend `kas` with provider `acp` and the models `auto` and `claude-opus-5.5`, and SHALL say that the model `auto` resolved to is not recorded.
3. THE Writeup SHALL give the run count of the ledger for the night of 1 to 2 December and the count in the night record, and SHALL say the ledger is right.
4. THE counts in the Writeup SHALL equal the counts in `records/2026-12-03-run-audit.md`.

### Requirement 4: Empty sections for Tony

**User Story:** As Tony, I want the parts I must write myself left empty and marked, so that nothing of mine is guessed.

#### Acceptance Criteria

1. THE Writeup SHALL hold an Empty_Section for the answer about outside help.
2. THE Writeup SHALL hold an Empty_Section for any part about tools other than Kiro.
3. THE Writeup SHALL hold an Empty_Section for the bonus category answer, because the repository does not say which one Tony enters.

### Requirement 5: The write-up follows the style

**User Story:** As a reader, I want the write-up in the project's plain style.

#### Acceptance Criteria

1. THE Writeup SHALL hold no em dash, no en dash and no exclamation mark.
2. THE Writeup SHALL hold none of the words of praise the Facts_File test bans.
3. THE Writeup SHALL hold no path of a home folder.

### Requirement 6: How Kiro built this, at the top of the README

**User Story:** As a judge opening the repository, I want to see at once who this is for and how Kiro built it.

#### Acceptance Criteria

1. THE README SHALL hold a section "How Kiro built this" before the section "What is in it".
2. THE section SHALL open with the Who_For sentence: "Tickertape is for people who own a thermal receipt printer and want a small daily paper, and a story, printed from it."
3. THE section SHALL link the Writeup.
4. THE README SHALL keep the marked Live_Marker and Video_Marker of `judge-pack-links`, and SHALL keep "Not built yet" as its last section before the licence.
5. THE section SHALL name no number or number word that a test does not check.

### Requirement 7: The same sentence on the site

**User Story:** As a visitor, I want the first screen to say who Tickertape is for.

#### Acceptance Criteria

1. WHERE the site has an element with `data-slot="who-for"`, THE element SHALL hold the Who_For sentence.
2. WHERE it has none, THE site's first-screen sentence in `site/src/copy.ts` SHALL end with the Who_For sentence, and no other file of the site SHALL change.
3. THE site's text SHALL still pass the style test of `site/test/copy.property.test.ts`.

### Requirement 8: Where the news and weather come from

**User Story:** As a judge, I want the README to say in plain words where the paper's data comes from and what happens when it is missing.

#### Acceptance Criteria

1. THE README SHALL say the news comes from Wikimedia's featured feed, and that Wikimedia is retiring that feed gradually between July 2026 and June 2027.
2. THE README SHALL say the weather comes from Open-Meteo's free service, which is for non-commercial use.
3. THE README SHALL say this is a personal, non-commercial entry.
4. THE README SHALL say the paper still prints when either the weather or the news is missing, and SHALL say what the paper does with a missing part. This statement SHALL match the code and be checked by a test that builds the paper with no weather and no news.
5. THE README SHALL say the default paper length is 35 cm, and the number SHALL equal `DEFAULT_BUDGET_CM` in `apps/brief/src/receipt/store.ts`.
6. THE years of the retirement and the length SHALL be checked claims in `kit/core/test/judge-pack/judge-pack.test.ts`.

### Requirement 9: Counts stay true

**User Story:** As a judge, I want every count in the Facts_File to match the repository.

#### Acceptance Criteria

1. THE Facts_File SHALL state the number of folders in `.kiro/specs/` as it is after this spec is added.
2. THE Facts_File SHALL name `docs/kiro-writeup.md` and this spec in its first paragraph or in a fact line with a source.

## Roadmap and request traceability

| Night 2 request (job 3) | Requirement |
| --- | --- |
| Answer each example question of the rules under its own heading | 1.1, 1.2, 1.4 |
| Every claim linked to the file that proves it | 2.1 to 2.3 |
| Lead with the unattended night, the reviewer agent, what surprised us, the bugs property tests caught | 1.3 |
| Say plainly which Kiro product and which agent ran the nights; ledger 112 vs record 103 | 3.1 to 3.4 |
| Outside help and other tools left empty for Tony | 4.1 to 4.3 |
| Plain style | 5.1 to 5.3 |
| "How Kiro built this" at the top, one sentence on who it is for, Not built yet moved down, link places kept | 6.1 to 6.5 |
| Same sentence on the site's first screen | 7.1 to 7.3 |
| News and weather in plain words, non-commercial, still prints, 35 cm | 8.1 to 8.6 |
| Update judge-pack tests and facts counts | 8.6, 9.1, 9.2 |
