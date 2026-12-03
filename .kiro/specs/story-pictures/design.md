# Design: Story pictures

## Overview

Pictures are data (`story-library/src/data/pictures.ts`), a pure check (`story-library/src/pictures.ts`), a pure plate maker (`story-library/src/picture-plate.ts`), a build-time script (`story-library/scripts/pictures.ts`) and committed plate files (`story-library/pictures/`). The Story dispenser's Vite plugin reads the plate files in Node and adds a `picture` to each story it holds. The receipt and the page use that field.

```
pictures.ts (data) --check--> usable records
        |                          |
        |   pnpm stories:pictures  v   (network, once; originals cached, not committed)
        +--> download --> jpeg-js --> grey --> makePlate(544 | 352) --> 1-bit PNG --> story-library/pictures/<id>.80.png, <id>.58.png, report.json
                                                                                         |
Vite plugin: storyPicture(id) (picture-assets.ts) --> ShownStory.picture {caption, wide, narrow}
                                                                                         |
                                       receiptParts: masthead, image, caption, blank line, title ...   |   Cover on the page
```

## Components

- `PictureRecord`, `pictureProblems`, `checkPictures`, `captionOf`, `StoryPicture`: `story-library/src/pictures.ts`. No Node import.
- `makePlate(grey, width)` and helpers: `story-library/src/picture-plate.ts`. No Node import.
- `pnpm stories:pictures [id...]`: `story-library/scripts/pictures.ts`. Adds the dev dependencies `jpeg-js` (decode) and `fast-png` (write 1-bit PNG, the version the kit already uses).
- `storyPicture(id)`: `story-library/scripts/picture-assets.ts`. Reads the plate files and returns `StoryPicture` or `undefined`.
- `renderStoriesModule(stories, pictureOf)`: `apps/stories/vite/stories-module.ts`. The second argument is new and optional.
- `pictureParts(story, paper)`: `apps/stories/src/receipt/parts.ts`. `receiptParts` takes `paper` as a new optional second argument.
- `Cover`: `apps/stories/src/ui/cover.ts`, shown by `apps/stories/src/app.ts` while the job is drawing or sending.
- `pnpm stories:check` also lists pictures that failed the rule.

## The plate

1. Crop the picture to at most 1.25 times its width in height, from the centre.
2. Area-average to the plate width (544 for 80 mm, 352 for 58 mm). A smaller source is enlarged by repeating cells.
3. Stretch the levels between the 1st and 99th percentile, unless the picture has fewer than 8 levels of range.
4. Draw the line screen: lines at 45 degrees, 6 dots apart along a row. The line thickness is the tone raised to a gamma, at most 85 percent of the period. A four-step offset along each line gives thicknesses between whole dots.
5. Test the ink limit: at most 35 percent ink, and no band 160 dots long with more than 85 percent ink over 8 rows (the kit's `findInkBand` rule). If over, add 0.3 to the gamma and draw again, up to 30 times.

Why these numbers: 544 and 352 dots are 94 and 92 percent of the 576 and 384 dot heads, so the plate has a margin and is well over half the paper. A period of 6 gives lines 0.53 mm apart, fine enough to read as engraving and coarse enough to survive a thermal head. The 35 percent ink share is a choice of this spec: the roadmap gives only the band rule, and a picture at 35 percent still prints light.

The 512 dot setting (80 mm paper with a 512 dot area) takes the 58 mm plate, 352 dots wide, so the dots are never resampled.

## Receipt layout

`masthead`, then `image` (centred), `textLine` (caption, indented to the middle), `blankLine`, then the old parts from the title on. No picture gives none of the three new parts.

## Correctness properties

Each property's test is named after it.

1. **The rule is the rule for story texts.** A picture passes exactly when `artistDied < 1956` and `firstPublished < 1931` and no other credited person died in 1956 or later. Validates: 2.1, 2.2, 2.3, 2.6.
2. **A missing fact fails.** A bad URL, an empty text field, a non-integer year or a bad tier gives `missing`. Validates: 2.4.
3. **A failed picture leaves its story with none.** A failed picture is listed by story id with every reason and is not usable. A picture for an unknown id is a problem. Validates: 2.5, 2.7.
4. **Every committed plate is inside the limits.** Each plate asset is 1-bit, 544 or 352 dots wide, at least half the paper, no taller than 1.25 times its width, and inside the ink limit. Validates: 4.1, 4.2, 4.4, 4.6.
5. **A story with no picture prints as before.** No `image` part, no extra part. Validates: 5.4.
6. **The plate sits after the masthead, with its caption.** Order: masthead, image, caption, blank line, title. The caption is `artist, year`. Validates: 5.1, 5.3.
7. **The plate fits the paper.** A 576 dot head gets the 544 dot plate, any narrower head the 352 dot plate, and the receipt builds at 384, 512 and 576. Validates: 5.2, 5.6.
8. **The cover shows the picture and the title.** The picture's text alternative is the caption. With no picture only the title shows. Validates: 6.1, 6.2, 6.3.
9. **Only a story with a usable picture carries one.** Validates: 7.1.
10. **The plate maker is deterministic, 1-bit, cropped and inside the limit.** For any picture, two runs give the same dots; every dot is 0 or 1; the height is at most 1.25 times the width; the plate is inside the ink limit. Validates: 3.6, 4.1, 4.4, 4.5.

## Testing

No test uses the network. The script is not run by a test. Tests read the committed plate files and use synthetic pictures. `pnpm stories:check` and the existing story-text checks are unchanged, so no story text can change unseen.

## Known limits

- shortcut: the cover uses the 80 mm plate on every screen, unstyled. Job 7 restyles it.
- shortcut: the picture data is inlined in the app bundle as base64 (about 0.7 MB for 19 pictures at both widths). Load them on demand if the list grows.
- A very dark picture may need many lightening steps and look pale. The record lists each.
