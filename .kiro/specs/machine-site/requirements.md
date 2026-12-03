# Requirements Document: The site front page in the machine look

## Introduction

Round 6, part 3. The front page `site/index.html` is restyled with the machine frame (tokens `--tt-*`, `data-look`, Grenze Gotisch, `.tt-header`, `.tt-footer`, `.tt-button`) and the new printer. Only `site/` changes. The playground and the gallery keep `style.css`. No claim on the page changes.

## Glossary

- **Front page**: `site/index.html` with `site/src/front.css`.
- **Laptop**: 900 px wide or more. **Phone**: under 600 px.
- **Look**: `data-look` on the root, `light` or `dark`.

## Requirements

### Requirement 1: Frame

1. THE Front page SHALL begin with the shared header (the name linking home, links Site, Story dispenser, Morning Paper, Site current) and end with the shared footer, using the same classes as `FrameHeader` and `FrameFooter`.
2. THE page root SHALL carry `class="tt-desk"` and a `data-look` attribute.
3. THE page SHALL open in the light look. The site has no Dark tales state, so the look stays light unless the root says otherwise. This changes no look the site opens with.

### Requirement 2: Layout

1. ON a laptop, THE Front page SHALL show two columns: the text on the left, and on the right a 560 px column with the printer and its hello receipt, then the code.
2. ON a phone, THE Front page SHALL show one column in this order: name and introduction, printer, the two app tiles, then the rest.
3. THE page content SHALL be at most 1200 px wide, with 24 px side margins (16 px on a phone). THE page SHALL not scroll sideways at 390 px.

### Requirement 3: Text

1. THE dateline SHALL be a 13 px row in secondary colour, left aligned, 16 px gaps, with no rules.
2. THE h1 "Tickertape" SHALL be Grenze Gotisch, 72 px (52 px on a phone), left aligned.
3. THE lead sentence SHALL be sans, 32 px (26 px on a phone), semibold, in a column of about 24 characters.
4. THE who-for sentence SHALL be 18 px in secondary colour, and the next paragraph 16 px in secondary colour, each at most about 60 characters a line. THE who-for element SHALL keep `data-slot="who-for"` and its exact sentence.
5. THE browser line SHALL be 14 px secondary text with no rules and no italics.

### Requirement 4: Tiles and buttons

1. THE two apps SHALL be enamel tiles side by side (stacked on a phone), 24 px padding, 20 px radius, soft shadow, with no border.
2. EACH tile SHALL show its name in Grenze Gotisch at 28 px, its description at 15 px in secondary colour, and its link as a primary key (`.tt-button`).

### Requirement 5: Code and steps

1. THE code SHALL sit in a dark rounded panel: 12 px radius, background `#2b2723`, text `#efe7da`, 12 px monospace.
2. "Use the kit from the repository" SHALL be a 20 px semibold heading, with its steps at 15 px in secondary colour.

### Requirement 6: Footer and links

1. THE footer links SHALL be plain, in secondary colour, underlined only on hover, with a hairline above the footer.
2. THE first screen SHALL NOT link to the playground or the gallery. THE footer links to both SHALL stay.

### Requirement 7: Unchanged

1. THE page SHALL keep every claim, `copy.ts` wording, the hello receipt and its feed, and the judge-pack and README tests.
2. THE page SHALL have no sideways scroll, no transition under reduced motion, and the text contrast of the tokens.
3. THE name and the nav links of the header SHALL stay at one top edge.

## Traceability

| Round 6 request line | Requirement |
|---|---|
| Two columns, 560 px column, one column on a phone | 2.1, 2.2 |
| Dateline 13 px row | 3.1 |
| Tickertape 72/52 px blackletter | 3.2 |
| Lead sentence 32/26 px, 24 characters | 3.3 |
| Who-for 18 px, next paragraph 16 px | 3.4 |
| Tiles | 4.1, 4.2 |
| Browser line | 3.5 |
| Code panel | 5.1 |
| Use the kit heading and steps | 5.2 |
| Footer | 6.1, 6.2 |
| Header and footer shared; look | 1.1 to 1.3 |
