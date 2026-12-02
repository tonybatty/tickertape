# Design Document

## Overview

The site is one Vite page in `site/`. It is thin. Everything that decides something is in the kit, in `@tickertape/deploy`, or in one of three small plain functions here: the page text (`copy.ts`), the hello receipt (`hello-receipt.ts`) and the page filler (`fill-page.ts`). The page shell, `index.html` and `main.ts`, forwards them.

```
site/src/hello-document.ts  --(1) imported--> hello-receipt.ts --expand/layout/render--> dots --Screen_Printer--> canvas
        |
        +--(2) read as text at build time--> fill-page.ts --> <pre><code> in index.html
```

The one file `hello-document.ts` is read twice, once as code to run and once as text to show. Nothing else holds the document, so the receipt and the code beside it cannot differ. The build reads the file with `node:fs` in `vite.config.ts`. The runtime imports it as a module. A test compares what the Built_Page shows with the file (Property 2).

The receipt is made the way the apps make theirs, with no shortcut:

```
Hello_Document --expand(componentParts(halloweenSkin), contextFor(PROFILE_58MM.printer))--> standard parts
   --layout--> Laid_Out_Page --render--> Bitmap --escposDriver.encode--> bytes --Screen_Printer--> canvas Tiles
```

`usePrinting` runs the right-hand half (`layout`, `render`, `encode`, `splitChunks`, `runJob`). The site runs `expand` itself first, because pieces need the paper width (`contextFor`), and hands `usePrinting` the expanded document. This is the call order of `kit/core/scripts/gallery-document.ts`. It is also what the apps do.

Reused unchanged: `expand`, `contextFor`, `componentParts`, `halloweenSkin`, `standardRegistry`, `layout`, `render`, `PROFILE_58MM` from `@tickertape/core`; `usePrinting`, `ScreenPrinter` (from `@tickertape/web/vue`), `browserReducedMotion`, `canvasSurface` (from `@tickertape/web/dom`), `paperFromBytes`, `bitmapToRgba`, `readerLines`, `generic-58mm` (from `@tickertape/web`); `viteSettings`, `readBuildVersion`, `formatVersion`, `stampPage`, `siteLink`, `appLink` from `@tickertape/deploy`. This spec adds no kit function. Names come from the three specs listed in the Introduction of `requirements.md`. If a built name differs, the builder uses the real one (Requirement 12.2).

## Files

```
site/
  package.json              @tickertape/site: scripts dev, build, preview; playwright as a devDependency
  tsconfig.json             includes src, test, vite.config.ts
  vite.config.ts            viteSettings("site", version); one plugin, tickertapePage
  index.html                the page source, with tokens
  src/
    copy.ts                 SITE_TEXT, REPO_URL, REPO_STEPS, BROWSER_LINE, PAPER_CLAIMS (data), paperLineFor (pure)
    hello-document.ts       the Hello_Document and nothing else, at most 24 lines
    hello-receipt.ts        makeHello(profile): expand and layout, for the page and the tests
    fill-page.ts            escapeHtml, fillPage(html, { code, links })
    main.ts                 mounts the ScreenPrinter, starts the print
    style.css               custom properties for colour, the grid, the Halloween look
  test/
    helpers/build-site.ts   builds into a temp folder, starts vite preview, returns { url, close }
    helpers/launch.ts       launchOrExplain, isMissingBrowser, BROWSER_MISSING_MESSAGE
    helpers/page-facts.ts   readLinks(html), readAnchors(html), readCodeBlock(html), contrast(a, b), canvasToBitmap
    ...tests
```

`site/dist/` is the build output, ignored by git as all `dist/` folders are.

## The page

`index.html` holds the content that must be there from the first moment. `main.ts` adds the receipt.

```html
<html lang="en">
  <head> ... <title>Tickertape: print from a web page to a receipt printer</title> </head>
  <body>
    <header>
      <h1>Tickertape</h1>
      <p class="lede">%SENTENCE%</p>
    </header>
    <main>
      <section class="apps"> <ul> two <li class="app-card"> ... </li> </ul> </section>
      <p class="browser-line">%BROWSER_LINE%</p>
      <section class="hello"> <div id="hello-paper" data-hello-paper></div> <figure> <figcaption/> <pre tabindex="0"><code>%HELLO_CODE%</code></pre> </figure> </section>
      <section class="use-it"> numbered steps in <code> </section>
    </main>
    <footer> links to the repository and the licence; <p class="build-version" data-build-version>%BUILD_VERSION%</p> </footer>
    <script type="module" src="./src/main.ts"></script>
  </body>
</html>
```

The sentence and the cards' lines come from `SITE_TEXT`, written in at build by `fillPage` with the other tokens, so the words live in one data file that the style test reads. Tokens: `%SENTENCE%`, `%BROWSER_LINE%`, `%APP_CARDS%`, `%STEPS%`, `%HELLO_CODE%`, `%LINK_STORIES%`, `%LINK_PAPER%`, `%LINK_SITE%`, `%LINK_REPO%`, `%BUILD_VERSION%`. `fillPage` replaces the first nine. `stampPage` of `@tickertape/deploy` replaces the last. A token that is left, or a token the page does not have, is a failure that names it.

### Layout

On a window 900 pixels wide or more the page is two columns.

- **Left column, in this order:** the header (name and sentence), the two App_Cards side by side, the Browser_Line.
- **Right column:** the screen printer with the Hello_Receipt coming out of its slot, and below it the Code_Block. The column is `position: sticky` at the top so the receipt stays in view while the text scrolls.
- **Below both:** the numbered steps for using the kit from the repository, and the footer.

The left column holds the Name_And_Sentence and both cards in under 600 pixels of height at 1280 pixels wide, so both cards are fully inside a 1280 by 720 window. The cards are small: a name, one line and a link, no picture. Below 900 pixels it is one column in this order: header, receipt, cards, Browser_Line, Code_Block, steps. The App_Cards are not required to be above the fold on a phone (the roadmap says laptop).

The receipt column is 384 dots, shown at the whole-number scale `paperGeometry` gives, centred in a column of about 460 CSS pixels with the Halloween look around it (dark ground, orange rule, the same slot as the apps). A laptop sees a printer with a slot, not a phone screen on an empty page.

Colours are custom properties in `style.css`: `--ground`, `--paper`, `--ink`, `--accent`, `--link`. The contrast test reads them.

### The text

`SITE_TEXT` is data in `site/src/copy.ts`, in the shape of `SCREEN_TEXT` of `@tickertape/web`. The first-draft strings are below. The builder keeps them unless a test of this spec forces a change, and records any change.

| Key | Text |
| --- | --- |
| `sentence` | Tickertape is a kit that prints from a web page to thermal receipt printers. |
| `storiesName` | Story dispenser |
| `storiesLine` | Press a button and a short story comes out as a receipt, sized to read in 1, 3 or 5 minutes. |
| `storiesLink` | Open the Story dispenser |
| `paperName` | Morning Paper |
| `paperLineTemplate` | A small paper to print each morning, with %LIST%. |
| `paperLink` | Open the Morning Paper |
| `helloCaption` | This is the document that made the receipt. |
| `useTitle` | Use the kit from the repository |
| `useIntro` | The kit is not available as a package. You use it from a copy of the repository. |
| `footerRepo` | Tickertape on GitHub |
| `footerLicence` | MIT Licence |
| `drawFailed` | The receipt could not be drawn. Reload the page to try again. |

`BROWSER_LINE` is exactly two sentences: "Both apps work with no printer, on a screen printer. Chrome, Edge and Opera on a computer or an Android phone can print over USB, but Safari and Firefox cannot." Chrome, Edge and Opera come before the word `but`. Safari and Firefox come after it. The word `cannot` ends the line. Requirement 9.4, Property 9 and task 2.1 all say this, and the unit test holds the exact text.

**The Morning Paper line is built from the app.** `paperLineFor(ids: readonly string[]): string` in `copy.ts` is pure. It takes the Section ids of `apps/brief` and fills `paperLineTemplate`'s `%LIST%` with the words of `PAPER_CLAIMS`, in this order and only for ids present: `weather` is "the weather", `news` is "the news", `todos` is "your to-dos", `sudoku` is "a sudoku", `story` is "a short story". The list is joined as "a, b and c". If no id has a word, `paperLineFor` returns an error and the build stops. The plugin `tickertapePage` reads the ids at build time from the text of `apps/brief/src/receipt/sections.ts`, from the string literals in its `SECTION_ORDER` array (the morning-paper spec's name; the builder uses the real name, Requirement 12.2). The path is the plugin option `briefSectionsPath`, which defaults to that file; only the tests set it to another file. A missing file, or no `SECTION_ORDER` in it, stops the build and names the file. The site never imports `apps/brief`, so the apps-do-not-import-each-other rule holds. The Daily Haunt is named only if the built `apps/brief` has the switch (Requirement 2.5). The default text does not name it.

`REPO_URL` is `https://github.com/tonybatty/tickertape`. `REPO_STEPS` is, in order:

1. `git clone https://github.com/tonybatty/tickertape`
2. `pnpm install`
3. `pnpm test`
4. A line of prose: "To build your own page, add a folder to the workspace. In its `package.json`, depend on `@tickertape/core` and `@tickertape/web` with `workspace:*`."

Each command is data, `{ text, kind: "command" | "prose" }`, so the claims test can read them. `git clone` is allowed as the one non-pnpm command, and its address must equal `REPO_URL`.

## The hello document

`site/src/hello-document.ts` is the entire file below, or a document of the same kind. The builder picks the wording within the rules of Requirement 3, and the file stays 24 lines or fewer.

```ts
import { CURRENT_VERSION } from "@tickertape/core";

export const helloDocument = {
  version: CURRENT_VERSION,
  parts: [
    { name: "masthead", title: "Tickertape", tagline: "Hello from the kit" },
    { name: "textLine", text: [{ text: "This receipt was made from the lines beside it.", bold: false }] },
    { name: "tickList", items: [
      { text: "A document in", done: true },
      { text: "A layout for 58 mm paper", done: true },
      { text: "Dots out", done: true },
    ] },
    { name: "ornament", length: "full" },
    { name: "cut" },
  ],
};
```

Rules the file follows:

- It exports `helloDocument` and nothing else, and has no function and no side effect.
- It names `masthead` and `tickList` and `ornament`, which are pieces from `COMPONENTS`. Their option names (`title`, `tagline`, `items`, `length`) are the ones in `kit/core/src/components/`. The builder reads the pieces and fixes the example above where an option name or value differs.
- It ends with an `ornament` before `cut`, so the last inked row is within 50 rows of the end (Requirement 3.6). The test finds the real last inked row and fixes the rule if the `cut` leaves blank paper.
- It is 58 mm wide in intent, but holds no width. `makeHello(profile)` decides the width.

`hello-receipt.ts`:

```ts
function makeHello(device: DeviceProfile):
  | { ok: true; expanded: ReceiptDocument; page: Page; bitmap: Bitmap; bytes: Uint8Array }
  | { ok: false; step: "profile" | "expand" | "layout" | "render" | "encode"; message: string };
```

`makeHello` runs `contextFor(device.printer)`, `expand(helloDocument, componentParts(halloweenSkin), standardRegistry, undefined, context)`, `layout`, `render` and `escposDriver.encode`. It never throws. The page uses `expanded` for `usePrinting`. The tests use `page`, `bitmap` and `bytes` to know what the screen must show. This is the one function both use, so the test does not repeat the pipeline by hand. The independent check is the canvas: the test decodes `bytes` with `paperFromBytes` and compares dots with what the browser drew, so a wrong pipeline in `makeHello` cannot hide.

## The page filler

```ts
function escapeHtml(text: string): string;                 // & < > " '
function fillPage(html: string, values: Record<string, string>): { ok: true; html: string } | { ok: false; message: string };
```

`escapeHtml` escapes `&`, `<`, `>`, `"` and `'`. `fillPage` replaces each `%TOKEN%` by its value in one pass over the page, so a value that holds `%OTHER%` is never replaced again. It fails if a token in `values` is not in the page, if a token is in the page and not in `values` (apart from `%BUILD_VERSION%`, which `stampPage` handles after), or if `values` holds an empty string.

The Vite plugin `tickertapePage`, in `vite.config.ts`, is the only impure code of the build. In `transformIndexHtml` it reads the Hello_Document file with `readFileSync`. The path is the plugin option `helloDocumentPath`, which defaults to `site/src/hello-document.ts`; only the tests set it to another file. When the option is set, the plugin also resolves the import `./hello-document` of `hello-receipt.ts` to that file (`resolveId`), so the text shown and the document run still come from one file. It drops one trailing newline, escapes it, builds the `values` (text from `SITE_TEXT`, the Morning Paper line from `paperLineFor`, links from `siteLink()` and `appLink`), calls `fillPage`, then `stampPage`. A read failure or an empty file stops the build with the file's name (Requirement 6.8). A failure of `fillPage` or `stampPage` stops the build with its message.

The Vite `base` and `define` come from `viteSettings("site", version)`, with `version` from `readBuildVersion(process.env, () => new Date())`. A failure of either stops the build.

## The mount

`main.ts` runs when the page loads:

```ts
const hello = makeHello(generic58);                    // generic58 is the generic-58mm Web_Device_Profile
if (!hello.ok) { showDrawFailed(); return; }
createApp({ setup() {
  const printing = usePrinting({ document: hello.expanded, profile: generic58, appName: "tickertape-site",
                                 env: browserEnv(), reducedMotion: browserReducedMotion });
  onMounted(() => { void printing.print(); });
  return () => h(ScreenPrinter, { ...printing.screenProps, onSkip: printing.finishFeed, onTear: () => {} });
} }).mount("#hello-paper");
```

The exact props of `ScreenPrinter`, the name `screenProps`, the handlers `onSkip` and `onTear`, `finishFeed`, `browserEnv` and `generic58` are guesses. They are not yet checked against the built `kit/web` code. Task 1.2 reads `kit/web/src/vue/` and `kit/web/src/dom/`, and the builder uses the real names. Three rules hold whatever the props are: the Page mounts the `ScreenPrinter` Control only, a `skip` runs `finishFeed`, and the print starts from `onMounted` with no click. The element `#hello-paper` carries `data-hello-paper` so tests find the printer without knowing the Control's markup. The tear-off of the Control has no slip to tear on this page, so `onTear` does nothing and no tear control is shown.

If `makeHello` fails, `showDrawFailed` puts the `drawFailed` text in `#hello-paper` and the rest of the page is unchanged (Requirement 4.5). If the browser has no canvas or no `matchMedia`, `usePrinting` and `browserReducedMotion` already take care of it (`browserReducedMotion` returns `false`). The text copy of the `ScreenPrinter` Control is the screen-reader fallback.

`main.ts` imports no `fetch`, no `serviceWorker` and nothing from a CDN. The scan test enforces that.

## The tests

Two kinds of test run in `pnpm test`. Plain tests run in Node with no browser: copy rules, the hello receipt, the filler, the links of the Built_Page, the code text, the version. One browser test file uses Playwright and Chromium.

### The Built_Page helper

`site/test/helpers/build-site.ts` exports `buildSite()`, which:

1. makes a temporary folder with `mkdtemp` under `os.tmpdir()`;
2. calls the Vite JS API `build({ configFile: "site/vite.config.ts", build: { outDir, emptyOutDir: true }, logLevel: "silent" })`;
3. returns `{ outDir, files }`, where `files` maps each path in the output to its bytes;
4. offers `servePreview(outDir)`, which calls `preview({ configFile, build: { outDir }, preview: { host: "127.0.0.1", port: 0, strictPort: false } })` and returns `{ url, close }`, with `url` from `server.resolvedUrls.local[0]`. The URL ends in `/tickertape/`.

Plain tests share one build through a `beforeAll`, with a timeout of 120 seconds. A test that runs its own extra build (the changed-character, empty-file and `briefSectionsPath` builds) passes a timeout of 120,000 ms as the third argument of `test(...)`. The build runs once per test file, not once per test. Vitest runs files in separate workers, so two files build twice. That is acceptable (the site is small). If the cost is more than 20 seconds in all, the builder uses `globalSetup` to build once and passes the folder in an environment variable.

### The browser test

`site/test/page.browser.test.ts`. It imports `chromium` from `playwright`.

```ts
// site/test/helpers/launch.ts
async function launchOrExplain(launch: () => Promise<Browser>): Promise<Browser> {
  try { return await launch(); }
  catch (error) { throw isMissingBrowser(error) ? new Error(BROWSER_MISSING_MESSAGE) : error; }
}
// the test calls launchOrExplain(() => chromium.launch({ headless: true }))
```

`BROWSER_MISSING_MESSAGE` is: "Chromium for Playwright is not installed, so the site test cannot open the page. 1. Run: pnpm --filter @tickertape/site exec playwright install chromium 2. Run pnpm test again." `isMissingBrowser` is true only when the error text holds `Executable doesn't exist` or `playwright install`. Any other launch error is rethrown as it is, so a real fault is not hidden behind a wrong hint. A test of the message checks that it names the exact command (Property 15).

The held clock: `await context.clock.install()` before `page.goto`, then `await page.clock.pauseAt(...)` once the page has loaded its first frame. With the clock held, `setTimeout` calls made by the Screen_Printer's `Clock.sleep` do not fire, so no row of paper comes out by itself. A tap still finishes the feed, because `finishFeed` settles the `skipped` promise that each wait races (browser-printing design, "Finishing the feed"), and needs no timer. That is what the test relies on. If the installed Playwright has no `clock` API, the builder stops and says so (the API arrived in Playwright 1.45). `package.json` pins `playwright` to a version that has it.

Steps of the main test:

1. Turn off nothing yet. Open `url` with the held clock. Wait for `[data-hello-paper] canvas` to exist.
2. Check the `<h1>` text is `Tickertape` and `.lede` equals `SITE_TEXT.sentence`.
3. Read all canvas Tiles into one bitmap with `canvasToBitmap(page)`, and compare it with the expected bitmap (`paperFromBytes(hello.bytes, hello.bytes.length, profile)`). They must differ (the receipt is not finished), and the canvas must have at most as many inked dots as the expected one.
4. Check the hidden text copy (Property 12).
5. `page.click("[data-hello-paper] canvas")` once, at the first Tile.
6. Wait for the canvas to equal the expected bitmap, with a time limit of 5 seconds in real time. The held clock cannot be the cause of a delay, because the tap does not use it.
7. Click again. The canvas is unchanged (Requirement 5.5).

Other browser tests:

- scripts off (Requirement 10.6, `javaScriptEnabled: false`);
- reduced motion (`reducedMotion: "reduce"`, held clock, no click, canvas equals expected);
- both Laptop_Viewports with both App_Cards' `boundingBox()` inside the window (`y + height <= viewport height`, `x >= 0`, `x + width <= viewport width`), measured before the click and after. At 1280 by 720 the `<h1>` and `.lede` are also inside the window and end above the first card (Requirement 1.4), and the first canvas Tile of the receipt lies to the right of both cards, so the receipt comes out beside the text. This replaces a by-eye check;
- no controls (Requirement 4.3): inside `[data-hello-paper]` there is no `button`, `input`, `select`, `textarea`, `[role="status"]`, `[role="progressbar"]` and no element whose class holds `status` or `ruler`. The builder reads `kit/web/src/vue/` and writes the real class names of the Control's status line and ruler into the test. The page as a whole has no `button` either;
- layout order (Requirement 6.1): at 1280 by 720 the Code_Block is in the right column with the receipt (its `x` is at or right of the receipt's `x`, and it is right of both cards) and below the receipt. At 600 by 900 the vertical order is `<h1>`, receipt, first card, second card, Browser_Line, Code_Block;
- code block caption and focus (Requirement 6.7): the `<figcaption>` is visible and its text equals `SITE_TEXT.helloCaption`, and the `<pre>` takes the focus when `focus()` is called on it;
- draw failure (Requirement 4.5): a second build uses `helloDocumentPath` with a document that holds the part `{ "name": "noSuchPart" }`, so `makeHello` fails at `expand`. The page shows `SITE_TEXT.drawFailed` inside `[data-hello-paper]`, and the `<h1>`, the lede, both App_Cards, every link and the Code_Block are still there. This build has its own preview server, closed in `finally`.

One `browser` and one preview server per file, started in `beforeAll`, closed in `afterAll` inside `try`/`finally`, so a failed test leaves no process behind.

Timeouts are set in the test file, not left to the default: `const BROWSER_TEST_TIMEOUT = 60_000`, passed as the third argument of every `test(...)`; `beforeAll` gets 120,000 (the build and the launch); `afterAll` gets 30,000; each wait for the canvas passes `{ timeout: 5000 }`. The root `vitest.config.ts` is not changed.

`canvasToBitmap(page)` runs `page.evaluate` that reads every canvas under `[data-hello-paper]` in document order with `getContext("2d").getImageData`, and returns the width, the total height and one bit per dot. It returns plain numbers, so no DOM type crosses into Node.

The Screen_Printer draws each dot as a square of `scale` by `scale` canvas pixels, with `scale` the whole number that `paperGeometry` gives. So `canvasToBitmap(page, dotsWide)` takes the expected width in dots (384) and works out `scale = canvas.width / dotsWide`. If `scale` is not a whole number, or a Tile's height is not a multiple of it, the helper fails and names the numbers. Otherwise it reads the one pixel at the centre of each block, at `x * scale + floor(scale / 2)` and `y * scale + floor(scale / 2)`, and the dot is dark when that pixel's alpha is above 0 and its red is below 128. A canvas that is only scaled by CSS has the same backing store, so `getImageData` is not affected. The builder reads `canvasSurface` in `kit/web/src/dom/` and replaces 128 with the middle of the real ink and paper colours if they differ. Tiles are joined top to bottom, and a row that is not fed yet is not dark, so an unfinished receipt has fewer dark dots than the finished one.

### The link test

`readLinks(html)` returns every `href` and `src` value in the Built_Page's `index.html` and in each linked stylesheet or script reference, by a regular expression over `href="..."` and `src="..."`. `readAnchors(html)` returns each `<a>` as `{ href, rel, target, text }` for the checks of Requirement 8.6. Vite's HTML output is regular, and a value in another quoting style makes the test fail by name, not skip (the same rule as `checkArtifact` in `@tickertape/deploy`).

`classifyLink(value, ctx)` returns `"file"`, `"app"`, `"repo"` or a defect:

- an address that starts with `siteBase()`: strip the base, drop `?` and `#`, add `index.html` if it ends in `/`. It is `"file"` when that path is a key of `files`. `appLink("stories")` and `appLink("paper")` are `"app"` only when each app's build output holds an `index.html`: `buildSite` also builds `apps/stories` and `apps/brief` with the Vite JS API into their own temporary folders, and `ctx` holds the file lists of those outputs. A source `index.html` and a `build` script in each `package.json` are checked too, but they do not count on their own. Any other address that starts with `siteBase()` and has no file is `broken-link`;
- an address equal to `REPO_URL`, or `REPO_URL + "/tree/master/" + p` or `+ "/blob/master/" + p` where `p` exists in the working tree (checked with `existsSync` from the repository root): `"repo"`;
- anything else, including `mailto:`, an empty value, another host, and a `#id` with no `id="..."` in the page: a defect.

The test also reads `readAnchors`: every `<a>` whose `href` starts with `https://` (another site) has `rel` that holds `noopener` and has no `target` of `_blank` (Requirement 8.6). The test fails on any defect and prints each as `<value>: <why>`. It also asserts the page holds no `youtube`, `youtu.be`, `video` in a Link or in link text (Requirement 8.3).

### Where the checks run

| Check | Runs in |
| --- | --- |
| Copy, claims, commands, browser line | Node |
| Hello receipt, width, speed, ink at the foot | Node |
| Filler and escaping | Node |
| Code text equals the file, in source and in the Built_Page | Node |
| Links, version, tokens, no foreign `src` | Node (Built_Page) |
| Name and sentence before the receipt finishes, tap, reduced motion, cards above the fold, text copy | Chromium |

## Correctness Properties

### Property 1: The name and the sentence are in the page the server sends

For the Built_Page, `index.html` as bytes holds one `<h1>` whose text is `Tickertape`, and one `<p class="lede">` whose text equals `SITE_TEXT.sentence`, with no script run. Opened in Chromium with JavaScript off, both are visible. In the page source the `<h1>` comes before the first App_Card.

**Validates: Requirements 1.1, 1.2, 1.3, 1.5, 10.6**

### Property 2: The code shown is the code that runs

For the Built_Page, the decoded text of the Code_Block equals the text of `site/src/hello-document.ts` less one trailing newline, and `hello-document.ts` is the file that `hello-receipt.ts` imports (checked by reading `hello-receipt.ts`'s import line for the path `./hello-document`). The file has at most 24 lines, and its only export is `helloDocument`. A test that copies the file, changes one character and builds shows the changed character in the Code_Block. In the built `index.html` the `<pre>` has `tabindex="0"` and sits in a `<figure>` whose `<figcaption>` text equals `SITE_TEXT.helloCaption`. The Code_Block is in the HTML bytes (no script run).

**Validates: Requirements 6.2, 6.3, 6.4, 6.5, 6.6, 6.7**

### Property 3: Filling a page keeps every character of a value

For random values, including text with `<`, `>`, `&`, quotes, `%TOKEN%` look-alikes and line breaks, `fillPage` gives a page whose placed text, decoded with the five entities, equals the value, and which holds no raw `<` from the value. A value is never replaced a second time. A token missing from the page, a token left over, and an empty value each give a failure that names the token.

**Validates: Requirements 6.2, 6.8, 11.4**

### Property 4: The hello receipt is the kit's output for the Hello_Document

For `PROFILE_58MM` at 384 dots, `makeHello` succeeds, expands with no failure, and the receipt's text (`page.plainText`) holds the masthead title `Tickertape`. Two calls give equal bitmaps and equal bytes. The bitmap is 384 dots wide, and `paperFromBytes` of the bytes gives the same bitmap. The Hello_Document names `masthead` and at least one other piece in `COMPONENTS`.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.7**

### Property 5: The hello receipt is quick and ends in ink

The bitmap's height is at most 4,000 rows, and `height / feedDotsPerSecond` of the `generic-58mm` profile is at most 2 seconds. The last inked row is within 50 rows of the end of the bitmap (the kit leaves 41 blank rows under the last ink, with or without `cut`). So a receipt fed to any row count short of the full height differs from the finished one.

**Validates: Requirements 3.6, 4.2**

### Property 6: The hello receipt works at every paper width

For the widths 384, 512 and 576 dots, `makeHello` with the profile at that width gives `ok: true`, and `expand` and `layout` report no failure and no `LayoutNote` that says text was cut.

**Validates: Requirements 3.8**

### Property 7: Every sentence of the page follows the style

For every string in `SITE_TEXT`, `REPO_STEPS` and `BROWSER_LINE`: no em dash, no en dash, no `!`, no `null`, `undefined` or `NaN`, no empty string, and no word of the banned list (`production`, `stable`, `published`, `supports every printer`, `works with any printer`, `click here`). The text of each App_Card link (`storiesLink`, `paperLink`) starts with `Open`. The footer links (`footerRepo`, `footerLicence`) name where they go and are not held to this. The rule also runs on `paperLineFor` output for every subset of the Section ids.

**Validates: Requirements 2.2, 7.6, 13.2, 13.6**

### Property 8: The page claims only what is true

The Site_Text and the Built_Page hold none of `pnpm add`, `npm install`, `npm i `, `yarn add`, `npx`, and no mention of a package registry. Every `pnpm <word>` in `REPO_STEPS` is `install`, `test`, or a script in the root `package.json`. Every `@tickertape/<name>` on the Page is the `name` of a `package.json` in the workspace (`kit/*`, `apps/*`, `site`, `story-library`). The `git clone` address equals `REPO_URL`. No printer model name (`MUNBYN`, `ITPP047`, `Epson`, `TM-T20`, `TM-m30`) is on the Page, unless a record in `records/` says that print worked. In the Built_Page's `index.html` bytes, each `REPO_STEPS` entry of kind `command` is the whole text of one `<code>` element, in order, inside the `<ol>` of the steps section.

**Validates: Requirements 7.1, 7.2, 7.3, 7.4, 7.5, 7.6**

### Property 9: The browser line names the right browsers

`BROWSER_LINE` holds each of `Chrome`, `Edge`, `Opera`, `Safari`, `Firefox` exactly once, holds `computer` and `Android`, holds the phrase `no printer`, and `Chrome`, `Edge` and `Opera` come before the word `but` while `Safari` and `Firefox` come after it. It ends with `cannot.` and is exactly two sentences. The Built_Page holds it as HTML text.

**Validates: Requirements 9.1, 9.2, 9.3, 9.4, 9.5**

### Property 10: Every link goes somewhere

For the Built_Page, every Link is classified as `file`, `app` or `repo` by `classifyLink`. There is no defect. The page has a link to `appLink("stories")` and one to `appLink("paper")`, and one to `siteLink()` at most in the footer or header. There is no Link whose value or text names a video. Every `src` and `href` of a stylesheet, script, image or font starts with `siteBase()`. Each app link counts only if that app's own build output holds an `index.html`. Every `<a>` to another site has `rel` with `noopener` and no `target="_blank"`.

**Validates: Requirements 2.3, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 11.3**

### Property 11: A tap finishes the feed, once

In Chromium, with the page's clock held, the canvas is unfinished before the tap and equal to the expected bitmap after one tap on the paper, and a second tap changes nothing. The Name_And_Sentence is in the page before the tap. The page has no `button`, and `[data-hello-paper]` has no input, select, status line or ruler, before the tap and after it.

**Validates: Requirements 4.1, 4.3, 5.1, 5.5, 10.5**

### Property 12: The text copy is whole in every case

In Chromium, the text of `[data-hello-paper]` holds every non-blank line of `page.plainText`, in order, before the first tap, after the tap and with reduced motion. The canvas Tiles carry `aria-hidden="true"`.

**Validates: Requirements 5.3, 5.4, 10.9**

### Property 13: Reduced motion skips the feed

In Chromium with `reducedMotion: "reduce"` and the clock held, the canvas equals the expected bitmap with no click. With the setting off and the clock held, it does not.

**Validates: Requirements 5.2, 10.7**

### Property 14: Both cards are in view on a laptop

In Chromium at 1366 by 768 and 1280 by 720, the `boundingBox` of each `.app-card` lies fully inside the window with no scroll, before the click and after it. The cards appear in the order Story dispenser, Morning Paper. At both Laptop_Viewports the `<h1>` and the lede are inside the window and end above the first card, and the receipt's first Tile is to the right of both cards. At 1280 by 720 the Code_Block is in the receipt's column, below the receipt and right of both cards. At 600 by 900 the order from the top is `<h1>`, receipt, both cards, Browser_Line, Code_Block. The Page has no horizontal scrollbar at 320 pixels wide (`scrollWidth <= clientWidth` of `document.documentElement`).

**Validates: Requirements 1.4, 2.1, 2.4, 6.1, 13.4, 10.8**

### Property 15: A missing browser gives a clear message

For a fake launcher that throws an error whose text holds `Executable doesn't exist`, `launchOrExplain` throws an error whose message equals `BROWSER_MISSING_MESSAGE`, holds the exact command `pnpm --filter @tickertape/site exec playwright install chromium`, and holds no text of the original error. For a launcher that throws any other error, the same error comes through. For a launcher that succeeds, the browser comes through.

**Validates: Requirements 10.4**

### Property 16: Version, tokens and runtime stay clean

The Built_Page holds no `%` token, holds one `[data-build-version]` element whose text is `formatVersion` of the version the build was given, holds no `sw.js` and no `manifest`, and no file of `site/src/` holds `serviceWorker`, `fetch(`, `XMLHttpRequest`, `WebSocket`, `https://` followed by a host that is not `REPO_URL`'s, or a path into a kit folder (`kit/`) in an import. No file in `site/` outside `test/` holds the string `/tickertape/`.

**Validates: Requirements 8.5, 8.7, 11.2, 11.4, 11.5, 11.6, 11.8**

### Property 17: Text is readable

For the colour pairs of the page's custom properties (`--ink` on `--paper`, `--ink` on `--ground`, `--link` on `--ground`), the contrast ratio worked out by the WCAG formula is 4.5 or more.

**Validates: Requirements 13.3**

### Property 18: A failed draw keeps the rest of the page

In Chromium, for a build whose Hello_Document makes `expand` fail, `[data-hello-paper]` shows `SITE_TEXT.drawFailed`, and the `<h1>`, the lede, both App_Cards, every link and the Code_Block are still in the page.

**Validates: Requirements 4.5**

### Property 19: The Morning Paper line claims only what the app has

For every subset of the Section ids `weather`, `news`, `todos`, `sudoku`, `story` and a few others, `paperLineFor` names a claim word only for an id in the subset, and the line is a plain sentence by the rules of Property 7. For the empty subset it returns an error. In the Built_Page, the Morning Paper card's line equals `paperLineFor` of the ids read from `apps/brief/src/receipt/sections.ts`, and a build with `briefSectionsPath` set to a file with no `sudoku` shows a card line without `sudoku`.

**Validates: Requirements 2.2, 2.5, 2.6**

## Error handling

- **A kit name differs from this design.** The builder uses the real name, records it, and stops if what the site can do changes (Requirement 12.2).
- **The hello receipt cannot be drawn.** The page shows `drawFailed`, and the name, the cards, the links and the steps stay (Requirement 4.5).
- **The hello document file is missing or empty at build.** The build fails and names it. No page is written (Requirement 6.8).
- **The browser is missing in a test.** The test fails with `BROWSER_MISSING_MESSAGE`. It does not skip.
- **A link has no target.** The link test fails and prints the value and the reason.
- **`apps/stories` or `apps/brief` does not build, or its output has no `index.html`.** The link test fails.
- **`apps/brief/src/receipt/sections.ts` is missing or has no `SECTION_ORDER`.** The build fails and names the file. No Morning Paper line is written by hand. The builder does not hide the card. The page never shows a card that goes nowhere, and never hides a card to pass a test.

## Unit tests

- **`copy.unit.test.ts`**: the exact `BROWSER_LINE`, the number of steps, the `git clone` line, that `SITE_TEXT` has every key the table lists, and `paperLineFor` for two or three fixed id lists.
- **`hello-document.unit.test.ts`**: an example check of the file's line count, the `masthead` and `ornament` parts, and the last row.
- **`fill-page.unit.test.ts`**: a hand-made page with two tokens, a value holding `<script>`, a missing token, and a leftover token.
- **`launch.unit.test.ts`**: the three launcher fakes of Property 15.
- **`built-page.unit.test.ts`**: the Built_Page holds one `<h1>`, `lang="en"`, a `<title>` that starts with `Tickertape`, and the `<header>`, `<main>` and `<footer>` landmarks.

## Assumptions and open points

- **The sentence, the card lines and the example document are first drafts.** Tony may change the words. The tests check rules (true, plain, no banned claim), not the exact words, apart from `BROWSER_LINE`, which Tony fixed in the roadmap.
- **The skin is `halloweenSkin`.** The judge build has the Halloween look, and the page is the first thing the judges see. Tony may swap it for `everydaySkin` with one word in `hello-receipt.ts`.
- **Opera.** The roadmap names Opera among the browsers that can print over USB. That was not tested here. The Browser_Line repeats the roadmap's claim. The record says the claim comes from the roadmap and was not tested in Opera.
- **The repository is private until Tony makes it public.** The repository links work only after that. The link test checks the paths in the working tree, and the record reminds Tony to open each one after he publishes.
- **The browser test uses Chromium only.** Safari and Firefox are not tested. The record says so.
- **Playwright is a dev dependency of the site.** `playwright` is the one new dependency. It downloads no browser on install. A person runs `playwright install chromium` once, and CI does it in a step. The `pnpm add` needs the network once, to fetch the package. No test needs it.
- **The build runs inside the test.** A test that calls Vite takes a few seconds. This is the price of testing the built artifact and not the source.
- **The tap is for a pointer.** A keyboard user has the text copy at once. The Page adds no skip button, as the roadmap asks for none.
- **The Daily Haunt.** The Morning Paper's card does not name it unless the built app has it. Tony decides.
- **The site is not offline.** It registers no service worker, so a visitor with no network gets nothing from it. The two apps are the offline ones. The page makes no claim that the site works offline.
