# Design Document

## Overview

Page changes in `apps/brief/src/ui/` (`machine.css`, `Form.ts`, `text.ts`). Port settings in the three Vite configs. README text and two pictures. One script, `site/scripts/readme-shots.ts`, makes the README pictures and the before and after pictures of the record. It builds each app, serves it with `vite preview`, and drives Chromium at 1920 by 1080 with fixture weather and news, as `site/scripts/page-shots.ts` does.

- The Waiting_Line took its colour from a fixed dark value that sat on the dark Daily Haunt machine. It now takes `var(--ink)`, which the desk sets for each look, and a font size of 1.15rem.
- The hint span after the label is removed, with `hauntOn` and `hauntOff` from `text.ts`. The label stays the accessible name.
- Ports: site 5173, Story dispenser 5174, Morning Paper 5175 for `server`, and 4173, 4174, 4175 for `preview`, all with `strictPort: true`. The playground and the gallery are pages of the site, so they share its port.
- README: pictures at the top, the short list, `<details>` for the two sheets, "Inspired by", the playground and gallery links, and the release count. The "No story has been reviewed yet" line in Not built yet is removed, because it is false.

## Correctness properties

### Property 1: The Waiting_Line is readable in both Looks
In Chromium the computed text colour against the computed machine background gives at least 4.5 to 1 in each Look, and the computed font size is at least 16 px. Validates: Requirements 1.1 to 1.3.

### Property 2: The Switch shows its state once
No text node beside the Switch reads On or Off. The Switch has the role, the name and `aria-checked`, and its track still draws ON and OFF. Validates: Requirements 2.1 to 2.3.

### Property 3: The README pictures are real
The first pictures are 1920 by 1080 PNGs in `docs/images/`, before the first second-level heading. Validates: Requirements 3.1 to 3.3.

### Property 4: The release counts are true
The README states the reviewed total and the count per shelf, and both equal `loadStories({ release: true })`. Validates: Requirements 4.1 to 4.3.

### Property 5: The site pages are linked
The README links the two pages and their paths exist. The footer links them, the first screen does not. Validates: Requirements 5.1, 5.2.

### Property 6: No two dev ports are the same
The six ports read from the Dev_Configs are distinct, strict, and the README gives the same dev addresses. Validates: Requirements 6.1 to 6.3.

### Property 7: The list, the details block and the note
Every linked path in "How Kiro built this" exists, the seven items are present, the sheets are inside the `<details>` block, and "Inspired by" credits both and claims no first. Validates: Requirements 7.1 to 7.3, 8.1, 8.2, 9.1 to 9.3.

## Testing

- `apps/brief/test/e2e/finish-g3.e2e.test.ts` (Properties 1 and 2), run with the app tests.
- `kit/core/test/judge-pack/finish-readme.test.ts` (Properties 3, 4, 5, 6 and 7).
- `kit/core/test/judge-pack/judge-pack.test.ts`: two claims added (amendment).
- The test run is `pnpm test`.
