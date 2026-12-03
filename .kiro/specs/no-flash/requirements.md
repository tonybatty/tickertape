# Requirements: No flash between the pages

Round 7, group C (ROUND7-REQUEST.md, "C. No flash when moving between the three pages"). Moving from the Story dispenser to the Morning Paper shows a bright empty page for about 150 ms, because the Morning Paper draws its header and title from script and sets its look from script. Moving from the site to the Story dispenser cuts hard from light to dark. This part changes only what each page's HTML and head do before first paint. It never touches a receipt document, a story, or the printer drawing.

## Requirements

### 1. The look before first paint

**User story:** A visitor who keeps Dark tales on, or the Daily Haunt, opens the Story dispenser or the Morning Paper and sees a dark page from the first frame, not a light page that turns dark when the script runs.

1. EACH of `site/index.html`, `apps/stories/index.html` and `apps/brief/index.html` SHALL start its `<head>` (after `<meta charset>` and the viewport) with a short inline script that picks the look before the first paint.
2. THE site script SHALL set `data-look="light"` on the root. THE site has no saved look, so it keeps opening light.
3. THE Story dispenser script SHALL read the key `stories.settings` from `localStorage` (the key `settingsKey("stories", "settings")` gives), take the boolean `darkTales` from its JSON, and use dark when it is true or when nothing valid is saved. This is the default the app has today.
4. THE Morning Paper script SHALL read the key `paper.haunt` (`settingsKey("paper", "haunt")`), and use dark when it is the boolean true. When nothing valid is saved it SHALL use the build default: dark in a release build, light otherwise. The build writes that default into the page as `%HAUNT_DEFAULT%`.
5. A throwing or missing `localStorage`, or a value that is not valid JSON, SHALL give the default and no error.
6. THE script SHALL set `data-look` on the root and the root's inline `background-color` to the desk colour of that look (dark `#151317`, light `#d8d3ca`), so the first frame has the right colour even before the stylesheet applies.
7. THE script SHALL set the `content` of `<meta name="theme-color">` to the same colour. EACH page SHALL carry that meta tag in its HTML, with the colour of its default look.
8. THE look an app opens with SHALL NOT change: the site light, the Story dispenser dark unless Dark tales is saved off, the Morning Paper by `paper.haunt` and the build default. The app code that calls `applyLook` afterwards SHALL keep working and SHALL agree with the script.

### 2. Header and title in the page's own HTML

1. THE Morning Paper's `index.html` SHALL hold the shared header (the markup `FrameHeader` renders, with `aria-current="page"` on Morning Paper) and the page head (the `h1` and the intro line), so they are in the first paint. `App.ts` SHALL stop rendering them.
2. THE `h1` SHALL read "The Morning Paper", and "The Daily Haunt" when the look chosen by the script is dark. The app SHALL keep the `h1` in step when the Daily Haunt switch changes.
3. THE site and the Story dispenser already hold their header and title in `index.html`. THEY SHALL keep doing so.

### 3. Cross-document view transitions

1. EACH page SHALL carry `@view-transition { navigation: auto; }` in an inline `<style>` in its head, so moving between the three pages is a cross-fade.
2. THE cross-fade SHALL last about 150 ms (`::view-transition-old(root)` and `::view-transition-new(root)`).
3. THE header (`.tt-header`) SHALL have `view-transition-name: tt-header`, and its group SHALL not animate, so the header stays still.
4. WITH `prefers-reduced-motion: reduce` the page SHALL carry `@view-transition { navigation: none; }`, so there is no transition.

### 4. Checks

1. A unit test SHALL run each page's inline script against fake storage and a fake root, for a saved dark, a saved light, nothing saved, a throwing storage and bad JSON, and check `data-look`, the background colour and the meta colour (1.1 to 1.7).
2. A source test SHALL check that each head holds the script, the meta tag and the view-transition rules, in the order of 1.1, and that the Morning Paper page holds the header and `h1` (1, 2, 3).
3. A browser check (Chromium, cache disabled) SHALL record the walk site, Story dispenser, Morning Paper, site, in the light and in the dark look, and read the background luminance of the frames with ffmpeg. NO frame SHALL be brighter or darker than both pages it moves between (1, 3).

## Roadmap traceability

| Round 7 request, group C | Requirement |
|---|---|
| 1. Keep which look each page opens with | 1.2, 1.3, 1.4, 1.8 |
| 2. Choose the look before first paint, set background, theme colour | 1.1, 1.5, 1.6, 1.7 |
| 3. Header and title in the page's HTML | 2 |
| 4. Cross-document view transitions, none under reduced motion | 3 |
| Check: recorded walk, no frame outside the two pages | 4.3 |
