# Requirements Document

## Introduction

This spec amends the write-up and facts rules of `.kiro/specs/writeup-readme/requirements.md`, `.kiro/specs/judge-pack/requirements.md` and `.kiro/specs/judge-pack-publish-rules/requirements.md` for the finish-up round of 3 December 2026 (Group 5). The approved requirements are not edited. Where this spec and those differ, this spec wins.

Nothing here may claim what is not true. A feature is "ran live" only where a record or the usage ledger shows a run. Tony's three sections stay as they are.

## Glossary

- **Write_Up**: `docs/kiro-writeup.md`.
- **Facts_File**: `docs/write-up-facts.md`.
- **Snapshot**: `docs/write-up-facts.git.json`, made by `computeSnapshot` in `kit/core/test/judge-pack/history.ts`.
- **Feature_Table**: the table in the Write_Up's first section, with one row for each Kiro feature.
- **Features**: specs, steering, hooks, the reviewer agent, skills, the MCP server, the Power and Kiro Crew.
- **Own_Sections**: "Bonus category", "Outside help" and "Other tools".
- **Last_Commit**: the last commit of master when the counts were taken, `402e10c`.
- **Plan_Facts**: the Facts_File lines whose only source is the night plan, which git ignores.

## Requirements

### Requirement 1: The Write_Up opens with a summary and a table

**User Story:** As a judge, I want a short summary and one table of every Kiro feature first, so that I see what was used and what ran before I read the detail.

#### Acceptance Criteria

1. THE Write_Up SHALL open with the section "Summary for judges", before "What Tickertape does".
2. THE section SHALL hold a short summary, then the Feature_Table.
3. THE Feature_Table SHALL have one row for each Feature, and each row SHALL say what the Feature did, link a file of the repository that shows it, and say "ran live" or "built, not yet run".
4. A row SHALL say "ran live" only when the row's links include a record or the run audit that shows a run. Otherwise it SHALL say "built, not yet run".

### Requirement 2: The write-up says which tool did which work

**User Story:** As Tony, I want the write-up to say that the Kiro IDE was used for the early planning and specs, and Kiro Crew for the nights and the rounds of 3 December, with the record for each.

#### Acceptance Criteria

1. THE Write_Up SHALL say that, as Tony states, the Kiro IDE was used for the early planning and the specs, and SHALL link the earliest steering and spec files that show that work.
2. THE Write_Up SHALL say that Kiro Crew ran the unattended nights and the rounds of 3 December, and SHALL link a record for the first night, night 2, round 3, the polish round and the finish-up round.

### Requirement 3: The rounds of 3 December are covered, in plain words

**User Story:** As a judge, I want the write-up to cover what happened after the first night, stated plainly.

#### Acceptance Criteria

1. THE Write_Up SHALL have a part that covers night 2, round 3, the polish round and the finish-up round, each with a link to its record.
2. THE Write_Up SHALL state what happened with links. Its opening text SHALL NOT hedge about what the repository does not say.
3. THE Own_Sections SHALL stay exactly as they are.

### Requirement 4: The counts are true at the Last_Commit

**User Story:** As a judge, I want every count to match the repository.

#### Acceptance Criteria

1. THE Facts_File SHALL state the commits at the Last_Commit, with the count for each day of 30 November, 1, 2 and 3 December.
2. THE Facts_File SHALL state the property tags and the specs they cover at the Last_Commit, the number of spec folders, and the test files and tests of a full `pnpm test`.
3. THE Snapshot SHALL be made again by `computeSnapshot`, and on a full clone a test SHALL check it against git.
4. THE README SHALL state the same counts, and a test SHALL check each against the Facts_File and the Snapshot.
5. THE record SHALL list the command for each count.

### Requirement 5: Plan facts stand apart

**User Story:** As a judge, I want the facts that no file in the repository can check to be easy to find.

#### Acceptance Criteria

1. THE Facts_File SHALL hold each Plan_Fact under the heading "Facts whose only source is the ignored night plan", and nowhere else.
2. THE heading SHALL be followed by a sentence that says the night plan is not in git.
3. THE Write_Up SHALL NOT cite the night plan outside the Own_Sections.
