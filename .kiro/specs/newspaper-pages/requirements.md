# Requirements Document: Newspaper pages

## Introduction

The site (`site`), the Story dispenser (`apps/stories`) and the Morning Paper (`apps/brief`) look like three products: two are dark and one is a light page of plain browser controls. This spec gives them one newspaper look from one shared stylesheet, `kit/web/src/newspaper.css`, exported as `@tickertape/web/newspaper.css`. All three keep the press from `kit/web/src/press.css`. The playground and the gallery are not changed. Night 2 request, Job 7.

## Glossary

- **Stylesheet**: `kit/web/src/newspaper.css`.
- **Tokens**: the custom properties on `:root` in the Stylesheet, named `--np-*`.
- **Name plate**: the page name in blackletter, class `np-plate`.
- **Wood key**: a button with class `np-key`, drawn as a block of wood type.
- **Slot**: the element with `data-slot="who-for"` on the site's front page. Job 3b puts the who-for sentence in it.
- **Front page**: `site/index.html`, not the playground and not the gallery.

## Requirements

### Requirement 1: One stylesheet and its tokens

**User Story:** As a visitor, I want the three pages to look like one product, so that I know they belong together.

1. THE Stylesheet SHALL define the Tokens: light newsprint, ink, rules, red ink, wood, and a dark set under the class `np-haunt`.
2. THE three pages SHALL import the Stylesheet by the package name `@tickertape/web/newspaper.css`.
3. WHEN the Stylesheet is built, THE page SHALL make no request to another host.

### Requirement 2: Type

1. THE Stylesheet SHALL load a blackletter face for name plates, a condensed face for headlines and an old style serif for reading text, as web fonts from this repository.
2. THE faces SHALL be UnifrakturCook, Bebas Neue and IM Fell English, copied from `kit/core/src/raster/type/fonts/`.
3. EACH font file SHALL sit beside its `OFL.txt` in `kit/web/src/fonts/`, and the built stylesheet SHALL keep a legal comment that names the three licences.
4. WHILE a face has not loaded, THE page SHALL show a system face (`font-display: swap`).

### Requirement 3: Readable and still

1. EVERY pair of text colour and background colour in the Tokens SHALL have a contrast of 4.5 to 1 or better, in the day look and in the haunt look.
2. THE Wood key and every other control SHALL show a focus ring of at least 2 px when reached by keyboard.
3. WHEN the visitor prefers reduced motion, THE pages SHALL have no transition and no animation. The press keeps its own rule.
4. AT a window 390 px wide, EACH page SHALL have no sideways scroll.

### Requirement 4: The site front page

1. THE Front page SHALL show a name plate "Tickertape", a date line with today's date between rules, a lead story that says what Tickertape is, and the press printing a sample receipt.
2. THE Front page SHALL keep its one `h1`, its `lede` sentence, its two app cards, the browser line, the code, the steps and the footer.
3. THE Front page SHALL hold the Slot in its first screen, with the placeholder sentence "Tickertape turns a thermal receipt printer into a small daily paper and a story dispenser."
4. NO link in the first screen of the Front page SHALL point to the playground or the gallery.
5. THE playground and the gallery SHALL keep `site/src/style.css` and SHALL not change.

### Requirement 5: The Morning Paper page

1. THE settings form SHALL read like an order to the composing room: a heading "Order to the composing room", a line that tells the compositor to set the paper to these orders, and one order to a ruled line.
2. THE paper SHALL sit beside the settings on a laptop.
3. AT phone width, NO box inside the page SHALL scroll: the paper belongs to the page.
4. THE page SHALL keep fetching the weather and the news when it opens, and the Print button SHALL stay in view on a phone.

### Requirement 6: The Story dispenser page

1. THE 1, 3 and 5 minute buttons SHALL be Wood keys: condensed type on wood, with a thick edge.
2. WHEN a key is pressed down, THE key SHALL sit lower and its edge SHALL thin.
3. THE page SHALL keep the wide machine at laptop width and the picture cover from job 5.

### Requirement 7: Not changed

1. THE receipts SHALL not change.
2. THE site SHALL not gain the README sentence. That is job 3b.

## Roadmap answers

Job 7 of the night 2 request has no roadmap stage. Each line of the request maps to a requirement:

| Night 2 request, job 7 | Requirement |
|---|---|
| One newspaper style on all three pages | 1, 2 |
| Site: name plate, date line, lead story, press printing | 4.1 |
| Morning Paper: settings as an order, paper beside, no scrolling window on a phone | 5 |
| Story dispenser: 1, 3, 5 minute wood type that feels like machine buttons | 6 |
| Playground and gallery untouched, off the first screen | 4.4, 4.5 |
| Contrast, phone width, reduced motion | 3 |
| Fonts with licence files | 2 |
