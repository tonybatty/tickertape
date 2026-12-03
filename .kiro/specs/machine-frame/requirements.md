# Requirements: The machine frame

Round 6, part 1. The three web pages get one shared frame: design tokens in a light and a dark variant, a new type scheme, a shared header and footer, two button kinds, the lever switch, the focus ring and the motion rules. This part builds only the shared pieces and one test fixture that shows them. It does not restyle the pages or the printer, and it never touches a receipt document or what prints on real paper (ROUND6-REQUEST.md, "Shared parts", "Type", "Spacing", "Colours").

## Requirements

### 1. Tokens and the two looks

**User story:** A visitor who turns on Dark tales or the Daily Haunt sees the same page in black lacquer on a near-black desk. Switching it off brings back cream enamel on a stone desk.

1. THE stylesheet `kit/web/src/newspaper.css` SHALL define every colour of the request as a `--tt-*` custom property, for the light variant on `:root` and `[data-look="light"]`, and for the dark variant on `[data-look="dark"]`.
2. THE light values SHALL be those of the request: desk `#d8d3ca`, glow `#ece9e3`, desk foot `#c5bfb4`, enamel `#f3eee3` to `#e0d7c5`, brass `#b8924f` with highlight `#e6cd93` and edge `#7a5f30`, text `#23211d`, secondary text `#5b554b`, fields `#fbf9f4`, key `#2b2723` with text `#f6f1e6` and edge `#0e0c0b`, warning `#9a3b22`, status light ready `#43c47a` and printing `#ffad42`, paper `#faf7f0`.
3. THE dark values SHALL be those of the request: desk `#151317`, moon `#c4d2eb`, warm glow `#f0a070`, desk foot `#0c0b0d`, lacquer `#2a282d` to `#161518`, brass `#8f7b52` with highlight `#b9a476` and edge `#4f4229`, text `#efe7da`, secondary text `#b4ab9c`, fields `#1e1c21`, accent and key `#f0a070` with text `#1d1006` and edge `#8c4f2a`, paper `#f3eee4`.
4. THE spacing tokens SHALL be 8, 16, 24, 32 and 48 px. THE page content width SHALL be at most 1200 px with 24 px side margins, and 16 px on a phone.
5. THE look SHALL be chosen by a `data-look` attribute on the page root. `lookFor(dark)` in `kit/web/src/dom/frame.ts` SHALL return `"dark"` or `"light"`, and `applyLook(root, dark)` SHALL set the attribute. A page calls it from its own state. It SHALL NOT change which look an app opens with.
6. THE contrast of text on the desk SHALL be at least 10.8 to 1 (light) and 15 to 1 (dark). Secondary text on the desk SHALL be at least 5 to 1 in both. Primary key text on the key SHALL be at least 13.2 to 1 (light) and 8.8 to 1 (dark).
7. THE existing `--np-*` tokens and classes SHALL keep their colours, so the pages that still use them do not change until their own parts restyle them.

### 2. Type

1. THE page font SHALL be `Inter` where installed, then the system interface font. No web font SHALL be downloaded for it.
2. THE app names SHALL use Grenze Gotisch at weight 600, as a web font served from `kit/web/src/fonts/grenze-gotisch/` with its `OFL.txt` beside it. THE credit comment at the top of the stylesheet and `NOTICE` SHALL name it.
3. THE stylesheet SHALL hold no external address: no `@import`, no `http:` or `https:`, and every `url()` a local font.
4. IN Chromium the word "Tickertape" at 20, 24, 48 and 72 px SHALL show the c and the k apart, on a 1920 wide and a 390 wide screen.
5. UnifrakturCook SHALL stay shipped for the receipts. THE condensed headline face and the old serif body face SHALL no longer be used by any page frame class, and their font files SHALL leave `kit/web/src/fonts/`.
6. THE frame classes SHALL use sentence case. Body text SHALL be 16 px with line height 1.5, secondary 14 px, small labels 12 to 13 px.

### 3. Header and footer

1. THE shared header SHALL hold the name "Tickertape" in Grenze Gotisch at 24 px, linking to the site, and the links Site, Story dispenser, Morning Paper at 14 px medium in secondary text colour.
2. THE current page's link SHALL carry `aria-current="page"`, show the main text colour, semibold, with a 2 px brass line under it. Hover SHALL darken a link and give it a faint rounded background. Links SHALL have no underline.
3. THE name and the links SHALL share the same top edge.
4. ON a phone (width 600 px or less) the Site link SHALL be hidden, the name SHALL be 20 px, and the bar SHALL stay on one line.
5. THE shared footer SHALL show the build stamp, centred, 12 px, secondary colour.
6. THE header and footer SHALL be a Vue component pair in `kit/web/src/vue/Frame.ts` (`FrameHeader`, `FrameFooter`), so that all three pages can use them.

### 4. Buttons

1. THE primary button (`.tt-button`) SHALL use the key colours, a 4 px edge in the key edge colour and a slight top highlight. Hover SHALL brighten it by 12 percent. Press SHALL move it down 3 px and shrink the edge to 1 px.
2. THE secondary button (`.tt-button--secondary`) SHALL be 40 px tall with a 10 px radius, 14 px medium text, field colour, a hairline border and a soft shadow. Hover SHALL strengthen the border and the shadow. Press SHALL move it down 1 px with a faint inner shadow.
3. A disabled button SHALL show at half opacity.

### 5. The lever switch

1. THE lever (`.tt-switch`) SHALL be a row at least 44 px tall holding a 48 by 26 px slot with a 20 px round brass knob. IT SHALL work on `role="switch"` with `aria-checked`.
2. OFF: the knob sits on the left in a pale recess. ON: the knob is on the right and the recess is dark with a faint warm glow.
3. A visible state word MAY follow the lever. IT SHALL be `aria-hidden`, so the accessible name stays the label.

### 6. Focus and motion

1. EVERY link, button, field and switch SHALL show a 2 px brass ring 3 px away when reached by keyboard.
2. KEYS SHALL move on press in about 80 ms and hovers SHALL fade in about 150 ms.
3. WITH reduced motion on, no transition and no animation SHALL run. Every transition and animation SHALL sit inside `@media (prefers-reduced-motion: no-preference)`.

### 7. The fixture

1. A fixture page SHALL render the header (current page and each other), the footer, both buttons, the switch in both states and the app names, in both looks. A Playwright test SHALL load it at 1920 by 1080 and 390 wide and take pictures into `records/images/round6/p1/`.

## Roadmap answers

| Request line | Requirement |
| --- | --- |
| Light and dark variants, colours | 1.1 to 1.3 |
| 8 px grid, 1200 content, 24 and 16 margins | 1.4 |
| Look follows Daily Haunt or Dark tales, app opens unchanged | 1.5 |
| Checked contrast numbers | 1.6 |
| Inter then system font, no download | 2.1 |
| Grenze Gotisch 600, licence, credit | 2.2 |
| c and k apart at 20, 24, 48, 72 px | 2.4 |
| UnifrakturCook stays on receipts | 2.5 |
| No condensed or old serif in the frame, sizes, sentence case | 2.5, 2.6 |
| Header | 3.1 to 3.4, 3.6 |
| Footer | 3.5 |
| Buttons | 4 |
| Lever switch | 5 |
| Focus ring | 6.1 |
| Motion, reduced motion | 6.2, 6.3 |

## Tests that change through this spec

- `kit/web/test/newspaper.css.unit.test.ts`, Property 2: there are now two page fonts (UnifrakturCook for receipts, Grenze Gotisch for the frame). The folders are `grenze-gotisch` and `unifraktur-cook`.
- `site/test/newspaper.browser.test.ts`: the plate font is Grenze Gotisch.
- `apps/brief/test/e2e/order.e2e.test.ts`: the app name font is "Tickertape Grenze".
- `apps/stories/test/browser/keys.browser.test.ts`: the keys no longer use the condensed face. The key restyle itself belongs to the Story dispenser part.
- `site/test/newspaper.browser.test.ts`, fonts load check: only Grenze Gotisch is loaded by a page now. UnifrakturCook is declared for the receipts and loads only where something uses it.
- `site/test/feed.browser.test.ts`: the space between the press and the code on a laptop may be up to 56 px instead of 48 px, because the left column is set in the sans. The site part restores the 48 px bound when it restyles the layout.
