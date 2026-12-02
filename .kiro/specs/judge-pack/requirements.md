# Requirements Document

## Introduction

The judge pack is what a judge reads first, and what Tony reads when he writes the submission. It has four parts: a new `README.md`, a tidy `docs/research/`, `docs/write-up-facts.md`, and the stage record. It adds no kit or app code. Its only code is tests.

The judge has no printer. Everything in the README works on the screen printer.

Nothing here may claim what is not true. There is no live link yet, no video link, and the kit is not a published package.

## Glossary

- **README**: `README.md` at the repository root.
- **Receipt_Pictures**: the PNG files in `docs/images/`.
- **Research_Folder**: `docs/research/`.
- **Facts_File**: `docs/write-up-facts.md`.
- **Stage_Record**: `records/2026-12-02-judge-pack.md`.
- **Plan_Credits**: the "Credits" table of the orchestrator's night plan, copied into the Facts_File.

## Requirements

### Requirement 1: The README for a judge with no printer

**User Story:** As a judge with no printer, I want to see what Tickertape is and try it in a few minutes, so that I can judge it without hardware.

#### Acceptance Criteria

1. THE README SHALL say what Tickertape is (a kit that prints from a web page to thermal receipt printers) and name the kit and the two apps, the Story dispenser and the Morning Paper.
2. THE README SHALL name the category, Skeleton Crew, and name the two app folders `apps/stories` and `apps/brief`.
3. THE README SHALL show at least four Receipt_Pictures, each with a caption that says what made it.
4. THE README SHALL give the commands to run each app and the site on the judge's own computer, each one the `dev` script of a package, with the address to open.
5. THE README SHALL say how to make a receipt picture from a document with `pnpm receipt:preview`.
6. THE README SHALL have a "Not built yet" section with one plain line for each thing that is not built or not tried.
7. THE README SHALL NOT give a live link, a video link, or say the kit is a published package. It SHALL say that no live link exists yet.
8. THE README SHALL say that the release build holds no story until Tony has reviewed one, and that the local build holds the first-choice stories.
9. THE README SHALL keep the Install, Run the tests and Licence parts it has now.

### Requirement 2: Every number is true

**User Story:** As Tony running the release check, I want every number in the README to match the repository, so that item 7 passes.

#### Acceptance Criteria

1. EVERY number in the README outside code blocks, inline code and links SHALL be one of a fixed list of claims, and a test SHALL compare each claim with the repository.
2. THE claims SHALL include the count of stories in the local build, the count of stories stored, the count of shelves, the count of kit pieces, the count of apps, the Node version, the two paper widths and the count of agent hooks.
3. A number that is not in the list of claims SHALL fail the test.

### Requirement 3: Pictures of real receipts

**User Story:** As a judge, I want to see real receipts made by the kit, so that I know what comes out of it.

#### Acceptance Criteria

1. EVERY Receipt_Picture SHALL be a PNG in `docs/images/`.
2. A Receipt_Picture SHALL be either a byte copy of a committed golden image, or the output of `pnpm receipt:preview` on a document committed in `docs/images/`.
3. A test SHALL prove each copy is byte-equal to its golden, and each rendered picture is byte-equal to what `previewDocument` gives now.
4. NO picture SHALL come from anything outside this repository.

### Requirement 4: Research without private paths

**User Story:** As a judge opening `docs/research/`, I want notes that read as part of the project, so that nothing points at Tony's machine or at a private brief.

#### Acceptance Criteria

1. NO file in the Research_Folder SHALL contain `/Users/`.
2. NO file in the Research_Folder SHALL contain the words "the brief", in any case.
3. THE facts in those files SHALL stay: only the wording around local paths and the brief changes.

### Requirement 5: Facts for the write-up

**User Story:** As Tony, I want the facts in one file, each with its source, so that I write the write-up without searching.

#### Acceptance Criteria

1. THE Facts_File SHALL be facts only. EACH fact SHALL end with its source: a record in `records/`, a commit hash, or a path in the repository. The test checks that each named record and path exists and each hash is in the git history.
2. THE Facts_File SHALL have these parts, in this order: what each stage's property tests caught; what surprised us; what was built unattended and what in chat; the reviewer agent and the parallel workers; specs, steering, hooks, skills, the mcp-server and the Power; credits by stage.
3. THE Facts_File SHALL hold no pitch and no word of praise. A test checks a list of praise words.
4. THE credits part SHALL copy the Plan_Credits table, SHALL have a total equal to the sum of the rows, and SHALL say which runs could not be counted.
5. WHERE a record did not note what a property test caught, THE Facts_File SHALL say "not recorded" and SHALL NOT invent a finding.

### Requirement 6: The stage record

**User Story:** As the maintainer, I want a record of this stage like every other.

#### Acceptance Criteria

1. THE Stage_Record SHALL give the branch, the test command, the pass counts, what each file holds, and what was not checked.

## Roadmap traceability

| Roadmap answer (Stage 10, finish-early item 4) | Requirement |
| --- | --- |
| A README for a judge with no printer, with pictures of real receipts | 1.1 to 1.5, 3.1 to 3.4 |
| Not-built things listed under "not built yet", one honest line each | 1.6 |
| Every number the README states matches the repository (release check item 7) | 2.1 to 2.3 |
| No path from Tony's machine and no "the brief" in `docs/research/` | 4.1, 4.2 |
| Facts from `records/`, facts only, Tony writes the words | 5.1 to 5.5 |
| Nothing untrue: no live link, no video link, kit not published | 1.7 |
