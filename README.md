# Tickertape

Tickertape is a kit that prints from a web page to thermal receipt printers. A page describes a receipt as a document. The kit lays it out for the paper, draws it in dots, and sends the dots to the printer over USB.

You do not need a printer to try it. Everything below runs on a screen printer, a paper strip drawn in the page.

This is an entry in the Skeleton Crew category of the Kiroween hackathon. The repository holds the kit and two apps in two separate folders, `apps/stories` and `apps/brief`.

## What is in it

**The kit** is in `kit/`. `kit/core` turns a receipt document into dots. It has ten pieces to build receipts from, such as a masthead, a tick list and a drop cap, and two looks, everyday and Halloween. `kit/web` prints from the browser and draws the screen printer. `kit/deploy` holds the pieces that publish the site. `kit/mcp-server` and `kit/power` give Kiro tools to check and preview a receipt. The kit is not published as a package. You use it from a copy of this repository.

**The Story dispenser** is in `apps/stories`. You press a button and a short story comes out as a receipt, sized to read in one, three or five minutes. It has three shelves, one for each length. The local build holds 30 first-choice stories, and 44 stories are stored. Each is public domain text, kept whole.

**The Morning Paper** is in `apps/brief`. It prints a small paper for your day: the weather, the news, your to-dos, a sudoku and a short story. Its Halloween edition is the Daily Haunt.

**The site** is in `site/`. It is one page that prints a hello receipt and links to both apps.

## Receipts made by the kit

These pictures are the real output of the kit at 58 mm. Each is a committed picture, checked by a test against the code that makes it.

![The hello receipt: a masthead, one line, three ticks and an ornament](docs/images/hello-58mm.png)

*The hello receipt, made from the document in `docs/images/hello.json` with `pnpm receipt:preview`.*

![A story receipt from the Story dispenser, with a drop cap and a stub](docs/images/story-58mm.png)

*A story from the Story dispenser, the golden image its tests compare against.*

![The kit's ten pieces in the everyday look](docs/images/gallery-everyday-58mm.png)

*All ten pieces in the everyday look, from `pnpm gallery`.*

![The kit's ten pieces in the Halloween look](docs/images/gallery-halloween-58mm.png)

*The same pieces in the Halloween look.*

![Three to-do stubs, each between tear lines](docs/images/todo-58mm.png)

*To-do stubs from `pnpm gallery:todo`. Each one tears off alone.*

## Try everything with no printer

You need Node 22 and [pnpm](https://pnpm.io).

```sh
git clone https://github.com/tonybatty/tickertape
cd tickertape
pnpm install --frozen-lockfile
```

Run the site and each app. Each command starts a local server and prints its address. The first free port is used, usually the one shown here.

```sh
pnpm --filter @tickertape/site dev
pnpm --filter @tickertape/app-stories dev
pnpm --filter @tickertape/app-brief dev
```

Open the address that matches the app:

- Site: `http://127.0.0.1:5173/tickertape/`
- Story dispenser: `http://127.0.0.1:5173/tickertape/stories/`
- Morning Paper: `http://127.0.0.1:5173/tickertape/paper/`

Press a shelf button in the Story dispenser, or Print paper in the Morning Paper, and a receipt feeds out on the screen. The Morning Paper reads the weather and news from the network.

To see the built pages as they would be published, build one and preview it:

```sh
pnpm --filter @tickertape/app-stories build
pnpm --filter @tickertape/app-stories preview
```

Make a picture of your own receipt from a JSON document, with no browser:

```sh
pnpm receipt:preview docs/images/hello.json
```

It writes two pictures, for 58 mm and 80 mm paper, to `kit/core/out/preview/`. The shelf and gallery commands are `pnpm stories:shelves` and `pnpm gallery`.

## Run the tests

```sh
pnpm test
```

This one command runs every test in the workspace. The same command runs on every push. To drive the site and both apps in a headless browser, from first load to a printed receipt, online and offline, run:

```sh
pnpm prove
```

## Not built yet

- The station that would sit beside a printer and lay out receipts for every app is not built, and `kit/station` is empty.
- The Morning Paper keeps the last good weather only for the same date, so older data is not shown.
- No page has run on a real printer, and MUNBYN `ITPP047` over USB is untried.
- The partial cut command is a guess until a real print, so the printer profile keeps it off.
- The three agent hooks in `.kiro/hooks` pass their tests but have not fired in a live Kiro session.
- The Power in `kit/power` has not been installed in a live Kiro session.
- The mcp-server is built and tested with a test client, but it is not yet registered in `.kiro/settings/mcp.json`.
- No story has been reviewed yet, so a release build holds no story and says so, while the local build holds the first-choice stories.
- There is no live link yet, because the repository owner publishes the site later.

## Licence

Released under the [MIT Licence](LICENSE). Third-party credits are in [NOTICE](NOTICE).
