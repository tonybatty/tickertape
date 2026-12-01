# Design Document

## Overview

The Morning Paper is a Vue 3 and Vite app in `apps/brief`. Everything that decides what is on the paper lives in `apps/brief/src/receipt/` as pure functions. The page in `apps/brief/src/ui/` only holds the form, calls those functions and hands the result to the kit's screen printer.

```
form + saved settings + clock + place
        |
        |  press Print (or page opens)               fetch weather, fetch news   <-- Fetcher (fake in tests)
        v                                                     |
   Paper_Input  <--------------- Dated_Data <-- Last_Good_Data (saved on the device)
        |
   buildPaper(input, profile, kit, caps)
        |   sections  -->  expand (kit pieces to standard parts)  -->  layout with lengthBudgetMm
        |                         read layoutReport  -->  keep only the Cut_Order Decisions
        |                         apply them  -->  layout again  -->  page, lengthCm, fits
        v
   { document, page, fits, lengthCm, overBudget }
        |                                   \
   preview: runJob on the screen printer     Print: usePrinting -> screen printer or USB
   (no feed, never USB)                      (feed, tap to finish, tear off)
```

The kit does the layout, the length budget, the dots and the bytes. The app does not copy any of it. The app owns: the data, the choice of what goes on the paper, the order, the priorities, and the words.

### What the paper uses from the kit

| Need | Kit name | Where it is defined |
| --- | --- | --- |
| Pieces: masthead, section bar, field, stub, tick list, ornament | `componentParts`, `everydaySkin`, `halloweenSkin`, `contextFor` | `component-library` (branch `feature/component-library`) |
| Turning pieces into standard parts | `expand(document, customParts, registry, limits, context)`, `standardRegistry` | `kit/core/src/expand.ts` |
| Layout, length budget, notes | `layout(document, profile, { lengthBudgetMm })`, `LayoutNote` of kind `part-removed` and `variant-used` | `kit/core/src/layout/` |
| Picture | the `image` Part with base64 PNG data, `pngDriver`, `createBitmap`, `setDot`, `fillRect` | `kit/core/src/parts/image.ts`, `kit/core/src/raster/` |
| QR code | the `qrCode` Part | `kit/core/src/parts/qrCode.ts` |
| Screen printer, job, hook, controls | `runJob`, `createScreenPrinter`, `usePrinting`, `ScreenPrinter`, `PrintButton`, `PrinterConnect`, `PrinterStatus`, `ErrorNotice`, `PaperPicker`, `browserReducedMotion` | `browser-printing` (`@tickertape/web`) |
| Paths, version, worker, manifest, names | `viteSettings`, `siteAddress`, `appBase`, `siteLink`, `settingsKey`, `cacheName`, `clearOwnData`, `emitWorker`, `registerWorker`, `manifestFor`, `storiesForBuild` | `deploy-workflow` (`@tickertape/deploy`) |
| Stories | `loadStories`, type `Story` | `story-library` (`@tickertape/story-library`) |

## Research

Facts from the repository and the feeds, taken on 1 December 2026. Each shapes the design.

1. **The image part has no `kind` option.** `kit/core/src/parts/image.ts` takes `image`, `alignment`, `fill`, `widthMm` and `indent`. The kind is found by `classifyImage` in `kit/core/src/raster/image.ts`, from the picture's brightness: two tones, with at most 15 percent in the middle, is `lineart`, and `lumaToDots` then uses the Otsu threshold. So the sudoku is a picture with only black and white. It is drawn at the exact dot width it will print at (`fill` false, no `widthMm`), so the kit never resamples it and makes no grey.
2. **`drawText` needs a `Face`, and the kit exports only `Font`.** `bodyFont` is exported, `bodyFace` is not. The app therefore cannot draw digits with the kit's fonts through the package name. It draws them from a small table of 5 by 7 dot patterns in `digits.ts`, scaled by a whole number. This keeps the rule that apps import the kit by name and adds nothing to the kit.
3. **`pngDriver.encode(job, profile)` writes a 1-bit PNG.** It takes a `NormalizedDeviceProfile` it does not read. The app gets one from `validateDeviceProfile(PROFILE_80MM)`.
4. **`runJob` calls `layout` with no budget.** The browser-printing design shows `runJob` calling `layout` and `render` on the document it is given. So the budget cannot go through `runJob`. The app lays out once with `lengthBudgetMm`, reads the `layoutReport`, and builds the reduced document itself from the notes (the Decisions). A Decision names the Section by the index of the top-level part, and every Section is one top-level part, so the replay is a few lines.
5. **The budget removes the lowest priority first, and a part with no priority has 50.** `reduce` in `kit/core/src/layout/budget.ts` removes parts at the lowest priority, uses a part's variants before it removes it, and removes later parts first. After the four Cut_Order Sections are gone it would start on the children of the other Sections, which have priority 50. So the app keeps only the Decisions of the Cut_Order Sections and stops at the first other one (Requirement 15.4).
6. **`reduce` never removes a part that holds a `cut`.** The to-do Section holds `cut` Parts when the kit has `tearCut`, so it is safe by itself. Without `tearCut` it is safe because of Research 5.
7. **`expand` does not change the order or the count of top-level parts.** A Section is a standard `group`, so its index in the expanded document is its index in the input. A Section's variants hold kit pieces too, and `expand` walks every object key, so they are expanded as well.
8. **The old `stub` takes a title of at most 24 characters and needs a `code`.** A to-do of up to 60 characters cannot be a kit stub before `stub-additions`. After it, the title may be up to 60 characters, `code` is optional and `big` makes the text double size (16 columns on the body face, so a to-do wraps in the stub). The two cases are different enough that the app builds the fallback itself (Decision 2).
9. **A mid-page `cut` of style `tear` or `partial` exists only after `stub-additions`.** Today `cut` has no options and always means a full cut, and `layoutCut` makes a blank feed row. Using it between stubs would cut the paper. The app therefore never builds a `cut` unless the probe says `style` is accepted (Requirement 6.9).
10. **The feeds.** Open-Meteo answered on 1 December with `access-control-allow-origin: *`, no key, and for the query in Requirement 10.1 gave `daily.time`, `weather_code`, `temperature_2m_max`, `temperature_2m_min`, `precipitation_probability_max` and `wind_speed_10m_max` as lists of one number, with units `°C`, `%` and `km/h`. The Wikipedia feed answered with `access-control-allow-origin: *`, no key, and gave the keys `tfa`, `mostread`, `image`, `news`, `onthisday` and `dyk`. `news` held 4 items, each with `story` (an HTML string) and `links`. `onthisday` held 18 items, each with `text`, `year` and `pages`. The app reads only `news[].story`, `onthisday[].text` and `onthisday[].year`.
11. **Licences.** Wikipedia text is CC BY-SA 4.0. The credit must say that the headlines are shortened. Open-Meteo is CC BY 4.0 and free for non-commercial use. Requirement 12.1 makes the builder check both again and write the answer in `docs/research/morning-paper-feeds.md` before any news code.
12. **There is no one-minute ghost story.** `docs/research/story-candidates.md` on `spec/story-library` counts ghost stories by shelf: 1 minute 0, 3 minutes 0, 5 minutes 1. With the Daily Haunt on, the story is left out and the Fits_Panel says `No one-minute ghost story`. If the library gains one, the same code prints it.
13. **The deploy release flag is `TICKERTAPE_RELEASE=1`.** `isReleaseBuild(env)` is true only then. The judge build is the published build, so "on in the judge build" means "on when `__TICKERTAPE_RELEASE__` is true" (Decision 6).
14. **Settings keys.** `settingsKey("paper", name)` gives `paper.<name>`. The browser-printing spec saved the printer choice under `tickertape:<appName>:device`, which `clearOwnData` would not remove. The orchestrator decided: the kit's device key becomes `<appName>:device` (so `paper:device`), as a bug fix to stage 3 outside this spec. Requirement 23.3 stays true, and the Browser_Test checks that every `localStorage` key and cache name after Print starts with `paper`. The Stage_Record notes it.

## Decisions

1. **One builder.** `buildPaper` makes the document for the preview and for the print. The page never builds parts. This is the only way to keep "preview equals print" true.
2. **The to-do stub has two builders behind one function.** `todoStub(text, index, caps, context)` returns a Big_Stub when `caps.bigStub` is true and a Fallback_Stub otherwise. The Fallback_Stub is not the kit's `stub` piece (Research 8). It is a `group` of bold `textLine` Parts, centred at 32 columns or the paper's columns if fewer. The two give the same words (Requirement 7.7).
3. **Capabilities are found by trying.** `detectCapabilities(kit, profile)` expands and lays out three small probe documents. The app never names an export that only `stub-additions` adds. If that spec is built, the probes pass and the paper gets better with no code change.
4. **Fetch on open and on Place change.** Tony's answer says weather and news are fetched when he presses print. A first-time visitor must also see a finished paper at once (Requirement 18.4), and a changed Place must show its own weather. So the page fetches once when it opens, once on each change of Place, and once when Print is pressed. Nothing else triggers a fetch. This departs from Tony's answer, which said only on Print. The Stage_Record lists it, and Tony may change it.
5. **A done to-do is removed, not ticked.** Tony's answer says no tick boxes and that he can remove the done ones before the next print. Each row has a "Remove" button. A row has no "done" state.
6. **Daily Haunt default.** On when `__TICKERTAPE_RELEASE__` is true, off otherwise, and a saved choice always wins. Tony's rule is "on in the judge build", and the judge build is the release build.
7. **Place from the device.** "Use my location" gives `lat` and `lon` rounded to two decimal places (about 1 km), the device's time zone from `Intl.DateTimeFormat().resolvedOptions().timeZone`, and the name `Near <nearest listed city>`. The paper is always named. The position stays on the device.
8. **The machine is copied, not shared.** The kit has no machine component (slot, paper sheet, framing), and apps may not import each other. `apps/brief/src/ui/Machine.ts` and `machine.css` repeat the Story dispenser's slot, paper and look. The task reads `apps/stories/src/` first and copies its numbers and class names. The rule is that the two look the same, which a visual check by Tony confirms. A later step can move the machine into the kit.
9. **The sudoku is generated, not stored.** A seeded generator is smaller than a bank of 700 puzzles, gives a new puzzle for every date, and the uniqueness test runs over two years of dates. The cost is a short search at build of the paper (a few milliseconds). `puzzleFor` keeps its last answer.
10. **The Browser_Test is part of `pnpm test`.** It builds the app, serves it with `vite preview` on `127.0.0.1` and opens it in headless Chromium. It fails with a clear install message if the browser is missing (Requirement 21.3), so a green `pnpm test` always means the page works. CI and the publish workflow need `pnpm exec playwright install --with-deps chromium` before `pnpm test`. Task 1.2 adds it to `.github/workflows/ci.yml`. The publish workflow belongs to `deploy-workflow`, so the orchestrator adds the same line there, and the Stage_Record says so.
11. **Components are render functions.** `apps/brief/src/ui/` uses `defineComponent` and `h`, as `kit/web/src/vue/` does. That needs no Vue plugin for Vite and no new dependency. `shortcut: render functions are wordier than single-file components, switch if the form grows past about 400 lines.`
12. **Budget numbers are estimates.** 30, 45, 60 and 90 cm, default 60, are the spec's guess at what a full paper needs. A full paper at 58 mm with eight to-dos and a story is probably 60 to 80 cm. The first real print on Wednesday replaces the guess with a measurement, and the Stage_Record asks for it.
13. **Daylight is the difference of the printed times.** `daylightMinutes = round(sunsetMs / 60000) - round(sunriseMs / 60000)`. Printing hours and minutes from the same two rounded numbers means the three printed values never disagree by a minute.

## Architecture

### Files

```
apps/brief/
  package.json                 @tickertape/app-brief; scripts dev, build, preview, typecheck
  index.html                   one page; <p class="build-version" data-build-version>%BUILD_VERSION%</p>
  vite.config.ts               viteSettings("paper", version); writes sw.js and manifest at build
  tsconfig.json                as today
  src/
    main.ts                    mounts App, registers the worker
    site.ts                    the only import of @tickertape/deploy (or the local stand-in, Req 23.5)
    stories.ts                 the only import of @tickertape/story-library; loadPaperStories()
    kit.ts                     re-exports the kit names the receipt code takes as arguments
    receipt/
      types.ts                 DateKey, Place, Paper_Input, Paper_Result, Fit, SectionId, Decision
      words.ts                 every fixed string on the paper, as data
      date.ts                  dayNumber, addDays, dateInZone, dateInWords, parseDateKey
      cities.ts                CITIES, cityById, nearestCity
      sun.ts                   sunTimes, darkHours, formatLocalTime, formatDaylight, skyLines
      moon.ts                  moonPhase, moonLines
      countdown.ts             countdown(date)
      sudoku.ts                puzzleFor, countSolutions, seededRandom
      digits.ts                DIGIT_PATTERNS
      sudoku-image.ts          drawSudoku, drawSolution, toImageData
      weather.ts               weatherUrl, parseWeather, weatherWords, weatherLines
      news.ts                  newsUrl, parseNews, plainText, shortenHeadline, newsLines
      data.ts                  fetchWeather, fetchNews (take a Fetcher), age, useData, Last_Good_Data
      story.ts                 pickStory, storyLines
      todos.ts                 normaliseTodos, todoStub, tearLine
      capabilities.ts          detectCapabilities
      sections.ts              one function for each Section, SECTION_ORDER, PRIORITY
      budget.ts                decisionsFrom, applyDecisions
      fits.ts                  fitsFor
      store.ts                 load and save settings through an injected StorageLike
      build.ts                 buildPaper
  src/ui/
    App.ts                     the Desk
    Machine.ts, machine.css    slot, paper, framing (Decision 8)
    Form.ts                    place, to-dos, note, settings
    FitsPanel.ts               the Fits
    text.ts                    every screen string, as data
    usePaper.ts                state, saved settings, fetch on open and on Print, preview
  test/
    receipt/*.test.ts          unit and property tests, one file for each module
    ui/*.test.ts               views rendered with @vue/server-renderer
    e2e/harness.ts             build, preview, launch Chromium
    e2e/print.e2e.test.ts      the Browser_Test
    fixtures/                  sample feed answers
    fakes/                     fakeFetcher, fakeStorage, fixedClock, fakeKit
```

### Order of the Sections and their priorities

```ts
export const SECTION_ORDER = [
  "masthead", "weather", "news", "onThisDay", "sky", "moon",
  "sudoku", "story", "storyStub", "note", "todos",
] as const;
export type SectionId = (typeof SECTION_ORDER)[number];

export const PRIORITY: Record<SectionId, number> = {
  masthead: 100, weather: 100, news: 100, sky: 100, storyStub: 100, note: 100, todos: 100,
  onThisDay: 10, moon: 20, story: 30, sudoku: 40,
};
export const CUT_ORDER: readonly SectionId[] = ["onThisDay", "moon", "story", "sudoku"];
```

The top-level `parts` of the document are the Sections that exist, in `SECTION_ORDER`, and `buildPaper` keeps `ids: SectionId[]`, the id at each index. `onThisDay` comes after `news` because it is the line under the headlines. `moon` comes after `sky`.

## Components and Interfaces

### Types (`receipt/types.ts`)

```ts
export type DateKey = string; // "2026-12-01"

export interface Place { id: string; name: string; country: string; lat: number; lon: number; timeZone: string }

export interface Dated<T> { data: T; fetchedAtMs: number }   // age = nowMs - fetchedAtMs

export interface PaperInput {
  date: DateKey;
  place: Place;
  haunt: boolean;
  todos: readonly string[];            // already normalised, first to-do first
  note: string;
  weather: Dated<WeatherDay> | null;   // null: no data for today
  news: Dated<NewsDay> | null;
  stories: readonly Story[];           // from loadPaperStories()
  storiesAddress: string | null;       // full address of the Story dispenser, or null
  budgetCm: number;
  partialCut: boolean;                 // the saved setting, before the profile and kit checks
  nowMs: number;
}

export interface Fit { part: SectionId; state: "full" | "shortened" | "left-out"; reason: string | null }

export type PaperResult =
  | { ok: true; document: ReceiptDocument; page: Page; fits: Fit[]; lengthCm: number; overBudget: number | null }
  | { ok: false; field: string; message: string };
```

`overBudget` is the number of centimetres over (one decimal place), or `null` when the paper is within the budget.

### The kit argument

```ts
export interface Kit {
  expand: typeof expand; layout: typeof layout; contextFor: typeof contextFor;
  componentParts: typeof componentParts; everydaySkin: AcceptedSkin; halloweenSkin: AcceptedSkin;
  standardRegistry: PartRegistry;
}
export interface Capabilities { bigStub: boolean; tearCut: boolean; partialCut: boolean }
```

`kit.ts` exports `realKit`, built from `@tickertape/core`. Tests give a `fakeKit` that wraps `realKit` to count calls, and pass `Capabilities` by hand to force the fallback.

### `buildPaper(input, profile, kit, caps)`

1. `contextFor(profile.printer)` gives the context and the columns. A failure returns `{ ok: false, field, message }`.
2. For each Section id in `SECTION_ORDER`, call its function in `sections.ts` with `(input, context, caps, kit)`. It returns `Part | null`. A `null` becomes a left-out Fit with its reason.
3. Wrap each non-null Part in `{ name: "group", priority: PRIORITY[id], children: [...] }`, with `variants` for `sudoku`. The document is `{ version: CURRENT_VERSION, parts }`.
4. `expand(document, kit.componentParts(skin), kit.standardRegistry, undefined, context)`. The skin is `halloweenSkin` when `input.haunt` and `everydaySkin` otherwise. A failure returns `{ ok: false }` with the Section's name in the message.
5. `layout(expanded, profile.printer, { lengthBudgetMm: input.budgetCm * 10 })`. Read the notes.
6. `decisions = decisionsFrom(report, ids)`, and `final = applyDecisions(expanded, decisions)`.
7. `layout(final, profile.printer)` gives `page`. `lengthCm = round(page.totalLengthMm / 10, 1)`. `overBudget` is `lengthCm - budgetCm` rounded to one decimal place when positive, else `null`.
8. `fits = fitsFor(ids, decisions, reasons, page)`.

Nothing in this function reads the clock, storage or the network.

### Dates (`receipt/date.ts`)

```ts
export function dayNumber(date: DateKey): number;                    // days since 1970-01-01, civil calendar
export function addDays(date: DateKey, n: number): DateKey;
export function parseDateKey(text: string): DateKey | null;          // strict YYYY-MM-DD, real dates only
export function dateInZone(nowMs: number, timeZone: string): DateKey; // Intl en-CA, year month day
export function dateInWords(date: DateKey): string;                  // "Tuesday 1 December 2026"
```

`dayNumber` uses the standard days-from-civil algorithm, so it needs no `Date`. The weekday is `(dayNumber + 4) mod 7` with Sunday as 0, because 1970-01-01 was a Thursday. The name lists are fixed arrays.

### Cities (`receipt/cities.ts`)

```ts
export const CITIES: readonly Place[];              // London first, about 100
export function cityById(id: string): Place | undefined;
export function nearestCity(lat: number, lon: number): Place;   // haversine distance, ties broken by list order
```

The list is plain data, one object a line. It is chosen for spread, not for size: every continent, every whole-hour zone that has a large city, and the big cities a visitor is likely to pick. The tests check the rules in Requirement 3.3 and 3.4, so the builder can change a city and the rules still hold.

### Sun and dark hours (`receipt/sun.ts`)

NOAA's general solar calculation, with integer-free but plain floating-point arithmetic. For a `date` and `lat`, `lon` in degrees:

```
γ     = 2π / 365 × (dayOfYear - 1)                              (radians; noon UTC)
eqt   = 229.18 × (0.000075 + 0.001868 cos γ - 0.032077 sin γ - 0.014615 cos 2γ - 0.040849 sin 2γ)   (minutes)
decl  = 0.006918 - 0.399912 cos γ + 0.070257 sin γ - 0.006758 cos 2γ + 0.000907 sin 2γ - 0.002697 cos 3γ + 0.00148 sin 3γ   (radians)
cos H = cos(zenith) / (cos lat cos decl) - tan lat tan decl
```

`zenith` is 90.833 degrees for sunrise and sunset, and 108 degrees for full dark (the sun 18 degrees below the horizon, the end of astronomical twilight). When `cos H` is above 1 the sun never reaches that height that day, and below -1 it never goes below it. `H` is in degrees. The event times in minutes after 00:00 UTC of `date` are `720 - 4 (lon + H) - eqt` for the morning and `720 - 4 (lon - H) - eqt` for the evening. They can be below 0 or above 1440 for places far from UTC, which is correct: the instant is `dayNumber(date) × 86400000 + minutes × 60000`.

```ts
export type SunTimes =
  | { kind: "day"; sunriseMs: number; sunsetMs: number }
  | { kind: "polar-day" } | { kind: "polar-night" };
export function sunTimes(date: DateKey, lat: number, lon: number): SunTimes;

export type DarkHours = { kind: "night"; fromMs: number; untilMs: number } | { kind: "none" };
export function darkHours(date: DateKey, lat: number, lon: number): DarkHours;  // dusk of date, dawn of addDays(date, 1)

export function formatLocalTime(ms: number, timeZone: string): string;          // "07:58"
export function formatDuration(minutes: number): string;                        // "7 h 48 min"
export function skyLines(input: { date; place; haunt }): string[];              // the words for the sky Section
```

`shortcut: the equations are accurate to about a minute and fail inside the polar circles on days near a change from sun to no sun, and the sun is taken at noon UTC for the whole day. Replace with a full ephemeris if a test against the almanac fails by more than 3 minutes.`

`skyLines` returns, for kind `day`: `Sunrise 07:58`, `Sunset 15:53`, `Daylight 7 h 55 min`, and one line `Worked out on this device from the date and place.` For the polar kinds it returns the sentence from `words.ts` and the label line. With the Daily Haunt on, it adds the dark-hours line (`Full dark from 18:04 until 06:12`, or `It does not get fully dark tonight.`).

### Moon and countdown

```ts
export interface Moon { ageDays: number; litPercent: number; phase: MoonPhase }
export type MoonPhase = "New moon" | "Waxing crescent" | "First quarter" | "Waxing gibbous"
                      | "Full moon" | "Waning gibbous" | "Last quarter" | "Waning crescent";
export function moonPhase(date: DateKey): Moon;
export function countdown(date: DateKey): { nights: number; target: "Halloween" | "Christmas Eve" };
export function countdownLine(date: DateKey): string;
```

`moonPhase` takes the age at 12:00 UTC of `date` from a new moon at 2000-01-06 18:14 UTC and the mean synodic month of 29.530588853 days: `age = ((jd - 2451550.1) mod 29.530588853 + 29.530588853) mod 29.530588853`, with `jd = dayNumber(date) + 2440588` (noon UTC of the date) and the reference moment held as the named constant `NEW_MOON_JD = 2451550.1`. `litPercent = round(100 × (1 - cos(2π age / 29.530588853)) / 2)`. The phase name comes from the age in eight equal bins centred on 0, 3.69, 7.38 and so on, so that the new moon is the bin around age 0. The error of the mean month is about a day, which Requirement 17.5 allows. `shortcut: mean lunar month, off by up to about a day, replace with a lunar theory if a printed phase is ever wrong by more than one day.`

`countdown(date)`: let `y` be the year. `halloween = y-10-31`, `christmasEve = y-12-24`. If `date` is on or before `halloween`, the target is `halloween`. Else if on or before `christmasEve`, the target is `christmasEve`. Else the target is `(y+1)-10-31`. `nights = dayNumber(target) - dayNumber(date)`. `countdownLine` gives `Tonight is Halloween.` or `Tonight is Christmas Eve.` for 0, `1 night until Halloween.` for 1, and `N nights until Halloween.` otherwise.

### Sudoku (`receipt/sudoku.ts`, `digits.ts`, `sudoku-image.ts`)

```ts
export type Grid = readonly number[];                       // 81 numbers, 0 is empty
export interface SudokuPuzzle { givens: Grid; solution: Grid }
export function seededRandom(seed: number): () => number;   // mulberry32, returns [0, 1)
export function countSolutions(grid: Grid, limit: number): number;
export function puzzleFor(date: DateKey): SudokuPuzzle;
```

`seededRandom` is mulberry32 (a 32-bit generator in six lines). `puzzleFor` makes the seed `(dayNumber(date) * 2654435761 + 1013904223) >>> 0`, then:

1. Start from the grid `g[r][c] = (3 (r mod 3) + floor(r / 3) + c) mod 9 + 1`, which is valid.
2. Shuffle it with the generator: a permutation of the digits, a permutation of the three row bands and of the rows in each band, the same for columns, and a transpose chosen by the generator. Each step keeps it valid.
3. That is the `solution`. Visit the 81 squares in a shuffled order. For each, empty it. Keep it empty if `countSolutions(grid, 2) === 1`, else put the digit back. Stop when 32 givens remain or the squares are all visited.
4. Before returning, assert `countSolutions(givens, 2) === 1`. If not, throw. This cannot happen and the property test says so.

`countSolutions` is a backtracking search over bitmasks for rows, columns and boxes. It picks the empty square with the fewest candidates, tries each digit, and stops at `limit`. It returns at most `limit`. `puzzleFor` keeps the last result in a one-entry cache keyed by the date.

**The picture.** `drawSudoku(puzzle, contentWidth)` returns a `Bitmap` and its square size:

```
cell = min(48, floor((contentWidth - 18) / 9))     // 384 -> 40, 512 -> 48, 576 -> 48
thin = 1 dot, thick = 3 dots
width = 9 cell + 4 thick + 6 thin = 9 cell + 18
```

The grid has four thick lines (outer edges and the two between boxes on each axis, counted as the lines at 0, 3, 6 and 9) and six thin lines. A given is drawn from `DIGIT_PATTERNS` (5 columns by 7 rows) at scale `s = floor((cell - 8) / 7)`, which is 4 at 40 dots and 5 at 48 dots, centred in its square. `shortcut: the digits are a 5 by 7 dot table, not the kit's face, because the kit does not export a Face (Research 2).`

`drawSolution(grid, contentWidth)` draws all 81 digits with `cell = 18` and digit `scale = 2` (a 10 by 14 dot digit, with a margin of 4 dots across and 2 dots down), thin lines of 1 dot and thick lines of 2, so it is `9 × 18 + 4 × 2 + 6 = 176` dots wide, under half of 384 (192).

`toImageData(bitmap)` calls `pngDriver.encode({ receipts: [bitmap] }, profile)`, turns the bytes into base64 with `btoa` in chunks of 8,192, and returns `{ data, width, height, byteSize }`. The `sudoku` Section is:

```
group(priority 40,
  sectionBar "Sudoku", textLine date, image(alignment center, image: sudokuImage),
  textLine "Yesterday's answer", image(alignment center, image: solutionImage)),
 variants: [ group(sectionBar "Sudoku", textLine date, image(...)) ]
```

### Weather (`receipt/weather.ts`)

```ts
export interface WeatherDay { code: number; highC: number; lowC: number; rainPercent: number; windKmh: number }
export function weatherUrl(place: Place, date: DateKey): string;
export function parseWeather(json: unknown, date: DateKey): { ok: true; day: WeatherDay } | { ok: false };
export function weatherWords(code: number): string;          // "Light rain", "Conditions not available"
export function weatherLines(day: WeatherDay, place: Place, age: string | null): string[];
```

`weatherUrl` builds the address with `URLSearchParams`, with `latitude` and `longitude` to two decimal places. `parseWeather` accepts only `daily.time[0] === date` and finite numbers in the other five lists, with `rainPercent` from 0 to 100, and returns `{ ok: false }` for anything else, including `null` and a string. The word table covers the WMO codes 0, 1, 2, 3, 45, 48, 51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 71, 73, 75, 77, 80, 81, 82, 85, 86, 95, 96 and 99. Temperatures are rounded to whole degrees, and `-0` is written as `0`.

The `weather` Section is a section bar `Weather in <Place name>`, then the lines `<words>. Forecast.`, `High 13 C, low 11 C.`, `Chance of rain 100 percent. Wind up to 21 km/h.`, the age line when there is one, and the credit line `Weather data by Open-Meteo.com, CC BY 4.0.` The degree sign is written as the word `C` after the number so no character depends on the font.

### News (`receipt/news.ts`)

```ts
export interface NewsDay { headlines: readonly string[]; onThisDay: { year: number; text: string } | null }
export function newsUrl(date: DateKey): string;
export function parseNews(json: unknown): { ok: true; day: NewsDay } | { ok: false };
export function plainText(html: string): string;
export function shortenHeadline(text: string, columns: number): string;
export function newsLines(day: NewsDay, columns: number, age: string | null): string[];
```

`parseNews` takes the first three `news[].story` strings that have text after `plainText`, and the first `onthisday[]` whose `text` is a non-empty string and whose `year` is a whole number. It fails when there is no headline. A missing "On this day" is not a failure: the part is left out.

`plainText` removes every `<...>`, decodes the entities named in Requirement 12.5 with a table (and numeric entities by `String.fromCodePoint` within the valid range), and collapses runs of white space. It does not run any HTML parser and never inserts markup.

`shortenHeadline(text, columns)` wraps the text greedily at spaces into lines of at most `columns` characters (a longer word is broken at `columns`). If it takes two lines or fewer, it returns the text unchanged. Otherwise it keeps the first two lines, removes words from the end of the second line until `line2 + "…"` fits in `columns`, and returns `line1 + " " + line2 + "…"`. Because the layout wraps with the same greedy rule, the result takes two lines. The kit's layout wraps at the paper's columns, and `columns` comes from `contextFor`. A test lays the result out and counts the lines.

### Fetching and Last_Good_Data (`receipt/data.ts`)

```ts
export type Fetcher = (url: string, init: { signal: AbortSignal }) => Promise<{ ok: boolean; json(): Promise<unknown> }>;

export interface DataDeps { fetcher: Fetcher; nowMs: number; storage: StorageLike; timeoutMs?: number }

export async function loadWeather(place: Place, date: DateKey, deps: DataDeps): Promise<Dated<WeatherDay> | null>;
export async function loadNews(date: DateKey, deps: DataDeps): Promise<Dated<NewsDay> | null>;
export function formatAge(ageMs: number): string;      // "42 min", "3 h 10 min"
```

`loadWeather` calls `fetcher(weatherUrl(...), { signal })` with an `AbortController` that aborts after `timeoutMs` (default 8,000). On `ok` and `parseWeather` ok, it saves `{ date, placeId, lat, lon, fetchedAtMs: nowMs, day }` under `settingsKey("paper", "weather")` and returns `{ data: day, fetchedAtMs: nowMs }`. On any other outcome, including a throw, it reads the saved value and returns it only if `date` and the place match and `fetchedAtMs <= nowMs`. Otherwise it returns `null`. It never throws. The page's real Fetcher is `(url, init) => fetch(url, init)` in `src/ui/usePaper.ts`, the only place `fetch` is written.

`loadNews` is the same with the date as the only key. An age line is made from `nowMs - fetchedAtMs` when it is above 0 (`as it was 3 h 10 min ago`). Data from this very press has age 0 and no line.

### Story (`receipt/story.ts`, `src/stories.ts`)

```ts
export function pickStory(date: DateKey, stories: readonly Story[], opts: { ghostOnly: boolean }): Story | null;
export function storyLines(story: Story): { head: string[]; paragraphs: string[]; credit: string };
```

`pickStory` filters to `shelf === 1` (and `ghost` when asked), sorts by `id`, and returns `list[dayNumber(date) mod list.length]`. `src/stories.ts` is:

```ts
import { loadStories } from "@tickertape/story-library";
export type StorySelector = (load: () => Story[]) => Story[];
export const loadPaperStories = (select: StorySelector): Story[] => select(loadStories);
```

`site.ts` exports `selectStories`, which is `(load) => storiesForBuild(env, load)`, so a release build leaves out every story that is not reviewed. `usePaper.ts` calls `loadPaperStories(selectStories)`. `stories.ts` never imports `@tickertape/deploy` (Requirement 1.5).

**Stand-ins.** Prefer the real packages: `kit/deploy` and the story library should be merged before this app is built. If one is missing, the stand-in `site.ts` gives `selectStories(load)` that returns `[]` in a release build (`__TICKERTAPE_RELEASE__` true), because it cannot tell which stories are reviewed and so returns no unreviewed story, and `load()` in any other build. The stand-in `vite.config.ts` defines `__TICKERTAPE_RELEASE__` as `process.env.TICKERTAPE_RELEASE === "1"`. When the story library is missing, `loadPaperStories` returns `[]` and the Fits_Panel says `No one-minute story in this build.` Fake stories for the Browser_Test enter only through a harness alias under `apps/brief/test/` (a Vite `resolve.alias` of `@tickertape/story-library` in the harness build), never through `src/`. Without `@tickertape/deploy` there is no service worker and no manifest, so Requirements 23.2 and 23.6 are unmet, and the Stage_Record says so.

### To-dos (`receipt/todos.ts`)

```ts
export const MAX_TODOS = 8, MAX_TODO_CHARS = 60;
export function normaliseTodos(raw: readonly unknown[]): string[];       // trim, drop empty, keep text of 1..60 chars, first 8
export function todoStub(text: string, index: number, caps: Capabilities, ctx: ComponentContext): Part;
export function tearLine(caps: Capabilities, ctx: ComponentContext, partial: boolean): Part;
export function todosSection(todos: readonly string[], caps: Capabilities, ctx: ComponentContext, partial: boolean): Part | null;
```

`todosSection` walks the list from the last to the first. For each it puts the stub, and between two stubs a `tearLine`. So the first to-do is at the foot. The group has no `cut` unless `caps.tearCut` is true.

**Big_Stub.** `{ name: "stub", title: text, big: true }`, expanded by the kit.

**Fallback_Stub.** `columns = min(32, ctx.columns)`, `outer = floor((ctx.columns - columns) / 2)`. The text is wrapped at spaces into lines of at most `columns` characters (a longer word is broken at `columns`), each line is a `textLine` with `runs: [{ text, bold: true }]` and `indent = outer + floor((columns - length) / 2)`. A blank line comes before and after. The stub is 58 mm wide on every paper and sits in the middle.

**Tear_Line.** In order of preference:

| Condition | Part |
| --- | --- |
| `caps.partialCut` and the saved setting is "Partial cut" | `{ name: "cut", style: "partial" }` |
| `caps.tearCut` | `{ name: "cut", style: "tear" }` |
| otherwise | one `textLine`: `"- "` repeated, cut to `ctx.columns` characters, trailing space removed |

The partial cut applies only when `caps.partialCut` is true. That needs the kit's partial cut and the real `profile.printer.partialCut` of the profile in use, because `detectCapabilities` is given the profile and never adds `partialCut` to a printer (Requirement 7.2). A `cut` of style `full` is never produced, and a test scans the document for it.

### Capabilities (`receipt/capabilities.ts`)

```ts
export function detectCapabilities(kit: Kit, profile: DeviceProfile): Capabilities;
```

The probes use the profile the app was given, `profile.printer`, and never add `partialCut` to it:

1. `bigStub`: `kit.expand` and `kit.layout` of a document with one `{ name: "stub", title, big: true }`, where `title` is 60 characters (`"abcdefgh ".repeat(7).slice(0, 60)`, whose last character is a letter), using `kit.componentParts(kit.everydaySkin)`. True when both return `ok`.
2. `tearCut`: a document of two stubs (`textLine` Parts) with `{ name: "cut", style: "tear" }` between them. True when `expand` and `layout` return `ok` and the laid-out page shows that cut as a tear and not as a full cut (the exact field is read from `kit/core/src/layout` in task 4.2). A kit that accepts the style and still lays out a full cut gives false.
3. `partialCut`: `tearCut` and `profile.printer.partialCut` and `kit.layout` of a document with `{ name: "cut", style: "partial" }` on `profile.printer` returns `ok`.

Each probe is wrapped in `try`, and a throw counts as false. The result is memoised by the app for the session and the profile.

### Budget replay and Fits (`receipt/budget.ts`, `receipt/fits.ts`)

```ts
export type Decision = { kind: "removed"; index: number } | { kind: "variant"; index: number; use: number };
export function decisionsFrom(report: readonly LayoutNote[], ids: readonly SectionId[]): { decisions: Decision[]; stoppedEarly: boolean };
export function applyDecisions(document: ReceiptDocument, decisions: readonly Decision[]): ReceiptDocument;
export function fitsFor(ids: readonly SectionId[], absent: ReadonlyMap<SectionId, string>, decisions: readonly Decision[], page: Page): Fit[];
```

`decisionsFrom` walks the notes in order. A note of kind `part-removed` or `variant-used` whose `path` is `["parts", i]`, with `ids[i]` in `CUT_ORDER`, becomes a Decision (a `variant-used` note gives `use` from its `variant` field). The first other note of those two kinds ends the walk and sets `stoppedEarly`. Other kinds of note (`truncated`, `image-scaled`, `budget-exceeded`) are skipped.

`applyDecisions` returns a new document. It removes each `removed` index, and for `variant` replaces the part with `variants[use - 1]`, keeping the `priority`. A removal wins over an earlier variant of the same index. It never changes the input.

`fitsFor` makes one Fit for each Section that can exist in this edition: `full`, `shortened` for a `variant` Decision, `left-out` for a `removed` Decision (reason `Over the length budget`), and `left-out` for each id in `absent` with the reason given there. After it, a check compares each id with the page's reading text and throws in tests only (the property).

The reasons table is in `words.ts`:

| Id | Reason |
| --- | --- |
| `weather`, `news`, `onThisDay` with no data | `No data for today.` |
| `moon` with the Daily Haunt off | `Only in the Daily Haunt.` |
| `story` with the Daily Haunt on and no ghost story | `No one-minute ghost story.` |
| `story` with the Daily Haunt off and no story | `No one-minute story in this build.` |
| `note` empty | `Nothing typed.` |
| `todos` empty | `Nothing typed.` |
| a Section the budget removed | `Over the length budget.` |
| `sudoku` after its variant | `Yesterday's answer left out to save paper.` |
| `storyStub` with no site address | not left out: the stub prints, the QR code does not, and the reason reads `No QR code until the site address is set.` for a `full` Fit |

A Section whose slice is not built is not in the list (Requirement 24.4), so `SECTIONS_BUILT` in `sections.ts` lists the ids of the slices that exist. Each slice adds its ids.

### The story stub and the note

`storyStub`: `group(stub{title:"Another story?", code:"Story dispenser", note:"Scan or visit the site"}, qrCode{data: storiesAddress})`, the `qrCode` only when `storiesAddress` is set. `storiesAddress` is made in `site.ts`: `siteAddress()` and `appBase("stories")`, joined by removing a trailing `/` of the first and a leading `/` of the second, or `null` when `siteAddress()` is `null`.

`note`: `group(sectionBar{title:"Note"}, textLine(note))`, with the wrapped paragraph kept whole.

### Saved settings (`receipt/store.ts`)

```ts
export interface StorageLike { getItem(key: string): string | null; setItem(key: string, value: string): void }
export interface Settings { place: Place; todos: string[] | null; note: string; haunt: boolean | null; partialCut: boolean; budgetCm: number }
export function loadSettings(storage: StorageLike, releaseBuild: boolean): Settings;
export function saveSetting(storage: StorageLike, name: SettingName, value: unknown): void;
```

The names are `place`, `todos`, `note`, `haunt`, `partialCut` and `budget`, with the keys from `settingsKey("paper", name)`. `todos: null` means no list was ever saved, which gives the two examples (Requirement 18.5). `haunt: null` gives the release default. Every load validates each value on its own and falls back for it alone. `setItem` that throws is caught, and the value is kept for the session.

### The page (`src/ui`)

`usePaper.ts` is the one place with state. It holds the form values, loads and saves the settings, runs `loadWeather` and `loadNews` on open and on Print, calls `buildPaper`, and exposes `paper` (a ref of `PaperResult`), `fits`, `print()` and the setters. The preview is drawn with `runJob` on a second screen printer made with `reducedMotion: () => true`, on the same Surface as the `ScreenPrinter` Control, whenever the form or the data changes (after 300 ms of quiet). It is never sent to a USB printer. Print uses the hook `usePrinting({ document, profile, appName: "paper", env, reducedMotion: browserReducedMotion })` and the document of the Paper built at that press.

`shortcut: the app reads the real signatures of runJob, createScreenPrinter and usePrinting in kit/web/src when tasks 8.3, 8.4 and 8.7 start, and uses those. If the document cannot be changed after the hook is made, the app makes a new hook state for each Print. If a name in this design does not exist, the task stops and says so, and does not invent it.`

The Desk is two columns above 900 px wide. The form is the left column and the Machine is the right, sticky to the top. Below 900 px the Machine sits under the form. The Print button is in a bar at the foot of the form column on a wide screen and `position: fixed; bottom: 0` on a phone, with padding at the foot of the page equal to the bar's height. The Print button, the fixed bar and the Machine have `data-testid` values `print-button`, `print-bar` and `screen-paper`. The page has `data-slip="idle|printing|done|failed"` on `screen-paper`.

| Control (page) | Source | Text |
| --- | --- | --- |
| Place choice, "Use my location" | `Form.ts` | `ui/text.ts` |
| To-do rows, "Add a to-do", "Remove" | `Form.ts` | `ui/text.ts` |
| Note, "Cut between stubs", "Paper length", "Daily Haunt" | `Form.ts` | `ui/text.ts` |
| Fits_Panel | `FitsPanel.ts` | `ui/text.ts`, `receipt/words.ts` |
| Machine, ScreenPrinter, PrintButton, PrinterStatus, ErrorNotice, PrinterConnect, PaperPicker | kit controls inside `Machine.ts` | kit `ScreenText` with the app's overrides |

### The Browser_Test (`test/e2e`)

`harness.ts`:

```ts
export async function startApp(): Promise<{ url: string; stop(): Promise<void> }>;
export async function launchChromium(): Promise<Browser>;   // throws the message of Requirement 21.3 when missing
```

`startApp` calls Vite's `build` with `configFile: "apps/brief/vite.config.ts"`, `build.outDir` a folder made with `fs.mkdtemp`, `logLevel: "silent"`, then `preview` with `preview: { host: "127.0.0.1", port: 0, strictPort: false }`. The page URL is the server's first local URL plus the app's base. `stop` closes the server and deletes the folder. `launchChromium` calls `chromium.launch({ headless: true })` and, when it throws a message that contains `Executable doesn't exist` or `playwright install`, throws `Error("Chromium for Playwright is not installed. Run: pnpm exec playwright install chromium, then run pnpm test again.")`. Any other launch error is passed on unchanged.

`print.e2e.test.ts` runs for two viewports. For each: a new context with the viewport, `reducedMotion: "reduce"` and `serviceWorkers: "block"` (a service worker would answer requests that `route` never sees); `context.route("**/*", ...)` continues a request only when its host is `127.0.0.1`, answers the two feed addresses with fixture answers and `access-control-allow-origin: *` (from slice 2 and 3), and aborts the rest; open the page; check `data-slip` is not `done`; count the requests to the feed addresses with a request listener; check the Print button is in the viewport; click it once, and require exactly one more request to each feed that the slice fetches; wait for `[data-testid="screen-paper"][data-slip="done"]`; evaluate the canvases for a black pixel; read the text copy; check every `localStorage` key and every name from `caches.keys()` starts with `paper`. Per-test timeout 60,000 ms, `beforeAll` timeout 120,000 ms for the build.

`shortcut: one build for both viewports, one browser for the file. The test needs about 15 to 30 seconds. If it gets slower, build once in a vitest global setup.`

## Data Models

```ts
type SettingName = "place" | "todos" | "note" | "haunt" | "partialCut" | "budget" | "weather" | "news";
interface SavedWeather { date: DateKey; placeId: string; lat: number; lon: number; fetchedAtMs: number; day: WeatherDay }
interface SavedNews    { date: DateKey; fetchedAtMs: number; day: NewsDay }
type Decision = { kind: "removed"; index: number } | { kind: "variant"; index: number; use: number };
```

## Error Handling

| Failure | What happens |
| --- | --- |
| Weather or news fetch fails, times out, or is refused by the parser | Last_Good_Data for today, with its age, or the part is left out. The paper still prints. |
| Position refused or slow | The old place stays. A message with numbered steps appears. |
| Saved value bad | That value alone falls back to its default. |
| `buildPaper` returns `{ ok: false }` | The Machine shows the last good paper and a message with numbered steps. Print is disabled until a paper builds. |
| Print fails | The kit's `ErrorNotice` shows its steps. Data and settings stay. |
| Browser missing for the test | The one clear message of Requirement 21.3. |
| Kit too old for `big` or `tear` | The probes say so and the Fallback_Stub and the characters line are used. |

## Correctness Properties

### Property 1: The same input gives the same paper

For random Paper_Inputs (dates, places from the City_List, haunt on or off, up to eight to-dos, notes, weather and news present or absent, budgets from the four choices) and the three paper widths, `buildPaper` called twice gives equal documents, equal pages and equal Fits, and a changed `nowMs` that does not change an age line changes nothing. A scan of `apps/brief/src/receipt/` finds no `Date.now`, `new Date()`, `Math.random`, `performance.now` or `fetch`.

**Validates: Requirements 2.6, 15.8, 1.3**

### Property 2: The Sections come in Tony's order

For random Paper_Inputs, the ids of the Sections in the document are a subsequence of `SECTION_ORDER`, `masthead` is first and `todos` is last when both exist, and the reading text of the page holds the Sections' text in that order.

**Validates: Requirements 2.2, 2.3, 2.4, 6.3**

### Property 3: Every paper names its place and date

For random inputs at the three widths, the reading text holds the Place's name in the masthead tagline, the date in words, and (when the weather is present) the weather heading with the same name. A device Place is named `Near <city>`.

**Validates: Requirements 3.8, 4.4, 3.6**

### Property 4: Dates are right for every day

For random dates from 2000-01-01 to 2100-12-31, `addDays(addDays(d, n), -n)` equals `d`, `dayNumber` rises by exactly 1 per day, `dateInWords` has the weekday that `new Date(Date.UTC(y, m - 1, d)).getUTCDay()` gives (the test may use `Date`), and `dateInZone` for a random instant and a random listed zone equals the date that `Intl` gives for that zone.

**Validates: Requirements 4.1, 4.2, 4.3**

### Property 5: The city list obeys its rules

The City_List has 95 to 105 cities, London first, no duplicate id, every time zone accepted by `Intl.DateTimeFormat`, every coordinate in range, every name and country printable in `bodyFont.characters`, and the continent and zone spreads of Requirement 3.3. `nearestCity` of a listed city's own coordinates is that city, and for random points it is the city with the smallest haversine distance.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.6**

### Property 6: Sun times are worked out right and printed in local time

For the dates and places in the almanac table (London, Reykjavik, Singapore, Sydney, Auckland, Tromsø), `sunTimes` is within 3 minutes of the published sunrise and sunset. For random dates and listed cities, the kind is `day` or one of the polar kinds, `sunsetMs > sunriseMs` for `day`, the printed daylight equals the difference of the printed times, and a polar kind prints no time and the sentence of words. For one date, Tromsø in June is `polar-day` and in December is `polar-night`. Each printed time is `HH:MM` in the Place's zone and equals `Intl`'s own text for the instant.

**Validates: Requirements 5.1 to 5.6**

### Property 7: To-dos print first at the bottom, one stub each

For random lists of 1 to 8 to-dos at the three widths, in both stub cases, the reading text of the `todos` Section holds every to-do's words, the to-dos appear in reverse list order (the first to-do last), there is one stub for each to-do, there are `n` Tear_Lines (one above every stub, the top one included) and none after the last stub, and no word is lost (compared with spaces removed and in lower case).

**Validates: Requirements 6.1, 6.3, 6.4, 6.5, 7.4, 7.7**

### Property 8: A full cut is never made between stubs

For random inputs, capabilities and the saved partial-cut setting, the document holds no `cut` Part of style `full` or with no style. WHEN `caps.tearCut` is false it holds no `cut` Part at all. A `cut` of style `partial` appears only when `caps.partialCut` is true and the setting is "Partial cut". `detectCapabilities(kit, profile)` gives `partialCut` false for a profile whose `printer.partialCut` is false, and then the setting is not offered and a saved "Partial cut" has no effect.

**Validates: Requirements 6.6 to 6.9, 7.6**

### Property 9: The app works with the kit it has

With the real kit, `detectCapabilities` equals what the kit really accepts: it is `bigStub` true if and only if `expand` accepts a `stub` with `big` and no `code`, and so on. With `Capabilities` forced to all false, `buildPaper` returns a document that the kit's `expand` and `layout` accept at all three widths. With `Capabilities` forced to true on a kit that supports them, the same holds. When a probe throws (a fake kit whose `expand` throws), the capability is false and nothing throws.

**Validates: Requirements 7.1, 7.2, 7.3, 7.8**

### Property 10: The QR code appears only when the address is set

For random inputs, the document holds a `qrCode` Part if and only if `storiesAddress` is not null, its `data` is that address, the `storyStub` Section is present either way, and no empty `textLine` takes the place of a missing code.

**Validates: Requirements 8.2, 8.3, 8.5**

### Property 11: Weather is read strictly and printed in words

For random valid Open-Meteo answers, `parseWeather` accepts them and `weatherLines` holds the words for the code, whole-degree temperatures, a percentage, a wind speed, the word forecast and the credit line, and none of `null`, `undefined`, `NaN`, `-0`. For answers with a wrong date, a missing list, a string where a number belongs, a rain chance outside 0 to 100, `null` or text that is not JSON, `parseWeather` returns `{ ok: false }`. `weatherUrl` holds the `timezone`, `start_date` and `end_date` of the Place and date, and no key.

**Validates: Requirements 10.1 to 10.5**

### Property 12: Data is never invented

For random sequences of fetch outcomes (good, bad, thrown, slow) and saved values (none, bad JSON, wrong date, wrong place, saved in the future, good), `loadWeather` and `loadNews` return `null` or data that came from a good answer for the same date (and place), and an age equal to `nowMs - fetchedAtMs`. With no good answer and no usable saved value they return `null`, and the paper has no weather or news text. Age lines are never negative and use the form `42 min` or `3 h 10 min`.

**Validates: Requirements 11.1 to 11.8, 10.8**

### Property 13: A headline is at most two lines and stays honest

For random HTML strings, `plainText` has no `<`, no `>` and no listed entity left, and collapses white space. For random texts and columns from 20 to 48, `shortenHeadline` returns the text unchanged when it fits two lines, otherwise a text that takes at most two lines when laid out by the kit at that width, ends with `…`, is a prefix of the original at a word boundary (before the `…`), and is never empty.

**Validates: Requirements 12.4 to 12.6**

### Property 14: News is read strictly and credited

For the fixture answer, `parseNews` gives three headlines and one "On this day" line with its year. For answers with no `news`, an empty list, stories with no text, or `null`, it gives `{ ok: false }` or leaves out "On this day" as Requirement 12.4 says. The news Section holds the credit line with the words `CC BY-SA 4.0` and `Headlines are shortened`, whether or not a headline was cut.

**Validates: Requirements 12.4, 12.7, 12.8**

### Property 15: Every date has a puzzle with exactly one solution

For every date from 2026-01-01 to 2027-12-31 (a loop test, not random), `puzzleFor` gives a `solution` in which every row, column and box holds 1 to 9 once, `givens` is the solution with some squares emptied and no other change, 32 to 40 squares are given, and `countSolutions(givens, 2)` is 1. For random dates from 2000 to 2100, the same holds, and `puzzleFor(d)` equals `puzzleFor(d)`.

**Validates: Requirements 13.1 to 13.4**

### Property 16: The sudoku picture is exact and big enough

For the three content widths, `drawSudoku` gives a Bitmap no wider than the content width, with a square of 40 dots at 384, and at most 48 at the others, and only black and white (a Bitmap has no grey). The picture rendered through the kit (`layout` and `render` of a document with the `image` Part) has the same dots as the drawn Bitmap at the offset the centring gives, which shows the kit did not resample it and read it as `lineart`. The thick lines are 3 dots and the thin lines 1 dot. Every given digit lies inside its square with a margin. `drawSolution` has 18-dot squares, draws its digits at scale 2, and is 176 dots wide at every content width, which is at most half of 384.

**Validates: Requirements 13.5 to 13.9**

### Property 17: The story is chosen by the date and never trimmed

For random lists of stories and dates, `pickStory` is the same for the same inputs, only returns a story of shelf 1 (and ghost when asked), and `null` for an empty list. Over 14 consecutive dates with 7 stories, each story is chosen twice. For random inputs where the `story` Section is present, the reading text holds the story's text with white space collapsed, in full. With `ghostOnly` and no ghost story, the Section is absent and the Fit says `No one-minute ghost story.`

**Validates: Requirements 14.1, 14.2, 14.4, 14.6, 14.7**

### Property 18: The budget cuts in Tony's order and keeps what must stay

For random inputs, all Sections present, and random budgets from 1 to 120 cm: the Sections removed are always a prefix of `onThisDay`, `moon`, `story`, `sudoku` (the ones that exist), and a removed Section's text is entirely absent from the page. The `masthead`, `weather`, `news`, `sky`, `storyStub`, `note` and `todos` Sections are always present when they have data. When the paper is within the budget, nothing is removed. When it is not within the budget after the four cuts, `overBudget` is a positive number and equals `lengthCm - budgetCm` to one decimal place. `sudoku` is shortened (its variant used) before it is removed. The Decisions are the same for the same input.

**Validates: Requirements 15.1 to 15.8, 4.5, 5.8, 8.5, 9.4**

### Property 19: The Fits tell the truth

For random inputs, a Section's Fit is `left-out` if and only if its text is not in the page's reading text, `shortened` only for the sudoku without yesterday's answer, and `full` otherwise. Every `left-out` or `shortened` Fit has a reason from the table, and no reason has `null`, `undefined` or a blank. The Fits are in paper order.

**Validates: Requirements 16.1 to 16.4**

### Property 20: The Daily Haunt changes only what it should

For random inputs, the document with the switch on and the same input with it off have the same words in the `weather`, `news`, `onThisDay`, `sudoku`, `storyStub`, `note` and `todos` Sections. The differences are the masthead title, the `sky` heading and its dark-hours line, the `moon` Section, the countdown line, the story chosen, and the skin. With the switch off there is no moon, no countdown and no `The Dark Hours`. The builder never tests a skin's `id`.

**Validates: Requirements 17.2 to 17.9**

### Property 21: The moon and the countdown are right

For the phase dates in the almanac table (new and full moons of 2026 from a published list, named in the test), `moonPhase` is within one day. For every date, `litPercent` is 0 to 100, the phase is one of eight names, and the age is from 0 up to the synodic month. `countdown` always has `nights >= 0`, picks Halloween for dates up to 31 October, Christmas Eve from 1 November to 24 December, and next Halloween after 24 December, and `countdownLine` says tonight for 0 nights and `1 night` for 1.

**Validates: Requirements 17.5, 17.7** (dark hours, Requirement 17.4, are checked by the unit test of task 26.1)

### Property 22: Saved settings come back, and bad ones never break the app

For random settings, `saveSetting` then `loadSettings` returns the same values. For random bad stored values (missing, text that is not JSON, wrong types, numbers out of range, a place not in the list, a list with bad entries), `loadSettings` returns defaults for each bad value alone, never throws, and never returns the bad text. A `setItem` that throws changes nothing in the loaded values for the session. Every key starts with `paper.`. With `todos` never saved, the examples are used. With `haunt` never saved, the default follows the release flag.

**Validates: Requirements 3.9, 6.2, 6.11, 6.12, 9.1, 15.1, 17.1, 18.5, 23.3**

### Property 23: Every fixed string follows the style rules

For every string in `ui/text.ts` and `receipt/words.ts`, and for every line the builders make from random input: no em dash, no `!`, no `null`, `undefined`, `NaN` or empty text, every character in `bodyFont.characters`, and a button's label starts with a verb.

**Validates: Requirements 20.1 to 20.5, 2.9**

### Property 24: The paper works at every width

For random inputs at 384, 512 and 576 dots, `buildPaper` returns `ok: true`, every placed item lies inside the content width, the masthead is not taller at 576 than at 384, and the to-do stubs are the same width at all three.

**Validates: Requirements 2.7, 2.8, 6.4**

### Property 25: Nothing reaches the network from a test

A scan of `apps/brief/test/` (except the two scan files, which name the strings they search for) and `apps/brief/src/receipt/` finds `fetch(`, `XMLHttpRequest` and `WebSocket` only in `src/ui/usePaper.ts`, and every test that loads data passes a fake Fetcher. Requirement 22.1.

**Validates: Requirements 1.3, 1.7, 22.1**

## Testing Strategy

- **Unit and property tests** are in `apps/brief/test/receipt/` and `apps/brief/test/ui/`, with vitest and fast-check at 100 runs or more. Each property test has a `// Feature: morning-paper, Property N: ...` tag and a name that starts `Property N:`.
- **Fakes.** `fakeFetcher(script)` answers by order from a list of outcomes (an answer, a refusal, a throw, a hang that the abort signal ends). `fakeStorage()` is a `Map`. The clock is the `nowMs` number in the input.
- **Fixtures.** `apps/brief/test/fixtures/open-meteo-london-2026-12-01.json` and `wikipedia-featured-2026-12-01.json` are copies of real answers of 1 December 2026 with `links` and `pages` thinned, labelled as samples.
- **Almanac checks.** `apps/brief/test/receipt/almanac.ts` holds published sunrise and sunset times for six places and moon phase dates for 2026, each with its source named in a comment (timeanddate.com, USNO). If a published value cannot be found by the builder, the builder says so and uses the closest source it can name. The tolerance is 3 minutes for the sun and one day for the moon.
- **Views.** The page's views are rendered with `@vue/server-renderer` in every state (first visit, each Fit state, each job state, haunt on and off) and the HTML is checked for `null`, `undefined`, `NaN`, empty buttons and the `data-testid` values.
- **Browser_Test** as above. It is one example test for two viewports and it grows in each slice (a weather line, a headline, the sudoku picture, the story title, the Daily Haunt switch).
- **Visual check by Tony.** The Machine looking the same as the Story dispenser's is a human check. The Stage_Record asks Tony to compare the two pages.
- **Not proved by tests.** The real MUNBYN printer, real position permission in a phone, the real feeds today (the check of Requirement 12.1 is a one-time record), and the printed length of a full paper. The Stage_Record lists them.
