# Requirements Document

## Introduction

This spec amends three rules that would fail the tests once Tony publishes. It replaces parts of Requirement 1.7 of `.kiro/specs/judge-pack/requirements.md`, Requirement 3 of `.kiro/specs/judge-pack-links/requirements.md`, and the empty-section rule of `.kiro/specs/writeup-readme/requirements.md`. The approved requirements are not edited. Where this spec and those differ, this spec wins.

Nothing here may claim what is not true. No check is loosened beyond what a requirement below names.

## Glossary

- **Write_Up**: `docs/kiro-writeup.md`.
- **Own_Sections**: the three Write_Up sections Tony writes himself: "Bonus category", "Outside help" and "Other tools".
- **Placeholder**: the text `(Tony writes this)`.
- **README**: `README.md` at the repository root.
- **Not_Built_Section**: the README section "Not built yet".
- **Live_Marker**: the text between `<!-- live-site-link:start -->` and `<!-- live-site-link:end -->` in the README.

## Requirements

### Requirement 1: Tony's sections exist and are not empty

**User Story:** As Tony, I want the tests to pass both with the placeholder and with the prose I write later, so that writing my sections does not break the build.

#### Acceptance Criteria

1. THE Write_Up SHALL hold each of the Own_Sections.
2. THE body of each Own_Section SHALL NOT be empty.
3. THE link check, the outside-source check and the style check SHALL skip the Own_Sections and read every other section as before.
4. THE tests SHALL show that a Write_Up passes every check with the Placeholder, and with sample prose that has no link, is in the first person, is a plain sentence, or holds an outside link or style break.

### Requirement 2: A Not built yet line may leave

**User Story:** As Tony, I want to delete a "Not built yet" line when its item is done, so that no test fails because the line is gone.

#### Acceptance Criteria

1. THE tests SHALL NOT fail when a line of the Not_Built_Section is removed.
2. THE tests SHALL NOT name an item the Not_Built_Section must hold.
3. WHILE a line remains, THE tests SHALL still check that it is one sentence.

### Requirement 3: A live link changes only its marked line

**User Story:** As Tony, I want to add the live site link without touching any other line.

#### Acceptance Criteria

1. THE tests SHALL NOT require a separate "no live link yet" line to be present or absent with the Live_Marker's content.
2. THE tests SHALL keep the check that the Live_Marker and the video marker hold the Placeholder line or one `https` link.
3. THE tests SHALL keep the check that no live or video link stands outside its marker, and that the README says the kit is not published as a package.

## Replaces

| Earlier requirement | Now |
| --- | --- |
| writeup-readme: Own_Sections hold only the Placeholder | 1.1 to 1.4 here |
| judge-pack 1.7 and judge-pack-links 3.1, 3.2 (the "no live link yet" line follows the marker) | 3.1 here |
| judge-pack 1.7 and judge-pack Property 5 (each named item has a line; release build line) | 2.1 to 2.3 here |
