# Tickertape

![Tickertape: a story printed on a receipt printer from a web page](docs/images/tickertape-readme-hero-1600x800.png)

Tickertape is a kit that prints from a web page to thermal receipt printers. A page describes a receipt as a document. The kit lays it out for the paper, draws it in dots, and sends the dots to the printer over USB.

You do not need a printer to try it. Everything below runs on a screen printer, a paper strip drawn in the page.

This is an entry in the Skeleton Crew category of the Kiroween hackathon. The repository holds the kit and two apps in separate folders, `apps/stories` and `apps/brief`.

## For judges

The on-screen preview works with no printer: a receipt feeds out of a paper strip drawn in the page. Every address below is under the site's own path, `/tickertape/`.

- [The site](https://tonybatty.github.io/tickertape/) prints a hello receipt and links to both apps.
- [The Morning Paper](https://tonybatty.github.io/tickertape/paper/) prints a small paper for your day.
- [The Story dispenser](https://tonybatty.github.io/tickertape/stories/) prints a short story.
- [The playground](https://tonybatty.github.io/tickertape/playground/) lets you edit a receipt document and watch it print. Its page is [`site/playground/index.html`](site/playground/index.html).
- [The gallery](https://tonybatty.github.io/tickertape/gallery/) shows every piece of the kit. Its page is [`site/gallery/index.html`](site/gallery/index.html).

Kiro Crew runs a schedule that opens `paper/?print=now` every morning and `stories/?print=now&shelf=5` at bedtime, so the morning paper and a bedtime story print by themselves on a printer the browser already allows, or on the screen when there is none. The address is cleaned after the print, so a reload does not print again.

The screen printer is drawn as a desktop thermal printer. The paper comes down out of the slot and the printer stays where it is. The look has a light and a dark variant. In the apps, Connect a printer only connects. The keys choose a length, and Print story or Print paper prints. A printer the kit knows is recognised when it connects. For any other printer, the page asks which paper it holds. On real paper, each receipt starts with a 5 mm head and ends with a 20 mm tail before the cut.

The Story dispenser and the Daily Haunt printed on a real MUNBYN 80 mm printer from Chrome on macOS on 3 December. That is Tony's report. There is no record file that proves it, and [the record of that round](records/2026-12-03-round-7b.md) is where it is written down. The MUNBYN USB IDs are still a TODO in `kit/web/src/known-printers.ts`, so the page recognises that printer by the name it reports.

To see the Morning Paper print:

- Open the Morning Paper.
- Press Print paper.
- Watch the paper feed out of the press, and tap it to finish the feed.

To see the Story dispenser print:

- Open the Story dispenser.
- Press a shelf button.
- Watch the story feed out as a receipt.

<!-- live-site-link:start -->
Live site: https://tonybatty.github.io/tickertape/
<!-- live-site-link:end -->

<!-- video-link:start -->
Video: https://youtu.be/-6_UsmNL_dw
<!-- video-link:end -->

These pictures are `1920 by 1080`, made by `site/scripts/readme-shots.ts` from the finished build.

![The site on first load, with the hello receipt coming down out of the printer](docs/images/site-first.png)

![The Story dispenser part way through a print, with the paper coming down out of the slot](docs/images/story-dispenser-story-out.png)

![The Morning Paper part way through a print, with the paper coming down out of the slot](docs/images/morning-paper-printing.png)

![The Daily Haunt part way through a print, in the dark look](docs/images/daily-haunt-printing.png)

## How Kiro built this

Tickertape is for people who own a thermal receipt printer and want a small daily paper and a story to print from it.

Kiro Crew ran the unattended night builds and the rounds of 3 December and 4 December. The run records, what surprised us and the bugs the property tests caught are in [the Kiro write-up](docs/kiro-writeup.md).

The work ran from 30 November to 4 December. At commit `b4eaeeb` the repository held 469 commits, 99 spec folders and 353 properties, and a full `pnpm test` passed 499 test files and 3517 tests. [The facts file](docs/write-up-facts.md) gives each count and its source.

- [The specs](.kiro/specs) set out the requirements, design and tasks before any code.
- [The steering files](.kiro/steering) hold the rules every builder read first.
- [The agent hooks](.kiro/hooks) run the tests and the review at set moments.
- [The reviewer agent](.kiro/agents/reviewer.md) checked each piece of work before it merged.
- [The MCP server](kit/mcp-server) lets Kiro check and preview a receipt.
- [The Power](kit/power) packs the same tools and skills for Kiro.
- [The night records](records) say what each run did and what it found.

**Where the news and weather come from.** The Morning Paper's news comes from Wikimedia's featured feed. Wikimedia is retiring that feed gradually between July 2026 and June 2027, as the [Wikifeeds API page](https://www.mediawiki.org/wiki/Wikifeeds_API) says of its start. The weather comes from Open-Meteo's free service, which is for non-commercial use. This is a personal, non-commercial entry. The paper still prints if either is missing. If a fetch fails, the paper uses the copy saved earlier the same day, and with no copy it leaves that part out. The default paper length is 45 cm.

## What is in it

**The kit** is in `kit/`. `kit/core` turns a receipt document into dots. It has ten pieces to build receipts from, such as a masthead, a tick list and a drop cap, and an everyday look and a Halloween look. `kit/web` prints from the browser and draws the screen printer. `kit/deploy` holds the pieces that publish the site. `kit/mcp-server` and `kit/power` give Kiro tools to check and preview a receipt. The kit is not published as a package. You use it from a copy of this repository.

**The Story dispenser** is in `apps/stories`. You press a button and a short story comes out as a receipt, sized to read in one minute, three minutes or five minutes. It has three shelves, each with its own length. The release build ships nine reviewed stories, three on each shelf. The local build holds 30 first-choice stories, and 44 stories are stored. Each is public domain text, kept whole. It starts with Dark tales on, so dark tales come first. Turn the switch off and any story can come out.

**The Morning Paper** is in `apps/brief`. It prints a small paper for your day: the weather, news chosen to be gentle, what happened on this day, the sun times and dark hours, a riddle with its answer upside down at the foot, a sudoku and your to-dos, and a QR code that opens the Story dispenser. A switch for each part lets you leave out what you do not want. Its Halloween edition is the Daily Haunt, which adds the moon and a card of the day and swaps the saying of the day for them. There is no story in the paper. The published paper starts with the Daily Haunt on (a local build starts with it off, and a saved choice wins). The Haunt changes the look and a few parts: with it on the paper has the moon and a card of the day, and with it off it has a saying of the day.

**The site** is in `site/`. It is a single page that prints a hello receipt and links to both apps.

## Receipts made by the kit

These pictures are the real output of the kit at 58 mm. Each is a committed picture, checked by a test against the code that makes it.

![The hello receipt: a masthead, one line, three ticks and an ornament](docs/images/hello-58mm.png)

*The hello receipt, made from the document in `docs/images/hello.json` with `pnpm receipt:preview`.*

![A real story receipt, The Dog and the Shadow by Aesop, set as a page of a literary supplement, with a drop cap and a stub](docs/images/story-58mm.png)

*A stored story, The Dog and the Shadow by Aesop, made from `docs/images/story.json` with `pnpm receipt:preview`. The document is built the way the Story dispenser builds it. The stub carries the dark-tale mark from Tony's review.*

<details>
<summary>All ten pieces</summary>

![The kit's ten pieces in the everyday look](docs/images/gallery-everyday-58mm.png)

*All ten pieces in the everyday look, from `pnpm gallery`.*

![The kit's ten pieces in the Halloween look](docs/images/gallery-halloween-58mm.png)

*The same pieces in the Halloween look.*

</details>

![Three to-do stubs, each between tear lines](docs/images/todo-58mm.png)

*To-do stubs from `pnpm gallery:todo`. Each stub tears off alone.*

## Try everything with no printer

You need Node 22 and [pnpm](https://pnpm.io).

```sh
git clone https://github.com/tonybatty/tickertape
cd tickertape
pnpm install --frozen-lockfile
```

Run the site and each app. Each command starts a local server on its own port, so the site and both apps can run together. A port that is taken stops the command with an error and never moves to another.

```sh
pnpm --filter @tickertape/site dev
pnpm --filter @tickertape/app-stories dev
pnpm --filter @tickertape/app-brief dev
```

Open the address that matches the app:

- Site: `http://127.0.0.1:5173/tickertape/`
- Story dispenser: `http://127.0.0.1:5174/tickertape/stories/`
- Morning Paper: `http://127.0.0.1:5175/tickertape/paper/`

The playground and the gallery are pages of the site, so they run on the site's port: `http://127.0.0.1:5173/tickertape/playground/` and `http://127.0.0.1:5173/tickertape/gallery/`. Links between the site and an app lead to the same port, so open each app at its own address.

The printer setting (paper size and print width) is shared by every page, but the browser keeps it per address, so the dev ports do not share it; the published site and the release preview serve every page from a single address, and there they do.

Press a shelf button in the Story dispenser, or Print paper in the Morning Paper, and a receipt feeds out on the screen. The Morning Paper reads the weather and news from the network.

To see the built pages as they would be published, build an app and preview it:

```sh
pnpm --filter @tickertape/app-stories build
pnpm --filter @tickertape/app-stories preview --host 127.0.0.1
```

The preview prints its address, which is `http://127.0.0.1:4174/tickertape/stories/` for this app. The Morning Paper is `@tickertape/app-brief` at `http://127.0.0.1:4175/tickertape/paper/`, and the site is `@tickertape/site` at `http://127.0.0.1:4173/tickertape/`. Both build and preview the same way.

Make a picture of your own receipt from a JSON document, with no browser:

```sh
pnpm receipt:preview docs/images/hello.json
```

It writes a picture for 58 mm paper and a picture for 80 mm paper to `kit/core/out/preview/`. The shelf and gallery commands are `pnpm stories:shelves` and `pnpm gallery`.

## Run the tests

The tests open the site and both apps in Playwright's Chromium, a browser with no window. Install it once, after `pnpm install`:

```sh
pnpm browsers
```

On Linux, run `pnpm browsers --with-deps` instead, to add the system libraries Chromium needs. This step downloads Chromium, so it needs the network once. The tests themselves need no network and no printer.

```sh
pnpm test
```

This command runs every test in the workspace. It passes in a full clone, in a clone of only the latest commit, and in a downloaded zip with no git history. The same command runs on every push. To drive the site and both apps in a headless browser, from first load to a printed receipt, online and offline, run:

```sh
pnpm prove
```

## Inspired by

Tickertape is inspired by BERG's Little Printer and by [Short Edition's story dispensers](https://www.short-edition.com/). It adds a few things of its own. It runs in a web page, with no cloud service and no hardware of its own. It is a kit that anyone can use to lay out their own receipts. It draws everything as dots, so the same document prints on a screen or on a thermal printer.

## Not built yet

- The station that would sit beside a printer and lay out receipts for every app is not built, and `kit/station` is empty.
- The Morning Paper keeps the last good weather only for the same date, so older data is not shown.
- Only a MUNBYN 80 mm printer in Chrome on macOS has printed from the apps, by Tony's report above, and other printers, other browsers and 58 mm paper are untried on real paper.
- The partial cut command is a guess until a real print, so the printer profile keeps it off.
- The three agent hooks in `.kiro/hooks` pass their tests but have not fired in a live Kiro session.
- The Power in `kit/power` has not been installed in a live Kiro session.
- The mcp-server is built and tested with a test client, but it is not yet registered in `.kiro/settings/mcp.json`.
- The live site address is set above, and it leads nowhere until the repository owner publishes the site.

## Licence

Released under the [MIT Licence](LICENSE). Third-party credits are in [NOTICE](NOTICE).
