# Requirements: Story pictures

## Introduction

Each story can carry its own picture. The picture is an old engraving, lithograph, print or photograph that is in the public domain. It prints as black dots made of lines, at 80 mm and at 58 mm, inside the ink limit. A story with no picture prints as it does today.

This is Job 5 of night 2 (`records/2026-12-03-night-build-2.md`, `records/2026-12-03-story-pictures.md`). Job 4 will restyle the story receipt later and job 7 will restyle the Story dispenser page. This spec keeps both changes small.

## Glossary

- **Picture record**: one entry in `story-library/src/data/pictures.ts`.
- **Plate**: the processed picture as it prints on the story receipt.
- **Plate asset**: a 1-bit PNG file in `story-library/pictures/`, one for 80 mm paper and one for 58 mm paper.
- **Line screen**: a pattern of parallel lines whose thickness follows the tone of the picture. It has dots and no grey.
- **Ink limit**: no more than 35 percent of the plate's dots are ink, and no near-solid band (more than 85 percent ink over 8 rows) runs 20 mm or longer.
- **Caption**: one line under the plate: the artist's name, a comma and the year first published.

## Requirements

### Requirement 1: Picture records

**User story:** As a maintainer, I want every picture recorded with where it came from, so that anyone can check that it is in the public domain.

#### Acceptance criteria

1. THE story library SHALL define a `PictureRecord` with these fields: `id` (the story's id), `fileUrl`, `sourceUrl`, `artist`, `artistDied`, `firstPublished`, `publication`, `publicDomain` and `tier`.
2. THE `tier` SHALL be `"A"` (drawn for this tale in the same book), `"B"` (drawn for this tale in another book) or `"C"` (a period picture of the subject).
3. WHERE a picture has other credited people, such as an engraver, THE record SHALL list each with a name and a year of death in `alsoCredited`.
4. THE file `story-library/src/data/pictures.ts` SHALL hold one record for each of the 19 pictures in `records/2026-12-03-story-pictures.md`, with the values given there.

### Requirement 2: The rule

**User story:** As a maintainer, I want the same rule for pictures as for story texts, so that nothing ships that might still be in copyright.

#### Acceptance criteria

1. WHEN `artistDied` is 1956 or later, THE check SHALL report the picture as failed with the reason `died-too-late`.
2. WHEN `firstPublished` is 1931 or later, THE check SHALL report the picture as failed with the reason `published-too-late`.
3. WHEN a person in `alsoCredited` died in 1956 or later, THE check SHALL report the picture as failed with the reason `died-too-late`.
4. WHEN `fileUrl` or `sourceUrl` is not an `https://` address, or `artist`, `publication` or `publicDomain` is empty, or `artistDied` or `firstPublished` is not a whole number, or `tier` is not A, B or C, THE check SHALL report the picture as failed with the reason `missing`.
5. WHEN the `id` of a picture is not the id of a story, THE check SHALL report a problem that names the id.
6. THE check SHALL list every reason for a picture, not only the first.
7. WHEN a picture fails, THE story SHALL have no picture, and the check SHALL name the story and each reason, so the record of the night can list it.
8. THE check SHALL be a pure function with no file, network or clock.

### Requirement 3: The build-time script

**User story:** As a maintainer, I want one command that fetches and converts the pictures, so that the assets can be made again from the records.

#### Acceptance criteria

1. THE command `pnpm stories:pictures` SHALL, for each picture that passes the check, download `fileUrl`, convert it to a plate for 80 mm and a plate for 58 mm, and write both plate assets and a report of the result.
2. THE script SHALL be the only code of this spec that uses the network. THE downloaded originals SHALL be kept in `story-library/.cache/pictures/`, which git ignores, and SHALL NOT be committed.
3. WHEN a file is already in the cache, THE script SHALL use it and not download it again.
4. WHEN a download or a conversion fails, THE script SHALL report the story id and the reason, write no asset for it, and go on with the other pictures.
5. THE script SHALL write `story-library/pictures/report.json`, with for each picture: the ink share at each width, the number of lightening steps used, and whether the ink limit is met.
6. THE same original and the same settings SHALL give the same asset bytes.

### Requirement 4: The plate

**User story:** As a reader, I want the picture to print as clean black lines, so that it looks like an engraving and prints on any thermal printer.

#### Acceptance criteria

1. THE plate SHALL be 1-bit: every dot is ink or paper, with no grey.
2. THE plate for 80 mm paper SHALL be 544 dots wide and the plate for 58 mm paper SHALL be 352 dots wide. Each SHALL be at least half the width of its paper (576 and 384 dots).
3. THE plate SHALL be made by a line screen: parallel lines at 45 degrees, 6 dots apart, thicker where the picture is darker.
4. THE plate SHALL keep the picture's proportions. THE plate SHALL be no taller than 1.25 times its width. WHEN the picture is taller, THE script SHALL crop it to that height from the centre.
5. WHEN the plate is over the ink limit, THE script SHALL lighten the picture in steps until the plate is inside the limit, and SHALL record the number of steps.
6. EVERY plate asset in the repository SHALL be inside the ink limit.
7. THE plate assets SHALL be committed. THE originals SHALL NOT.

### Requirement 5: The story receipt

**User story:** As a reader, I want the picture at the top of my story, with a caption, so that the story looks like a page of a book.

#### Acceptance criteria

1. WHEN a story has a picture, THE story receipt SHALL show the plate after the masthead and before the title, centred, with the caption in the middle of the line under it, and one blank line after the caption.
2. THE plate used SHALL be the 80 mm plate when the print head is 576 dots wide, and the 58 mm plate when it is narrower.
3. THE caption SHALL be the artist's name, a comma, a space and the year first published, such as `Harrison Weir, 1867`.
4. WHEN a story has no picture, THE story receipt SHALL be the same parts as before this spec, and no stand-in picture SHALL print.
5. THE story's title, byline, text and every label SHALL be unchanged.
6. THE receipt SHALL be built from the same kit parts as before (`image` and `textLine` are added), so job 4 can restyle it.

### Requirement 6: The Story dispenser page

**User story:** As a visitor, I want to see the picture and title of the story while it prints, so that the wait is pleasant.

#### Acceptance criteria

1. WHEN a story prints, THE page SHALL show a cover above the paper with the story's picture and its title.
2. WHEN the story has no picture, THE cover SHALL show the title only.
3. THE picture SHALL have a text alternative that is the caption.
4. THE cover SHALL not make the page scroll sideways at a phone width, and SHALL not move.
5. THE cover SHALL use the page's existing colours, so the contrast test still passes.
6. WHEN no story is printing, THE page SHALL show no cover.

### Requirement 7: The build

**User story:** As a maintainer, I want the pictures in the app only for stories that are in the build.

#### Acceptance criteria

1. THE app's build SHALL give each story it holds the picture record's caption and the two plate assets, as base64 PNG data with width and height, when the story has a usable picture.
2. THE release build SHALL hold a picture only for a story that it holds.
3. THE app SHALL NOT fetch any picture when it runs.

### Requirement 8: Tests and limits

#### Acceptance criteria

1. NO test of this spec SHALL use the network.
2. NO story text, title or label SHALL change. THE hash of every story text SHALL still match.
3. `pnpm test` SHALL pass.
4. THE spec SHALL end with a record in `records/` that lists the pictures that failed, the pictures that were lightened, and the choices made.

## Where each ask comes from

| Ask in `NIGHT2-REQUEST.md` (Job 5) | Requirement |
| --- | --- |
| Each story can carry its own picture | 1.1, 5.1 |
| Record file link, source page, artist, year artist died, year first published | 1.1, 1.4 |
| Same rule as story texts: artist died before 1956, first published before 1931 | 2.1, 2.2, 2.3 |
| A picture that fails leaves that story without one, said in the record | 2.7, 8.4 |
| At least half the paper width | 4.2 |
| Black dots made of lines, inside the ink limit, lighten if needed | 4.1, 4.3, 4.5, 4.6 |
| A story with no picture prints without one, no stand-in | 5.4 |
| Story dispenser shows the picture and title as a cover while it prints | 6.1, 6.2 |
| Download into the repo with a build-time script; commit small assets, not originals | 3.1, 3.2, 4.7 |
| 80 mm and 58 mm | 4.2, 5.2 |
| Tests never use the network | 8.1 |
| Do not change story text or labels | 5.5, 8.2 |
