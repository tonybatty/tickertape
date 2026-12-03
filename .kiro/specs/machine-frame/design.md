# Design: The machine frame

## Parts

- `kit/web/src/newspaper.css`: gains the `--tt-*` tokens (`:root, [data-look="light"]` and `[data-look="dark"]`), the `.tt-header`, `.tt-footer`, `.tt-button`, `.tt-switch` and focus rules, and the type tokens. The `--np-*` colours stay. `--np-font-text` and `--np-font-head` become the sans stack and `--np-font-plate` becomes Grenze Gotisch, so the frame classes stop using the condensed and serif faces. Small caps and upper case leave the frame classes.
- `kit/web/src/fonts/grenze-gotisch/GrenzeGotisch-Variable.ttf` and `OFL.txt`: from the Google Fonts repository (`ofl/grenzegotisch`), a variable font with weights 100 to 900, used at 600. The family name is "Tickertape Grenze". The Bebas Neue and IM Fell English files leave `kit/web/src/fonts/` (the receipt outlines in `kit/core` do not read them). UnifrakturCook stays as "Tickertape Blackletter".
- `kit/web/src/dom/frame.ts`: `lookFor(dark)` and `applyLook(root, dark)`.
- `kit/web/src/vue/Frame.ts`: `FrameHeader` (props `current`: `"site" | "stories" | "paper"`, `links`: the three hrefs) and `FrameFooter` (prop `stamp`).
- `kit/web/test/frame-fixture.ts`: renders the fixture page body by server rendering the two components plus static markup for buttons and switches.
- `site/test/frame.browser.test.ts`: serves the fixture and the stylesheet from one local server, and checks the browser facts. The picture step runs when `TT_PICTURES` names a folder.

## Geometry

Header: a 1200 px wide inner row with 16 px padding, `display: flex; align-items: flex-start; justify-content: space-between`. The name and each link are 32 px tall boxes, so their top edges are equal. The current link has `::after`, a 2 px brass line along its foot. On 600 px or narrower, `.tt-nav__site` is `display: none` and the name is 20 px.

Switch: a `button[role="switch"]` row with `min-height: 44px`. The slot is a `span` 48 by 26 px, the knob a 20 px `span` that moves by 22 px with `transform`. The state word is a `span aria-hidden="true"`.

Buttons: primary has `box-shadow: 0 4px 0 var(--tt-key-edge)` and moves `translateY(3px)` with `0 1px 0` on `:active`. Hover uses `filter: brightness(1.12)`.

## Correctness properties

1. **Tokens.** Every light and dark value of the request is in the stylesheet. _Requirements 1.1 to 1.3._
2. **Grid.** Spacing tokens are 8, 16, 24, 32, 48, and the content width is 1200 with 24 and 16 margins. _Requirement 1.4._
3. **Look.** `lookFor(true)` is `"dark"`, `lookFor(false)` is `"light"`, and `applyLook` sets `data-look`. _Requirement 1.5._
4. **Contrast.** The numbers of the request hold when computed from the token values. _Requirement 1.6._
5. **Fonts.** Each font file is local and has an `OFL.txt`; the credit comment and `NOTICE` name Grenze Gotisch; no frame class uses a condensed or serif face. _Requirements 2.1, 2.2, 2.5._
6. **No other host.** The stylesheet has no `@import`, no address and no non-local `url()`. _Requirement 2.3._
7. **Letters apart.** In Chromium a blank dot column separates the c and the k of "Tickertape" in Grenze Gotisch at 20, 24, 48 and 72 px, at both widths. _Requirement 2.4._
8. **Header.** The header markup has the three links, one `aria-current`, the name links home, and the footer holds the stamp. _Requirements 3.1, 3.2, 3.5, 3.6._
9. **Top edges.** In Chromium the name and the links have equal top edges, the bar is one line at 390 wide, and the Site link is hidden there. _Requirements 3.3, 3.4._
10. **Focus ring.** Tabbing to a link, a button and a switch gives a 2 px brass outline with a 3 px offset. _Requirement 6.1._
11. **Buttons and lever.** Computed sizes: key edge 4 px, switch slot 48 by 26, knob 20, row at least 44, accessible name excludes the state word. _Requirements 4, 5._
12. **Reduced motion.** With reduced motion no element has a transition or animation, and the stylesheet keeps all motion in the no-preference block. _Requirement 6.3._
