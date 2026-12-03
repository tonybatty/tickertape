# Requirements Document

## Introduction

Polish round, Group 4: three details. Story plates must read at 58 mm, the Morning Paper's weather paragraph must line up with its centred name plate, and the rain in the weather picture must sit under its cloud. Black dots only, the ink limit, 80 mm and 58 mm, and the 35 cm Morning Paper hold.

## Glossary

- **Plate**: a story's black line-dot picture, made by `pnpm stories:pictures` and kept in `story-library/pictures/`.
- **Near-black block**: a 4 by 4 dot block with at least 12 dots of ink.
- **Block contrast**: the standard deviation of the ink share of the plate's 8 by 8 dot blocks. A low value is a flat grey plate.
- **Opening paragraph**: the first body text under the name plate. In the Morning Paper and the Daily Haunt it is the weather block (picture and text).

## Requirements

### Requirement 1: Plates read at 58 mm

**User Story:** As a reader of a story receipt on 58 mm paper, I want the picture to show its subject, so that a muddy dark smear does not sit above the story.

#### Acceptance Criteria

1. WHEN a 58 mm plate is made, THE plate SHALL stay inside the ink limit (at most 35 percent ink, no near-solid band 20 mm long).
2. THE darkest 2 mm band of every 58 mm plate SHALL have at most 65 percent ink.
3. AT MOST 30 percent of the 4 by 4 dot blocks of every 58 mm plate SHALL be near-black.
4. THE block contrast of every 58 mm plate SHALL be at least 0.15.
5. WHERE a plate fails 1.2 to 1.4 at 58 mm, THE picture builder SHALL make it again with a treatment (crop, local contrast, a paler start) for 58 mm only, or the story SHALL print without a picture at 58 mm.
6. THE 80 mm plates, the story texts, the labels and the picture records' sourcing facts SHALL stay as they are.
7. A story with no picture SHALL still print without one.
8. THE picture builder SHALL stay reproducible: the same originals and treatments give the same plates.

### Requirement 2: The opening paragraph lines up with the name plate

1. THE horizontal ink centre of the weather block's rows SHALL be within 2 dots of the name plate's centre, at 80 mm and 58 mm, in the Morning Paper and the Daily Haunt.
2. THE words, the length and the ink limit of the paper SHALL not change. The Morning Paper SHALL stay within 35 cm.

### Requirement 3: The rain sits under its cloud

1. WHEN the weather picture is rain, drizzle or a storm (codes 51, 55, 63, 65, 80, 95, 99), THE ink of the rain SHALL lie within the horizontal extent of the cloud's ink, in the paper's weather picture and the ear picture, at both widths.

## Roadmap traceability

| Polish request item | Requirement |
| --- | --- |
| 1, story plates at 58 mm | 1.1 to 1.8 |
| 2, opening paragraph | 2.1, 2.2 |
| 3, rain under the cloud | 3.1 |
