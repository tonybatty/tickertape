# Design: No flash between the pages

## Parts

- `site/index.html`, `apps/stories/index.html`, `apps/brief/index.html`: each head, in this order: charset, viewport, the look script, `<meta name="theme-color">`, the inline `<style>` with the view-transition rules, the font preload (font-loading spec), then the manifest and icon links. Vite adds the stylesheet link after them.
- The look script is an immediately-invoked function, 6 lines, the same in the Story dispenser and the Morning Paper except for the key and the default. It reads one key, takes one boolean, sets `data-look` on `document.documentElement`, `style.backgroundColor` on it, and the `content` of the theme-color meta. Everything is in one `try` block, so a throwing `localStorage` gives the default. The meta tag sits before the script in the head so the script can find it.
- `apps/brief/vite.config.ts` fills `%HAUNT_DEFAULT%` with `true` in a release build and `false` otherwise (the same `isReleaseBuild` that sets `__TICKERTAPE_RELEASE__`).
- `apps/brief/src/ui/App.ts` drops `FrameHeader`, the `h1` and the intro line. The page head moves to `index.html` between the header and `#app`. `apps/brief/src/main.ts` keeps `[data-page-title]` in step with the Daily Haunt switch, in the `watch` that calls `applyLook`.
- `apps/brief/src/ui/machine.css`: `.desk-head .paper-for` becomes `.paper-for`, because the line stays in the app while its head is in the page.
- `kit/web/src/dom/frame.ts`: exports `DESK_COLOUR` (`dark` `#151317`, `light` `#d8d3ca`), which the inline scripts repeat. A unit test checks the scripts use these two values and that they equal the `--tt-desk` tokens in `newspaper.css`. `applyLook` is unchanged.

## View transitions

`@view-transition { navigation: auto; }` opts in each page. `::view-transition-old(root), ::view-transition-new(root) { animation-duration: 150ms; }`. `.tt-header { view-transition-name: tt-header; }` and `::view-transition-group(tt-header) { animation-duration: 0s; }`. In `@media (prefers-reduced-motion: reduce)` the at-rule becomes `navigation: none`. Browsers without cross-document support ignore all of it.

## Measuring a flash

`tools/prove/src/flash.ts` records a context with `recordVideo` at the viewport size, with the cache disabled through the DevTools protocol (`Network.setCacheDisabled`), walks the pages by clicking the header links, and notes each click time. `ffmpeg` (the one Playwright installs) turns the video into 25 frames per second of one 12 by 12 patch of the desk beside the content column, as 8 bit grey. The grey mean of a patch is the background luminance of the frame. For each move the two settled luminances are the median of the frames just before the click and the median of the frames after the next page has settled. A frame inside the move window (click minus 300 ms to settled plus 300 ms) must lie between the two, with 3 grey levels of slack.

shortcut: the walk is timed against the video clock with 300 ms of slack on each side, and a patch is one grey number, not a picture compare. Upgrade it to a per-pixel compare if a flash ever hides inside the slack.

## Correctness properties

- **Property 1: the look is chosen from the saved setting.** For any saved value (dark, light, absent, invalid JSON, throwing storage) each script sets `data-look`, the root colour and the meta colour to those of the expected look. Validates: 1.2 to 1.7.
- **Property 2: the colours agree.** The script colours equal `DESK_COLOUR` and the `--tt-desk` tokens of both looks. Validates: 1.6, 1.7.
- **Property 3: the head carries the pieces in order.** In each page the script comes before the stylesheet and the preload, the meta tag before the script, and the view-transition rules are present with the reduced-motion rule. Validates: 1.1, 3.
- **Property 4: the Morning Paper opens with its header and title.** `apps/brief/index.html` holds `.tt-header`, `aria-current="page"` on Morning Paper and the `h1`; `App.ts` renders none of them. Validates: 2.
- **Property 5: no frame leaves the two pages it moves between.** In Chromium with the cache off, in both looks. Validates: 1, 3.
- **Property 6: a change of look keeps the root colour and the meta in step.** `applyLook` sets `data-look`, the root colour and the theme-color meta together. Validates: 1.8.
