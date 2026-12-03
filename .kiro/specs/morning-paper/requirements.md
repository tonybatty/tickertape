# Requirements Document

## Introduction

The Morning Paper is the second app built on the Tickertape kit. It is a small paper that Tony would print every day: the date and place, the weather, three headlines, the sun, a sudoku, a one-minute story, a stub with a QR code, a note, and a stub for each to-do. It lives in `apps/brief` and is served at `/tickertape/paper/`. It is not a Halloween novelty. Its Halloween edition is called the Daily Haunt, and it is a switch in the app.

The app has one job for each visitor: show a finished paper at once, and print it with one click. It works with no printer, because the same paper comes out of the screen printer from `@tickertape/web`.

The app builds every paper from one builder, `buildPaper`, in `apps/brief/src/receipt/`. The builder turns the date, the place, the settings and the data into a receipt document, cuts it to the length budget, and says what it did to each part. The page shows the same paper on the screen printer, and prints the same document.

The app is built in six slices, and each slice leaves a working app: (1) masthead, date, place, sun times, to-dos and stub, with Print working; (2) weather; (3) news; (4) the sudoku; (5) the story; (6) the Daily Haunt switch. If the night runs out, whatever is finished still works.

The paper does not depend on the `stub-additions` spec (stage 3b). If that spec is not built, the to-dos use what the kit has today. Requirement 7 says how the app tells the two cases apart.

Conventions used in this document:

- A dot is one pixel of the print head. Sizes are in dots. Columns are always worked out from dots with `contextFor` from `@tickertape/core`, never from a fixed number.
- Paper width is the printer profile's `paperWidth`: 384 dots for 58 mm, 512 dots, and 576 dots for 80 mm. Every part works at all three widths.
- A date is a `DateKey`, the text `YYYY-MM-DD`. "Today" is the date in the chosen place's own time zone.
- All screen text and all text on the paper follows `.kiro/steering/writing-style.md`: British English, short sentences, no em dashes, no exclamation marks, buttons named for what they do, errors that say what happened and then give numbered steps, no raw error text, and never `null`, `undefined` or a blank for a missing fact.
- A number that was not measured is labelled as a forecast, a sample or an estimate.
- Receipt code is in `apps/brief/src/receipt/`. It follows `.kiro/steering/receipt-design.md`.

## Glossary

- **Paper**: The receipt that the app builds for one date, one place, one set of settings and one set of data.
- **Section**: One top-level part of the Paper's document, a `group` with an id and a `priority`. The ids are `masthead`, `weather`, `news`, `onThisDay`, `sky`, `moon`, `sudoku`, `story`, `storyStub`, `note` and `todos`.
- **Paper_Input**: Everything `buildPaper` reads: the date, the place, the Daily Haunt switch, the to-dos, the note, the weather and news data with their ages, the stories, the site address, the length budget, the partial-cut setting and the current time as a number.
- **buildPaper**: The one function in `apps/brief/src/receipt/build.ts` that turns a Paper_Input and a printer profile into a Paper_Result.
- **Paper_Result**: `{ ok: true, document, page, fits, lengthCm, overBudget }`, or `{ ok: false, field, message }`.
- **Place**: `{ id, name, country, lat, lon, timeZone }`. A listed city, or the device's own place from Use my location.
- **City_List**: About 100 listed cities, London first, each with a time zone name from the IANA database.
- **Fit**: `{ part, state, reason }` for one Section. `state` is `full`, `shortened` or `left-out`.
- **Fits_Panel**: The screen list of Fits.
- **Cut_Order**: The order in which the length budget removes Sections: `onThisDay`, `moon`, `story`, then `sudoku`.
- **Protected_Section**: A Section that the budget never removes: `masthead`, `weather`, `news`, `sky`, `storyStub`, `note` and `todos`.
- **Decision**: One removal or one variant that the length budget made, read from the layout report.
- **Kit_Capabilities**: What the installed kit can do, found by trying it: `bigStub`, `tearCut` and `partialCut`.
- **Big_Stub**: A `stub` of the kit made with its `big` option, which `stub-additions` adds. Its text is at double size.
- **Fallback_Stub**: The to-do stub that the app builds from standard parts when the kit has no Big_Stub.
- **Tear_Line**: The line above a to-do stub. A line of characters, a `cut` of style `tear`, or a `cut` of style `partial`.
- **Dated_Data**: Weather or news data with the time it was fetched. Its age is the current time less that time.
- **Last_Good_Data**: Dated_Data saved on the device after a good fetch.
- **Fetcher**: A function the app is given in place of `fetch`. Tests give a fake one.
- **Sudoku_Puzzle**: `{ givens, solution }`, two lists of 81 whole numbers. `0` in `givens` means an empty square.
- **Sudoku_Picture**: The grid drawn as a black and white `Bitmap`, written as a PNG and given to an `image` part.
- **Daily_Haunt**: The Halloween edition. A switch, saved on the device.
- **Dark_Hours**: The Daily Haunt's name for the sky Section.
- **Desk**: The page layout: the form on the left and the screen printer on the right.
- **Machine**: The screen printer with its slot, its paper and its look. The Story dispenser has the same one.
- **Browser_Test**: The test that opens the built page in headless Chromium and clicks Print once.
- **Stage_Record**: The file in `records/` that ends the stage.

## Requirements

### Requirement 1: The app package and its folders

**User Story:** As the developer of the repository, I want the app in its own folder with its receipt code in one place, so that the rules in `structure.md` hold and a third app can copy the shape.

#### Acceptance Criteria

1. THE SYSTEM SHALL keep the app in `apps/brief` as the package `@tickertape/app-brief`, with the receipt code in `apps/brief/src/receipt/`, the page code in `apps/brief/src/ui/`, and the tests in `apps/brief/test/`.
2. THE SYSTEM SHALL import the kit by package name only: `@tickertape/core` and `@tickertape/web`, plus `@tickertape/web/dom` and `@tickertape/web/vue`. THE SYSTEM SHALL NOT import a kit file by path.
3. THE SYSTEM SHALL make no file in `apps/brief/src/receipt/` import `vue`, use the browser's `window`, `navigator`, `localStorage`, `fetch` or DOM `document`, or read the clock. The receipt code takes the current time, storage and the Fetcher as arguments. A test SHALL scan the files and fail on a hit.
4. THE SYSTEM SHALL list `playwright` as a development dependency of `apps/brief`, and SHALL list `vite`, `vue`, `fast-check` and `@vue/server-renderer` as the kit's `kit/web` does.
5. THE SYSTEM SHALL import `@tickertape/story-library` in one file only, `apps/brief/src/stories.ts`, and `@tickertape/deploy` in one file only, `apps/brief/src/site.ts`, so that a missing package changes one file. `stories.ts` SHALL NOT import `@tickertape/deploy`; it takes the release filter from `site.ts` as an argument.
6. THE SYSTEM SHALL add no new part to the kit. THE SYSTEM SHALL change no file in `kit/`. WHERE a task needs a kit function that does not exist, THE SYSTEM SHALL stop and say which spec adds it.
7. THE SYSTEM SHALL need no network, no printer and no browser to pass any test except the Browser_Test (Requirement 21).
8. THE SYSTEM SHALL bundle every asset. THE SYSTEM SHALL fetch only the two data feeds named in Requirements 10 and 12, and only through the Fetcher.
9. THE SYSTEM SHALL list the licence of every new dependency in `NOTICE`, and the two data sources (Requirements 10.6 and 12.6).

### Requirement 2: One builder, the paper in Tony's order, and the same paper every time

**User Story:** As Tony, I want one paper that always reads in the same order and always comes out the same for the same inputs, so that I can trust it and the tests can check it.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide `buildPaper(input, profile, kit, caps)` in `apps/brief/src/receipt/build.ts`. It SHALL be the only code that makes the Paper's document. The preview and the printed paper SHALL both come from it. `caps` is the Capabilities from `detectCapabilities(kit, profile)` (Requirement 7.2).
2. THE SYSTEM SHALL order the Sections as follows: `masthead`, `weather`, `news`, `onThisDay`, `sky`, `moon`, `sudoku`, `story`, `storyStub`, `note`, `todos`. The `moon` Section exists only in the Daily Haunt. `onThisDay` follows the headlines, and `moon` follows `sky`.
3. THE SYSTEM SHALL make each Section one `group` Part with a `priority`, so that the length budget keeps or removes the whole Section.
4. THE SYSTEM SHALL leave out a Section that has nothing to print, and SHALL NOT print an empty heading. A Section left out for lack of data is a Fit with `state` `left-out` and a reason.
5. THE SYSTEM SHALL build only from standard Parts and the kit's pieces (`masthead`, `sectionBar`, `field`, `stub`, `tickList`, `dropCap`, `ornament`) through `componentParts`, and SHALL NOT add a Part to the kit.
6. THE SYSTEM SHALL give the same Paper_Result, dot for dot, for the same Paper_Input, the same profile and the same kit. The builder SHALL use no clock, no random value from `Math.random` and no network. The current time arrives in the Paper_Input.
7. THE SYSTEM SHALL work at the paper widths 384, 512 and 576 dots, and SHALL make no part taller on wider paper unless the narrow page had to drop or shrink something.
8. THE SYSTEM SHALL return `{ ok: false, field, message }` and not throw WHEN the profile is not valid or the kit refuses the document. The message SHALL name the Section.
9. THE SYSTEM SHALL make the text on the paper from the Paper_Input only. THE SYSTEM SHALL NOT put a value on the paper that the Paper_Input does not hold.

### Requirement 3: Places

**User Story:** As a visitor, I want to pick my city or use my location, and always see which place the paper is for, so that the weather and the sun are mine.

#### Acceptance Criteria

1. THE SYSTEM SHALL hold a City_List in `apps/brief/src/receipt/cities.ts` with from 95 to 105 cities. Each city SHALL have an `id`, a `name`, a `country`, a `lat` from -90 to 90, a `lon` from -180 to 180 and a `timeZone` that `Intl.DateTimeFormat` accepts.
2. THE SYSTEM SHALL put London first. Its id SHALL be `london`, its time zone `Europe/London`, and it is the place on a first visit.
3. THE SYSTEM SHALL spread the City_List over every inhabited continent, with at least four cities in each of Africa, Asia, Europe, North America, South America and Oceania, and at least one city in each of the 24 whole-hour zones from UTC-12 to UTC+12 that has one.
4. THE SYSTEM SHALL give each city id as lower-case letters and `-` only, with no two ids equal, and SHALL give each name and country only characters that are in `bodyFont.characters`.
5. THE SYSTEM SHALL offer the cities in a choice control named "Place", and a button named "Use my location".
6. WHEN the visitor presses "Use my location" and the device gives a position, THE SYSTEM SHALL make a device Place whose `lat` and `lon` are the position rounded to two decimal places, whose `timeZone` is the device's own time zone, and whose `name` is "Near " and the name of the nearest listed city by great-circle distance. THE SYSTEM SHALL save the device Place on the device only.
7. WHEN the device refuses the position, has none, or does not answer in 10 seconds, THE SYSTEM SHALL keep the place it had, and SHALL say what happened and what to do next as numbered steps. It SHALL NOT show the raw error.
8. THE SYSTEM SHALL name the Place on the screen, in the form and in the paper heading, and on the paper, in the masthead tagline and in the weather heading. A Place with no name SHALL NOT exist.
9. THE SYSTEM SHALL save the chosen Place under the key `paper.place`. WHEN the saved value is missing, is not valid JSON, names a city that is not listed, or has a number out of range, THE SYSTEM SHALL use London. It SHALL NOT throw and SHALL NOT show the saved text.

### Requirement 4: The date and the masthead

**User Story:** As a reader, I want the paper to say what day it is where I am, so that I know it is today's paper.

#### Acceptance Criteria

1. THE SYSTEM SHALL work out today's `DateKey` from the current time and the Place's time zone, by `dateInZone(nowMs, timeZone)`.
2. THE SYSTEM SHALL write a date in words as the weekday, the day, the month and the year, such as `Tuesday 1 December 2026`, from fixed English name lists in `apps/brief/src/receipt/date.ts`, not from `Intl`, so that every device gives the same text.
3. THE SYSTEM SHALL provide `addDays(date, n)` and `dayNumber(date)`, which count whole days from 1970-01-01 and agree for every date from 2000-01-01 to 2100-12-31, leap years included.
4. THE SYSTEM SHALL print the masthead with the kit's `masthead` piece. Its title SHALL be `The Morning Paper`, or `The Daily Haunt` WHEN the switch is on. Its tagline SHALL be the date in words, a comma, a space and the Place name.
5. THE SYSTEM SHALL keep the masthead and the date whatever the length budget says (Requirement 15.2).

### Requirement 5: Sun times

**User Story:** As a reader, I want sunrise, sunset and the hours of daylight in my city's own time, so that the paper tells me about my day and not London's.

#### Acceptance Criteria

1. THE SYSTEM SHALL work out sunrise and sunset on the device, in `apps/brief/src/receipt/sun.ts`, with `sunTimes(date, lat, lon)`, from the date, the latitude and the longitude only. It SHALL use no network and no clock.
2. THE SYSTEM SHALL return one of `{ kind: "day", sunriseMs, sunsetMs }`, `{ kind: "polar-day" }` or `{ kind: "polar-night" }`. The two times are UTC instants in milliseconds.
3. THE SYSTEM SHALL print each time as `HH:MM` on a 24-hour clock in the Place's own time zone, with `Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" })`.
4. WHEN the kind is `day`, THE SYSTEM SHALL print the sunrise, the sunset and the hours of daylight as hours and minutes, such as `7 h 48 min`. The daylight SHALL equal the sunset less the sunrise, rounded to the minute from the two printed times.
5. WHEN the kind is `polar-day`, THE SYSTEM SHALL say in words that the sun does not set today. WHEN it is `polar-night`, THE SYSTEM SHALL say in words that the sun does not rise today. Neither SHALL print a time.
6. THE SYSTEM SHALL agree with a published almanac to within 3 minutes for the dates and places in the test, and SHALL name the almanac in the test file.
7. THE SYSTEM SHALL label the times as worked out on the device from the date and place, in one short line, so that a reader does not take them for an observation.
8. THE SYSTEM SHALL keep the `sky` Section whatever the length budget says.

### Requirement 6: To-dos

**User Story:** As Tony, I want to type my to-dos, print each on its own stub in big text, and tear each off when the job is done, so that the paper goes on the fridge.

#### Acceptance Criteria

1. THE SYSTEM SHALL let the visitor type up to eight to-dos, each from 1 to 60 characters after the spaces at both ends are removed. Empty to-dos SHALL be ignored. THE SYSTEM SHALL refuse a ninth with a message that says there is a limit of eight and what to do next.
2. THE SYSTEM SHALL save the to-dos on the device under the key `paper.todos`, and SHALL load them again on the next visit. THE SYSTEM SHALL give each to-do row a button named "Remove", so that the visitor can remove the done ones before the next print.
3. THE SYSTEM SHALL print each to-do as its own stub, with no tick box, and SHALL print the first to-do on the list at the very bottom of the paper, so that it tears off first. The to-dos are the last Section.
4. THE SYSTEM SHALL print the to-do text in the largest text the kit has (Requirement 7).
5. THE SYSTEM SHALL put a Tear_Line above every stub, the top one included, and SHALL NOT put one after the last stub, so that the paper ends at the foot of the first to-do's stub. For `n` stubs there are `n` Tear_Lines.
6. THE SYSTEM SHALL use a Tear_Line of characters by default. It works on any printer.
7. WHERE `caps.partialCut` is true (the kit has the partial cut and the real `profile.printer.partialCut` of the printer in use is true), THE SYSTEM SHALL offer a setting named "Cut between stubs", with the choices "Dashed line" and "Partial cut", saved under `paper.partialCut`. WHEN "Partial cut" is chosen, THE SYSTEM SHALL make each Tear_Line a `cut` Part of style `partial`, so that each stub hangs by a tab.
8. THE SYSTEM SHALL NOT offer the setting when `caps.partialCut` is false, which includes a profile whose `printer.partialCut` is false, and SHALL ignore a saved "Partial cut" then.
9. THE SYSTEM SHALL NEVER put a `cut` Part of style `full` between two stubs, or anywhere in the Paper's document. The printer makes its one full cut at the end of the receipt, as the kit always does.
10. THE SYSTEM SHALL show the Tear_Lines on the screen printer (Requirement 19.4).
11. WHEN no to-do is saved, THE SYSTEM SHALL leave the `todos` Section out and say so in the Fits_Panel. WHEN no list has ever been saved, THE SYSTEM SHALL show the two example to-dos of Requirement 18.5 instead.
12. WHEN a saved list is missing, is not valid JSON, is not a list of text, or holds an entry that is not allowed, THE SYSTEM SHALL use the entries that are allowed and drop the rest. It SHALL NOT throw and SHALL NOT show the saved text.

### Requirement 7: Stubs that work without `stub-additions`, and the big stubs when they exist

**User Story:** As Tony, I want the paper to print its to-dos well tonight and better when stage 3b is built, so that a stuck stage 3b never stops the Morning Paper.

#### Acceptance Criteria

1. THE SYSTEM SHALL import nothing from `stub-additions` and SHALL NOT name an export, option or file that only that spec adds. THE SYSTEM SHALL find what the kit can do by trying it (Requirement 7.2).
2. THE SYSTEM SHALL provide `detectCapabilities(kit, profile)` in `apps/brief/src/receipt/capabilities.ts`. It SHALL expand and lay out three small probe documents with the kit it is given and return `{ bigStub, tearCut, partialCut }`. `bigStub` is true only WHEN a `stub` with `big: true`, no `code` and a title of 60 characters expands and lays out without an error. `tearCut` is true only WHEN a document of two stubs with a `cut` of `style: "tear"` between them expands and lays out, and the laid-out page shows that cut as a tear and not as a full cut. `partialCut` is true only WHEN `tearCut` is true, the real `profile.printer.partialCut` is true, and a `cut` with `style: "partial"` lays out on `profile.printer`. The function SHALL NOT throw.
3. WHEN `bigStub` is true, THE SYSTEM SHALL build each to-do as a kit `stub` with `title` set to the to-do text, `big: true` and no `code`.
4. WHEN `bigStub` is false, THE SYSTEM SHALL build each to-do as a Fallback_Stub: one stub, in normal bold text, made from standard Parts. A Fallback_Stub SHALL be a `group` of `textLine` Parts whose runs are bold, broken at spaces into lines that fit 32 columns or the paper's columns, whichever is fewer, and set in the middle of the paper. A word longer than the line SHALL be broken at the line's end. No word SHALL be lost.
5. THE SYSTEM SHALL NOT build the Fallback_Stub with the kit's `stub` piece, because the piece before `stub-additions` takes a title of at most 24 characters and needs a code. The design says so.
6. WHEN `tearCut` is true, THE SYSTEM SHALL make each Tear_Line a `cut` Part of style `tear`, or `partial` where Requirement 6.7 says so. WHEN `tearCut` is false, THE SYSTEM SHALL make each Tear_Line one `textLine` of the characters `-` and a space, as wide as the paper's columns, and SHALL put no `cut` Part in the Paper.
7. THE SYSTEM SHALL give the same words on the paper in both cases. The reading text of the `todos` Section, with spaces and line breaks removed and ASCII letters in lower case, SHALL be the same for a Big_Stub and a Fallback_Stub of the same to-dos.
8. THE SYSTEM SHALL pass the whole Paper through the kit's `expand` and `layout` with no error in both cases, at every paper width.
9. THE SYSTEM SHALL say in the Stage_Record which of the two cases was built (Requirement 25.2).

### Requirement 8: The story stub and its QR code

**User Story:** As a reader, I want a stub that sends me to the Story dispenser, so that I can print a story of my own.

#### Acceptance Criteria

1. THE SYSTEM SHALL print the story stub with the kit's `stub` piece: `title` "Another story?", `code` "Story dispenser", and `note` "Scan or visit the site". The Section SHALL be `storyStub`.
2. WHEN the site address is set, THE SYSTEM SHALL put a `qrCode` Part under the stub whose `data` is the site address and the Story dispenser's base path, such as `https://example.github.io/tickertape/stories/`. The address SHALL come from `siteAddress()` and `appBase("stories")` of `@tickertape/deploy`, joined without a doubled `/`.
3. WHEN the site address is not set, THE SYSTEM SHALL print no QR code, and no empty space where it would be. The stub stays.
4. THE SYSTEM SHALL keep the quiet zone of the QR code that the kit's `qrCode` Part keeps, and SHALL add no code of its own.
5. THE SYSTEM SHALL keep the `storyStub` Section whatever the length budget says.

### Requirement 9: The note

**User Story:** As Tony, I want one note for the day on the paper, so that I can leave myself a line.

#### Acceptance Criteria

1. THE SYSTEM SHALL let the visitor type one note of up to 300 characters, and SHALL save it under `paper.note`.
2. THE SYSTEM SHALL print the note as plain text in the `note` Section, under a section bar named "Note", and not on a stub.
3. WHEN the note is empty after the spaces at both ends are removed, THE SYSTEM SHALL leave the Section out and say so in the Fits_Panel.
4. THE SYSTEM SHALL print the note whole. The layout wraps it, and the budget never removes it.

### Requirement 10: Weather

**User Story:** As a reader, I want today's weather for my place on the paper, with credit to where it came from, so that I can dress for the day.

#### Acceptance Criteria

1. THE SYSTEM SHALL fetch the weather from `https://api.open-meteo.com/v1/forecast` with the query `latitude`, `longitude`, `daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max`, `timezone` set to the Place's time zone, and `start_date` and `end_date` both set to today's `DateKey`. It SHALL send no key and no header that needs a preflight request.
2. THE SYSTEM SHALL provide `weatherUrl(place, date)` and `parseWeather(json, date)` in `apps/brief/src/receipt/weather.ts`. `parseWeather` SHALL return `{ ok: true, day }` only WHEN `daily.time[0]` equals `date` and every value is a number of the right kind, and SHALL return `{ ok: false }` for any other input. It SHALL NOT throw.
3. THE SYSTEM SHALL turn the weather code into words from a fixed table of the WMO codes that Open-Meteo gives, and SHALL say `Conditions not available` for a code that is not in the table.
4. THE SYSTEM SHALL print under a section bar named `Weather in <Place name>`: the words for the code, the highest and lowest temperature in whole degrees Celsius, the chance of rain as a percentage, and the strongest wind in kilometres an hour. The text SHALL say these are a forecast.
5. THE SYSTEM SHALL print one credit line under the weather: `Weather data by Open-Meteo.com, CC BY 4.0.`
6. THE SYSTEM SHALL record in `NOTICE` that Open-Meteo data is under CC BY 4.0 and free for non-commercial use, and SHALL record that the app is non-commercial.
7. THE SYSTEM SHALL fetch the weather WHEN the visitor presses Print, once when the page opens so that the first paper on the screen is whole, and once WHEN the Place changes so that the preview shows the new place's weather (design, Decision 4). THE SYSTEM SHALL NOT fetch it on any other event.
8. THE SYSTEM SHALL give up on a fetch after 8 seconds and treat that as no network.
9. THE SYSTEM SHALL keep the weather Section whatever the length budget says.

### Requirement 11: Last good data, its age, and never inventing

**User Story:** As a reader who is offline, I want the paper to use the last weather and news it had and say how old they are, or leave them out, so that I am never told something false.

#### Acceptance Criteria

1. THE SYSTEM SHALL save each good weather answer under `paper.weather` and each good news answer under `paper.news`, with the time it was fetched as a number of milliseconds and the date, and for weather the Place's id, lat and lon.
2. WHEN a fetch fails, times out or gives data that `parseWeather` or `parseNews` refuses, THE SYSTEM SHALL use the Last_Good_Data for the same date, and for weather the same place, and SHALL print its age in one line, such as `Weather as it was 3 h 10 min ago.`
3. THE SYSTEM SHALL use Last_Good_Data only WHEN its `DateKey` equals today's and, for weather, its place equals the Place's. Otherwise THE SYSTEM SHALL leave that part out and say in the Fits_Panel, in words, that there is no data for today.
4. THE SYSTEM SHALL print no age line for data fetched at this press of Print.
5. THE SYSTEM SHALL NEVER print a weather value, a headline or an "On this day" line that did not come from a good answer for today. It SHALL NOT use a sample, a default or a guess.
6. THE SYSTEM SHALL write an age as whole minutes under 1 hour, then hours and minutes, and SHALL never write a negative age. WHEN the saved time is after the current time, THE SYSTEM SHALL treat the data as not usable.
7. WHEN the saved data is missing, is not valid JSON or fails the parser, THE SYSTEM SHALL treat it as missing. It SHALL NOT throw and SHALL NOT show it.
8. THE SYSTEM SHALL work with no network at all: the date, place, sun, sudoku, story, stub, note and to-dos SHALL print whatever the Fetcher does.

### Requirement 12: News

**User Story:** As a reader, I want the top three headlines and one "On this day" line, cut short and credited, so that I know what is going on.

#### Acceptance Criteria

1. BEFORE the news code is written, THE SYSTEM SHALL record a check in `docs/research/morning-paper-feeds.md`: the date and time of the check, the request, the status, the `access-control-allow-origin` header, whether a key was needed, and the licence of Wikipedia's text with its source. The record SHALL end in one line, `Verdict: usable` or `Verdict: not usable`, with the reason.
2. WHEN the verdict is `not usable`, THE SYSTEM SHALL build no news code. It SHALL leave the news and "On this day" Sections out, say so in the morning record, and SHALL NOT use another source without asking Tony.
3. THE SYSTEM SHALL fetch the news from `https://api.wikimedia.org/feed/v1/wikipedia/en/featured/<yyyy>/<mm>/<dd>` for today's `DateKey`, with no key and no header that needs a preflight request.
4. THE SYSTEM SHALL provide `newsUrl(date)`, `parseNews(json)`, `shortenHeadline(text, columns)` and `plainText(html)` in `apps/brief/src/receipt/news.ts`. `parseNews` SHALL return up to three headlines from `news[].story` and one line from `onthisday[]`, each as plain text, or `{ ok: false }` WHEN the answer has no usable headline. It SHALL NOT throw.
5. THE SYSTEM SHALL turn each headline's HTML into plain text: tags removed, the common entities (`&amp;`, `&lt;`, `&gt;`, `&quot;`, `&#39;`, `&nbsp;` and numeric entities) decoded, and spaces collapsed.
6. THE SYSTEM SHALL cut each headline to two lines of the paper's columns at a word boundary, and end a cut headline with `…`, so that a headline of any length takes at most two lines. A headline that fits SHALL be printed whole.
7. THE SYSTEM SHALL print the headlines under a section bar named `The news`, and the "On this day" line, with its year, in its own Section `onThisDay`.
8. THE SYSTEM SHALL print one credit line under the headlines: `News from Wikipedia, CC BY-SA 4.0. Headlines are shortened.` A headline that was not cut SHALL still carry the line.
9. THE SYSTEM SHALL record in `NOTICE` that Wikipedia's text is under CC BY-SA 4.0.
10. THE SYSTEM SHALL fetch the news at the times Requirement 10.7 gives, with the same timeout and the same Last_Good_Data rules.
11. THE SYSTEM SHALL keep the `news` Section whatever the length budget says, and SHALL let the budget remove `onThisDay` first.

### Requirement 13: The sudoku

**User Story:** As a reader, I want a fresh sudoku every day that I can write in, with yesterday's answer small at the bottom, so that I can check myself.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide `puzzleFor(date)` in `apps/brief/src/receipt/sudoku.ts`. It SHALL return the same Sudoku_Puzzle for the same date, made from a seed worked out from `dayNumber(date)` and a seeded random generator, and SHALL NOT use `Math.random` or the clock.
2. THE SYSTEM SHALL make a puzzle with exactly one solution. `puzzleFor` SHALL prove it by `countSolutions(givens, 2)` equal to 1 before it returns, and the tests SHALL prove it again for every date from 2026-01-01 to 2027-12-31.
3. THE SYSTEM SHALL make the `solution` a complete valid grid: each row, column and 3 by 3 box holds the digits 1 to 9 once. Each given SHALL equal the solution in its square.
4. THE SYSTEM SHALL leave from 32 to 40 givens.
5. THE SYSTEM SHALL draw the grid as a Sudoku_Picture in `apps/brief/src/receipt/sudoku-image.ts`, black on white with no grey, by `drawSudoku(puzzle, contentWidth)`. Its size in dots SHALL be chosen so that the picture's width is at most the content width, and no image resampling is needed.
6. THE SYSTEM SHALL make each square 48 dots (6 mm) where the content width has room for the grid, and the largest whole number of dots that fits where it has not. On 58 mm paper (384 dots) a square SHALL be at least 40 dots (5 mm), so that a pen fits.
7. THE SYSTEM SHALL draw thin lines between squares and thick lines between 3 by 3 boxes, and the givens in digits that fit inside their square with a margin. The digits SHALL come from a table of dot patterns in `apps/brief/src/receipt/digits.ts`. The kit's fonts are not used.
8. THE SYSTEM SHALL turn the picture into a PNG with the kit's `pngDriver`, set it as the base64 `image` of an `image` Part centred on the paper, with `fill` false and no `widthMm`, so that the kit draws it at its own width. The kit classes a picture with only two tones as `lineart`.
9. THE SYSTEM SHALL print yesterday's solution small under the sudoku: `puzzleFor(addDays(date, -1)).solution` drawn by `drawSolution(solution, contentWidth)` with squares of 18 dots and digits at scale 2, under the words `Yesterday's answer`. The picture SHALL be no wider than half the content width.
10. THE SYSTEM SHALL name the Section `sudoku`, print it under a section bar named `Sudoku`, and give it one variant that leaves out yesterday's answer, so that the length budget shortens it before it removes it.

### Requirement 14: The story

**User Story:** As a reader, I want a one-minute story on the paper, a different one each day, never cut short, so that I have something to read with my tea.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide `pickStory(date, stories, { ghostOnly })` in `apps/brief/src/receipt/story.ts`. It SHALL take only the stories whose `shelf` is 1 (up to 250 words), and WHEN `ghostOnly` is true only those whose `ghost` is true.
2. THE SYSTEM SHALL sort those stories by `id` and choose the one at `dayNumber(date)` modulo their count. It SHALL return the same story for the same date and the same list, and `null` for an empty list.
3. THE SYSTEM SHALL load the stories in `apps/brief/src/stories.ts` through `loadStories` of `@tickertape/story-library`, filtered by `selectStories` from `apps/brief/src/site.ts` (which calls `storiesForBuild` of `@tickertape/deploy`), so that the release build leaves out every story that is not reviewed.
4. THE SYSTEM SHALL print the title, then `by` and the author (and `translated by` and the translator when there is one), then the text, as one `textLine` for each paragraph with a `blankLine` between paragraphs, under a section bar named `A minute's reading`. It SHALL print the story's text whole and never trimmed, edited or reflowed except by the layout's wrapping.
5. THE SYSTEM SHALL print a credit line with the edition year and the words `Public domain`.
6. THE SYSTEM SHALL give the Section `story` the priority that puts it third in the Cut_Order. WHEN the length budget removes it, the whole story SHALL go and no part of it SHALL print.
7. WHEN no story qualifies, THE SYSTEM SHALL leave the Section out and say why in the Fits_Panel.

### Requirement 15: The length budget and the cut order

**User Story:** As Tony, I want the paper kept to a length I choose, cut in an order I know, so that the parts that matter always print.

#### Acceptance Criteria

1. THE SYSTEM SHALL hold a paper length in centimetres, chosen from 30, 45, 60 and 90, with a default of 60, saved under `paper.budget`. The numbers are estimates chosen before the first real print, and the screen SHALL say so.
2. THE SYSTEM SHALL give the Sections these priorities: `onThisDay` 10, `moon` 20, `story` 30, `sudoku` 40, and 100 for every Protected_Section, so that the kit's `layout` with `lengthBudgetMm` removes them in the Cut_Order and the masthead, date, weather, headlines, to-dos and stub always stay.
3. THE SYSTEM SHALL find the budget's Decisions by calling the kit's `layout` with `lengthBudgetMm` set to ten times the centimetres, and reading `layoutReport` for the notes of kind `part-removed` and `variant-used`.
4. THE SYSTEM SHALL make the document it prints by applying only the Decisions that touch a Section of the Cut_Order, in the order the kit made them, and SHALL stop at the first Decision that touches anything else. It SHALL NOT remove a Protected_Section or a part inside one.
5. WHEN the paper is still over the budget after those Decisions, THE SYSTEM SHALL print it whole, set `overBudget` to the number of centimetres over (`lengthCm - budgetCm`, to one decimal place, always above 0), and say it in the Fits_Panel. WHEN the paper is within the budget, `overBudget` SHALL be `null`.
6. THE SYSTEM SHALL lay out the document it prints once more, with no budget, to give `page` and `lengthCm` (the page's `totalLengthMm` divided by 10, to one decimal place).
7. THE SYSTEM SHALL remove nothing WHEN the paper is within the budget.
8. THE SYSTEM SHALL give the same Decisions for the same input.

### Requirement 16: The Fits panel

**User Story:** As Tony, I want to see which parts fit in full, which were shortened and which were left out, and why, so that nothing disappears without a word.

#### Acceptance Criteria

1. THE SYSTEM SHALL show one Fit for every Section that the app can make, in paper order, and the paper length in centimetres against the budget.
2. THE SYSTEM SHALL set `state` to `left-out` for a Section that was not built (no data, no story, no note, no to-dos, the Daily Haunt off) or that the budget removed, `shortened` for a Section whose variant the budget used, and `full` for every other Section.
3. THE SYSTEM SHALL give each `left-out` or `shortened` Fit a reason in plain words: `Over the length budget`, `No data for today`, `Nothing typed`, `No one-minute ghost story`, `Only in the Daily Haunt` and so on. A Fit with `full` SHALL carry no reason, except an age line for old data.
4. THE SYSTEM SHALL make the Fits agree with the paper: a Section is `full` or `shortened` if and only if its text is in the page's reading text, and `left-out` if and only if it is not.
5. THE SYSTEM SHALL show the states as words, not only as colour, and SHALL keep the panel readable by a screen reader.
6. THE SYSTEM SHALL update the panel whenever the paper changes.

### Requirement 17: The Daily Haunt

**User Story:** As Tony, I want a Halloween edition of the same paper behind a switch, so that the judge build is festive and the everyday paper is still a paper I would print.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide a switch named "Daily Haunt", saved under `paper.haunt`. WHEN nothing is saved, it SHALL be on in the release build (`__TICKERTAPE_RELEASE__` true) and off in any other build.
2. WHEN the switch is on, THE SYSTEM SHALL build every kit piece with `halloweenSkin` and the page SHALL take the Halloween look. WHEN it is off, THE SYSTEM SHALL use `everydaySkin`. The builder SHALL choose a skin only by passing it to `componentParts`, and SHALL NOT test a skin's id.
3. WHEN the switch is on, THE SYSTEM SHALL name the masthead `The Daily Haunt` (Requirement 4.4), and SHALL name the sky Section `The Dark Hours`. It SHALL still print sunrise, sunset and the hours of daylight (Requirement 5), and add the full dark and the moon.
4. THE SYSTEM SHALL work out the full dark with `darkHours(date, lat, lon)`, from the moments the sun is 18 degrees below the horizon. It SHALL return `{ kind: "night", fromMs, untilMs }`, with `fromMs` the evening of the date and `untilMs` the next morning, or `{ kind: "none" }` WHEN there is no such night. It SHALL print the two times in the Place's time zone, or say in words that it does not get fully dark.
5. THE SYSTEM SHALL work out the moon with `moonPhase(date)`: the age in days, the lit fraction as a whole percentage, and one of eight phase names. It SHALL print the phase and the percentage in the `moon` Section, and SHALL agree with published phase dates to within one day.
6. WHEN the switch is on, THE SYSTEM SHALL choose the story from the ghost stories only (`ghostOnly` true). WHEN there is no one-minute ghost story, THE SYSTEM SHALL leave the story out, and the Fits_Panel SHALL say `No one-minute ghost story`.
7. WHEN the switch is on, THE SYSTEM SHALL print a countdown line: the number of nights until Halloween (31 October) or Christmas Eve (24 December), whichever comes next, from `countdown(date)`. On the day itself it SHALL say that it is tonight. After 24 December it counts to the next 31 October.
8. WHEN the switch is off, THE SYSTEM SHALL print no moon, no countdown, no Dark Hours and no ghost-only story rule. The paper is the everyday paper.
9. THE SYSTEM SHALL change only these things when the switch moves: the skin, the masthead title, the sky heading and its extra lines, the moon, the countdown, the story rule and the page look. The to-dos, the stub, the note, the weather, the news and the sudoku SHALL be the same words.
10. THE SYSTEM SHALL NOT claim the Halloween look is the paper's main use. The page SHALL say what the paper is in one sentence (Requirement 18.6).

### Requirement 18: The desk

**User Story:** As a first-time visitor, I want to see a finished paper and a Print button the moment the page opens, on a laptop or a phone, so that I understand it in a second.

#### Acceptance Criteria

1. THE SYSTEM SHALL lay the page out as the Desk: the form on the left and the Machine on the right on a wide screen, and the Machine below the form on a phone.
2. THE SYSTEM SHALL use the same Machine as the Story dispenser: the same slot, the same paper, the same look. The paper SHALL come out of the slot, and the screen printer SHALL be the kit's `ScreenPrinter` Control.
3. THE SYSTEM SHALL show the live paper in the Machine as a preview made from the same `buildPaper` call, the same layout and the same `render` as a print. WHEN the form changes, THE SYSTEM SHALL draw the new paper within one second of the last change, with no feed.
4. THE SYSTEM SHALL show, from the first moment of a first visit, a finished paper for London and today with the two example to-dos of Requirement 18.5 and the one sentence of Requirement 18.6.
5. THE SYSTEM SHALL use these two example to-dos on a first visit, before any list has been saved: `Phone the dentist` and `Buy milk`. They SHALL be the first two rows of the form and SHALL be saved only when the visitor changes the list.
6. THE SYSTEM SHALL show one sentence at the top of the page that says what this is: `A small paper for your day, with the weather, the news, the sun, a sudoku, a story and your to-dos, printed on a receipt printer or on this screen.`
7. THE SYSTEM SHALL keep the Print button, named "Print paper", visible without scrolling on a laptop (1280 by 800) and on a phone (390 by 844) at load.
8. WHEN the screen is a phone, THE SYSTEM SHALL keep the Print button fixed at the bottom of the screen while the visitor scrolls the form and the paper, and SHALL keep the form and the paper from being hidden behind it.
9. THE SYSTEM SHALL name the place in the page's heading area (Requirement 3.8) and SHALL show the build version (Requirement 23.4).
10. THE SYSTEM SHALL work with the keyboard, and SHALL label every control. The kit's hidden text copy of the paper for screen readers SHALL stay.
11. THE SYSTEM SHALL show the Fits_Panel (Requirement 16) and the length setting in the form, below the to-dos and the note.

### Requirement 19: Printing and tearing off

**User Story:** As a visitor, I want one press to feed the paper out of the slot, and to tear a stub off, on the screen or on a real printer, so that it feels like a machine.

#### Acceptance Criteria

1. WHEN the visitor presses "Print paper", THE SYSTEM SHALL fetch the data (Requirement 10.7), build the Paper once, and print that same document with `usePrinting` of `@tickertape/web/vue`, on the screen printer or, WHEN a printer is connected, on it.
2. THE SYSTEM SHALL pass `reducedMotion: browserReducedMotion` from `@tickertape/web/dom` to the printing code, so that a device that asks for reduced motion gets the paper with no feed.
3. THE SYSTEM SHALL call the kit's `finishFeed` when the visitor taps the paper, as the Story dispenser does. The preview SHALL NOT print on a connected printer, and SHALL NOT feed.
4. WHERE the kit has the `tearCut` capability and the screen printer has `tearOffAt`, THE SYSTEM SHALL let the visitor tap a stub on the screen printer to tear it off, and SHALL show the Tear_Lines. WHERE the screen printer has only `tearOff`, THE SYSTEM SHALL tear the whole slip and SHALL show the dashed lines of characters.
5. THE SYSTEM SHALL NOT show a Print button that does nothing. WHEN the print fails, THE SYSTEM SHALL show the kit's `ErrorNotice` with its numbered steps, and the paper's data and settings SHALL be unchanged.
6. THE SYSTEM SHALL print to the real printer with the profile `munbyn-itpp047` and the saved print width, and SHALL leave the choice of paper width to the kit's `PaperPicker`.

### Requirement 20: Screen text

**User Story:** As a visitor, I want every word on the page to be plain, kind and correct, so that I never read an error that sounds like code.

#### Acceptance Criteria

1. THE SYSTEM SHALL hold every string the page shows, and every fixed string on the paper, as data in `apps/brief/src/ui/text.ts` and `apps/brief/src/receipt/words.ts`.
2. THE SYSTEM SHALL follow `.kiro/steering/writing-style.md` in every string: no em dash, no exclamation mark, British English, buttons named for what they do, and errors as a sentence of what happened and numbered steps for what to do next.
3. THE SYSTEM SHALL show no `null`, `undefined`, `NaN` or empty button in any state, and SHALL show no raw error text.
4. THE SYSTEM SHALL label every number that is not a measurement: the weather as a forecast, the sun times as worked out on the device, the budget lengths as estimates.
5. THE SYSTEM SHALL write all strings so that every character is in `bodyFont.characters`, and a test SHALL check every fixed string on the paper.

### Requirement 21: The browser test

**User Story:** As Tony, I want a test that really opens the built page in a browser, presses Print once and finds a receipt on the screen printer, so that a green `pnpm test` means the page works.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide `apps/brief/test/e2e/print.e2e.test.ts`, run by the root `pnpm test`. It SHALL build the app with Vite into a temporary folder, serve it with `vite preview` on `127.0.0.1` and a free port, and open it in headless Chromium with `playwright`.
2. THE SYSTEM SHALL name `playwright` as a development dependency of `apps/brief` and SHALL use `chromium.launch({ headless: true })`.
3. WHEN the browser is not installed, THE SYSTEM SHALL fail the test with this message and no other: `Chromium for Playwright is not installed. Run: pnpm exec playwright install chromium, then run pnpm test again.` THE SYSTEM SHALL NOT skip the test.
4. THE SYSTEM SHALL click "Print paper" once, wait for the printer's job to be done, and find a receipt on the screen printer: at least one `canvas` inside `[data-testid="screen-paper"]` with at least one black dot, and the masthead title in the paper's text copy.
5. THE SYSTEM SHALL run the test at a laptop viewport (1280 by 800) and a phone viewport (390 by 844). At both, the Print button SHALL be inside the viewport at load, and on the phone it SHALL still be inside the viewport after the page is scrolled to its end.
6. THE SYSTEM SHALL block every request to a host other than `127.0.0.1` in the browser, and WHERE a slice's test needs weather or news, SHALL answer the two feed addresses with a fixed fake answer through `route.fulfill`. The test SHALL NOT reach the network.
7. THE SYSTEM SHALL emulate reduced motion in the test, so that the feed does not slow it, and SHALL create each browser context with `serviceWorkers: "block"`, so that a service worker cannot answer a request that `route` should see.
8. THE SYSTEM SHALL close the browser and the preview server whatever happens, and SHALL finish in under 60 seconds.
9. THE SYSTEM SHALL extend this test in each slice (Requirement 24) so that it checks the slice's part is on the paper.
10. THE SYSTEM SHALL check in the Browser_Test that `data-slip` is not `done` before the click. WHEN a slice fetches a feed, THE SYSTEM SHALL count that feed's requests and require exactly one more after the click than before it. THE SYSTEM SHALL check that every `localStorage` key and every cache name after Print starts with `paper`.

### Requirement 22: Tests with fakes, and licences

**User Story:** As a developer, I want every test to run with no network and every data source to be credited, so that the tests are fast and the licences are honoured.

#### Acceptance Criteria

1. THE SYSTEM SHALL test weather and news with a fake Fetcher that returns fixed answers, and SHALL NOT call a real network from any test. A test SHALL scan `apps/brief/test/` and `apps/brief/src/receipt/` and fail on `fetch(` outside `apps/brief/src/ui/usePaper.ts`, `XMLHttpRequest` or `WebSocket`.
2. THE SYSTEM SHALL test the answers `parseWeather` and `parseNews` refuse: wrong date, missing fields, wrong kinds, an empty list, text that is not JSON, and `null`.
3. THE SYSTEM SHALL keep sample feed answers in `apps/brief/test/fixtures/`, copied from a real answer of 1 December 2026 with the page links removed, and SHALL label them as samples.
4. THE SYSTEM SHALL use vitest and fast-check, with at least 100 runs per property and a tag `// Feature: morning-paper, Property N: ...` on each property test.
5. THE SYSTEM SHALL list in `NOTICE`: Open-Meteo (CC BY 4.0), Wikipedia (CC BY-SA 4.0), and `playwright` (Apache 2.0).

### Requirement 23: Offline, install and the build version

**User Story:** As a visitor, I want the paper to open with no network, to install like an app, and to say which build it is, so that I can trust what is live.

#### Acceptance Criteria

1. THE SYSTEM SHALL read its base path, its build version and its release flag from `viteSettings("paper", version)` of `@tickertape/deploy` in `apps/brief/vite.config.ts`, and SHALL write the path `/tickertape/paper/` nowhere else in the app.
2. THE SYSTEM SHALL register a service worker scoped to `/tickertape/paper/` with `registerWorker("paper", navigator)`, and SHALL write the worker and a `manifest.webmanifest` at build with `emitWorker` and `manifestFor("paper", ...)`.
3. THE SYSTEM SHALL save every setting and every cache under a name that starts with `paper.` or `paper-`, through `settingsKey("paper", name)` and `cacheName`, and SHALL clear only its own with `clearOwnData`. The kit saves the printer choice under `<appName>:device`, so `paper:device`, which starts with `paper`.
4. THE SYSTEM SHALL show the build version on the page in an element `<p class="build-version" data-build-version>` that holds `%BUILD_VERSION%` in the source, and SHALL link back to the site with `siteLink()`.
5. WHEN `@tickertape/deploy` is not on the branch, THE SYSTEM SHALL use a local `apps/brief/src/site.ts` that gives the same names with the base `/tickertape/paper/`, an empty site address and the version `Build local`, and SHALL say so in the Stage_Record. Only `site.ts` and `vite.config.ts` differ. The stand-in `storiesForBuild(env, load)` returns `[]` in a release build, because the stand-in cannot tell which stories are reviewed and so returns no unreviewed story, and `load()` in any other build. The stand-in `vite.config.ts` defines `__TICKERTAPE_RELEASE__` from `TICKERTAPE_RELEASE=1`. Fake stories for the Browser_Test enter only through a harness alias under `apps/brief/test/`, never through `src/`. Without `@tickertape/deploy` there is no service worker, so Requirements 23.2 and 23.6 are unmet, and the Stage_Record says so. The real packages are preferred: `kit/deploy` and the story library should be merged before this app is built.
6. THE SYSTEM SHALL open and print with no network once the page has loaded once, and SHALL leave weather and news out or use Last_Good_Data (Requirement 11).

### Requirement 24: The six slices and their checkpoints

**User Story:** As Tony, I want a working app after each slice, so that whatever is finished by Thursday night still works.

#### Acceptance Criteria

1. THE SYSTEM SHALL build in this order, each slice ending in a checkpoint task that runs `pnpm test` and `pnpm --filter @tickertape/app-brief build`, and in which the Browser_Test passes:
   1. Masthead, date, place, sun times, to-dos, the story stub and the note, with Print working and the Fits_Panel.
   2. Weather, with Last_Good_Data.
   3. News and "On this day".
   4. The sudoku and yesterday's answer.
   5. The story.
   6. The Daily Haunt switch.
2. THE SYSTEM SHALL leave every earlier slice's tests passing after each slice, and the app SHALL open, preview and print with whatever slices are built.
3. THE SYSTEM SHALL tick a task only WHEN `pnpm test` passes. IF a slice cannot be finished, THE SYSTEM SHALL stop and say why, and the earlier slices SHALL still work.
4. THE SYSTEM SHALL keep the Sections of slices not yet built out of the document, and out of the Fits_Panel.

### Requirement 25: The stage record

**User Story:** As Tony, I want a short record that says what was built, what was cut and what to check, so that the write-up is honest.

#### Acceptance Criteria

1. THE SYSTEM SHALL write `records/<date>-morning-paper.md`, in the shape of `records/2026-12-01-receipt-layout.md`: result, test counts before and after, what was built, the task and commit table, what each property test caught, what surprised us, anything cut and why.
2. THE SYSTEM SHALL say in it which stub case was built (Big_Stub or Fallback_Stub), whether `@tickertape/deploy` and `@tickertape/story-library` were on the branch, and whether the news check passed.
3. THE SYSTEM SHALL say in it that the Browser_Test needs `pnpm exec playwright install chromium`, and that the publish workflow and the CI workflow need the same step before `pnpm test`. The orchestrator adds the step to the publish workflow, and the record says so.
4. THE SYSTEM SHALL state only what was measured, and label the rest as estimates, including the real lengths of a full paper at 58 mm and 80 mm.

## Roadmap answers and the requirements that cover them

| Roadmap answer (Stage 8, 3b and stage notes) | Requirement |
| --- | --- |
| A paper Tony would really print every day, not a Halloween novelty | 17.10, 18.6 |
| The nine parts, top to bottom | 2.2 |
| 1. Masthead, date and place | 4, 3.8 |
| 2. Weather from Open-Meteo, small credit line | 10 |
| 3. Three headlines from Wikipedia's feed, two lines each, credit line | 12.4 to 12.8 |
| 3. One "On this day" line | 12.4, 12.7 |
| 3. Check the feed first, licence too, say so in the record, never swap the source | 12.1, 12.2 |
| 4. Sun times on the device, in the city's own time, in words if nothing happens | 5 |
| 5. Sudoku by date, exactly one solution proved by tests | 13.1 to 13.4 |
| 5. Big squares on 58 mm, smaller grid there if needed | 13.5, 13.6 |
| 5. Drawn as a line-art picture, no new kit part | 13.5, 13.8, 2.5 |
| 5. Yesterday's solution small | 13.9 |
| 6. One-minute story by date, never trimmed, left out if it does not fit | 14 |
| 7. Stub with a QR code, only once the site address is set | 8 |
| 8. Tony's note, plain text, not on a stub | 9 |
| 9. To-dos, one tear-off stub each, at the foot, first to-do at the bottom | 6.3, 6.5 |
| To-dos: no tick boxes, up to eight, saved, remove the done ones | 6.1, 6.2 |
| To-dos: text big enough for a fridge door | 6.4, 7.3 |
| Dashed tear line by default, partial cut as a setting only where the profile can | 6.6 to 6.8 |
| A full cut is never used between stubs | 6.9 |
| Screen printer shows tear lines, tap a stub to tear it off | 6.10, 19.4 |
| Build with the kit's stub and `cut` part, no new part | 7.3, 7.6, 1.6, 2.5 |
| Desk layout: form left, same screen printer right, preview from the same render | 18.1 to 18.3 |
| Print feeds paper out of the slot, tearing off works there | 19 |
| On a phone the paper sits below the form | 18.1 |
| First visit: London, today, two example to-dos, one sentence | 18.4 to 18.6, 3.2 |
| Print visible without scrolling, fixed at the bottom on a phone | 18.7, 18.8 |
| The place is always named, with "Use my location" | 3.5 to 3.8 |
| "Fits" shows full, shortened or left out | 16 |
| Build slices 1 to 6, a working app after each | 24 |
| Stage 3b: the paper must not depend on `stub-additions` | 7.1, 7.2 |
| Fallback: one stub each, normal bold text, dashed line of characters, no cuts | 7.4, 7.6 |
| The app picks the big stubs when they exist | 7.2, 7.3 |
| Weather and news fetched when Tony presses print | 10.7, 12.10 |
| No network: last good data with its age, or the part left out, never invented | 11 |
| Tests use fakes, never the network | 22.1, 22.2, 21.6 |
| Everything else works offline | 11.8, 23.6 |
| Daily Haunt: Halloween look, the Dark Hours, full dark and moon, ghost story, countdown | 17.2 to 17.8 |
| The Daily Haunt switch is on in the judge build | 17.1 |
| No one-minute ghost story: the story is left out and Fits says so | 17.6, 16.3 |
| Budget in centimetres, cut order: On this day, moon, story, sudoku | 15 |
| Masthead, date, weather, headlines, to-dos and stub always stay | 15.2, 4.5 |
| Screen shows each part as full, shortened or left out | 16 |
| The same date, place, settings and data always give the same paper | 2.6, 15.8 |
| About 100 cities, London first, each with a time zone, and "Use my location" | 3.1 to 3.6 |
| Credit: CC BY-SA 4.0 with "headlines are shortened"; Open-Meteo CC BY 4.0, non-commercial | 10.5, 10.6, 12.8, 12.9, 22.5 |
| Feeds answer with `access-control-allow-origin: *` and no key | 10.1, 12.3 |
| Browser test: click Print once, find a receipt on the screen printer, `playwright`, Chromium, `vite preview` on 127.0.0.1 | 21 |
| Receipt code in `apps/brief/src/receipt/` | 1.1 |
| Both apps installable, offline, own names, build version, link to the site (stage 5 and 6 notes) | 23 |
| Stage record in `records/` | 25 |

## Amendment: the Daily Haunt does not choose the story (night 2, fix 2)

Tony's decision: the Daily Haunt changes how the paper looks and nothing else. Requirements 17.6 and 16.3 (the ghost-only story rule and the reason `No one-minute ghost story`) no longer apply. `pickStory(date, stories)` takes no option and the story is the same with the switch on or off. See `.kiro/specs/fix-haunt-same-story/`.
