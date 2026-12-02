# Design: Design pass, site

## Approach

`site/scripts/design-shots.ts <round> <before|after>` serves `site/dist` with `vite preview` on 127.0.0.1 and takes the four Pictures with Playwright headless Chromium. The only changes are in `site/src/style.css` (and `site/index.html` or `site/src/copy.ts` if a text fix is needed). The kit sizes each canvas in pixels, so narrow screens scale the whole paper with CSS `zoom`.

## Correctness properties

### Property 1: Nothing is cut off

For every Picture size, the page has no horizontal scroll, and the receipt canvas fits inside its printer box. **Validates: Requirements 2.1**

### Property 2: The top of the laptop page matches the roadmap

At 1366x768, the first load shows the name, the sentence and both app cards inside the first 768 px, and the receipt and its code sit in the right column. **Validates: Requirements 2.3**

The existing browser tests in `site/test/page.browser.test.ts` keep covering the receipt itself (Requirement 3.3, 3.4).
