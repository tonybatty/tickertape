---
inclusion: always
---

# Roadmap

Agreed on 1 December 2026. Read this before planning or ordering work. If a stage changes, change this file in the same commit.

## Category

We enter the Skeleton Crew category. The kit is the skeleton. The two apps built on it are `apps/stories` (the Story dispenser) and `apps/brief` (the Morning Paper). Each is its own folder, as the rules ask.

## Deadline

- Build freeze: Thursday 3 December, at night. After the freeze nothing new is built.
- Friday 4 December is for the video, the write-up and submitting. Submit by 18:00 UK time.
- Hard deadline: Friday 4 December, 22:00 UK time (2:00 pm Pacific). No extensions.

## Stages, in build order

Each stage with a spec gets one in `.kiro/specs/`. Specs after stage 3 can be shorter. At the end of every stage, add one short record to `records/`.

| # | Stage | It delivers | What Tony can try |
| --- | --- | --- | --- |
| 1 | Raster encoding (built) | Dots, ESC/POS bytes, PNG | `pnpm sample:raster` writes a PNG at 58 and 80 mm |
| 2 | Component library | Ten receipt pieces in `kit/core`, two skins, generated tests | A gallery picture of every piece at 58 and 80 mm, both skins |
| 3 | Browser printing | Screen printer, USB transport, fake USB device, save bytes, ten screen controls, Vue wrapper, in `kit/web` | A demo page where one click feeds a receipt out on screen |
| 3b | Stub additions | Large text (the body font at double size), `cut` styles "tear" and "partial", tear at any tear line on screen, stubs with big wrapping text | The to-do stubs in the gallery and on the screen printer |
| 4 | Story library | A research list, ten stories per shelf (first choice and reserve), ghost, dark or neither for each, rules, review records | A shelf report: counts, thin shelves, what is held back |
| 5 | Story dispenser app | Three buttons, Dark tales switch, offline, build version | One click prints a dark tale on screen |
| 6 | Deploy workflow | Pages workflow, every path built from one base setting (absolute, so the 404 page works), one address setting | The stories app on a live link, Thursday morning |
| 7 | First real print | MUNBYN ITPP047 (80 mm, auto cutter) over USB, or a fix list | A real story on paper, Wednesday evening |
| 8 | Morning Paper app | Weather, news, sun, to-dos, sudoku, story and stub from date and place, one builder, length budget, the Daily Haunt edition | Today's paper, then the same paper with the Daily Haunt switch on |
| 9 | Site | One page: a receipt in two seconds, links | The top page of the site |
| 10 | Judge pack | README, tidy `.kiro`, facts for the write-up, video | Release check, then the video |
| 11 | Kit skills, `mcp-server`, Power | See below | A preview picture from an agent |

Stage 7 sits at Wednesday evening only because the printer arrives then. It does not block the stages around it.

### Stage notes

- **Stage 2.** Ten pieces, in priority order: masthead, section bar, field with leader dots, tear-off stub, tick list, drop cap, ornament, badge, callout, bar chart. The apps use the first seven. Badge, callout and bar chart are cut first. Each is built only from layout parts. A masthead widens on 80 mm paper without growing taller. A stub keeps its 58 mm size. A skin that would change a column count is refused. A drop cap sets a letter, never a quotation mark.
- **Stage 3.** The screen printer draws the real dots from `render()`, in whole screen pixels. It is a Transport, so it never runs ahead of the bytes. Long receipts are split into tiles for phones. A hidden text copy is kept for screen readers. A cm and ink ruler is for developers only. The core has no Vue. USB is found by class and known makers' IDs, then any device. A cancelled chooser means no printer chosen. A cable pulled halfway marks the job failed.
- **Stage 4.** Shelves: up to 250 words for 1 minute, up to 750 for 3, up to 1,250 for 5. A story goes on the shortest shelf it fits. Public domain means the author and translator both died before 1956 and the edition came out before 1931. Each fact has a source. Stories are never trimmed or edited. There is no word list and no automatic screening: Tony reads every story before it ships and leaves out any story with an offensive word, and only reviewed stories go into the release build. That is the only guard. The library records who read each story and when. A story missing any of these does not ship, and the build says which. Editions: Lucy Crane for Grimm, Dulcken for Andersen, Constance Garnett for Chekhov, Townsend for Aesop, the Raven Edition for Poe. "Fat and Thin" is left out. Ghost stories come first, with a switch.
- **Stage 4, Tony's answers (1 December).**
  - The agent picks the stories, after research. First it lists the candidates with word counts taken from the named editions. It says honestly how many fit each shelf and how many are ghost stories. If fewer than 12 fit, it ships what fits and says so. The list is saved in `docs/research/`.
  - It picks about 18 stories: 12 marked first choice and about 6 marked reserve. Tony can swap a reserve in on Wednesday without a new build. (Changed below: ten per shelf.)
  - A story is unreviewed until Tony has read it. Local builds show unreviewed stories, marked "awaiting review". The release build leaves them out. So the dispenser has stories in it on Wednesday morning.
  - Tony marks a story with one of two commands. `pnpm stories:review <id>` records Tony's name, the date and a hash of the exact text. If the text changes later, the review lapses and the story goes back to "awaiting review". `pnpm stories:reject <id>` asks for a one-line reason and keeps it. The story is marked rejected, never deleted, so the record shows what was left out and why. The next reserve moves up.
  - `pnpm stories:status` lists every story as reviewed, awaiting review, rejected or reserve, with the shelf counts.
  - The review records are committed with the project.
- **Stage 4, more ghost stories (Tony, 1 December, night).** The research found one ghost story in the named editions. That is too few for a ghost story machine, so these editions are added, for ghost and spooky stories only:
  - Ambrose Bierce, "Present at a Hanging and Other Ghost Stories" and "Can Such Things Be?".
  - Lafcadio Hearn, "Kwaidan".
  - Saki, "The Open Window".
  - All were written in English, so there is no translator. Each author and edition is checked against the public domain rule above, from a source. Anything that fails is left out. Tony reads them like the others.
  - They are counted the same way and added to the candidates. Goal: at least three ghost stories on every shelf, with reserves (now part of the goal of four dark tales per shelf, below). If the one-minute shelf still has none, Tony is told, with the shortest ones found.
  - No poems for now.
  - Order: the story library build finishes as specced. These stories are then added as a small follow-up, before the dispenser is built.
- **Stage 4 and 5, Dark tales (Tony, 1 December, night).** This replaces the ghost switch and the pick of about 18.
  - The switch is called "Dark tales". It is on by default. With it on, a shelf shows ghost stories first, then dark tales: death, graves, shadows, the uncanny. With it off, every story shows.
  - Each story is marked ghost, dark or neither, with one line saying why. Tony confirms the mark when he reviews the story.
  - Ten stories per shelf, 30 in all, with a mix: fables, fairy tales, comic stories and dark tales. At least four dark tales on every shelf, with ghost stories among them where they exist. The first choice and reserve marks stay, so Tony can still swap without a new build.
  - Bierce, Hearn and Saki are added as above, each checked against the public domain rule from a source.
  - Every story stays unreviewed until Tony reads it. `pnpm stories:status` lists the review order: dark tales first, shortest first, so Tony's reading time goes on the stories the judges see first.
  - Order: the story library build finishes as specced. These changes are a follow-up, with the Bierce, Hearn and Saki stories, before the dispenser is built. The follow-up also updates the dispenser spec from the ghost switch to the Dark tales switch.
- **Stage 5 and 6.** Every address works under `/tickertape/`. Settings are saved under each app's own name. The build version shows in each app. The web address lives in one setting. Tony makes the repository public and turns Pages on, after the release check. The workflow never publishes by itself.
- **Stage 5, Tony's answers (1 December).**
  - The ghost switch is on by default. On means ghost stories only. The app saves the choice. (Replaced by the Dark tales switch, above.)
  - No dead buttons. If a shelf has no ghost story or dark tale while the switch is on, its button still works. It says there is no dark tale that short. It offers two choices, one tap each: the nearest shelf that has one, or any story from this shelf.
  - No repeats. A shelf prints no story twice until it has printed every story on it. The app remembers this between visits.
  - The agent decides which stories are ghost stories and records why, one line each. Tony confirms that line as part of the story's review.
  - The shelf report says so if any shelf has no ghost story, or fewer than four dark tales.
  - Layout: the machine. One column. The receipt comes out of a printer slot, and the story's own receipt is the page.
  - Reading comes first. When the feed ends, the receipt tears off and settles with the top of the story in view. Tony reads down by scrolling as normal and never hunts for the start.
  - The slot and the three buttons stay fixed at the bottom of the screen while Tony reads, so the next story is one tap away.
  - The feed is quick and can be skipped. One tap on the paper finishes the feed at once. If the device asks for reduced motion, the receipt appears with no animation.
  - On a laptop the machine sits centred at a sensible width, with the Halloween look around it. It must not look like a phone screen lost on an empty page.
  - The hidden text copy for screen readers stays.
  - Stage 3 must support this. The screen printer gets a call that finishes the feed at once, and it skips the animation for reduced motion. Both are added to the browser-printing spec before it is built.
- **Stage 6, Tony's answers (1 December).**
  - Addresses: the site at `/tickertape/`, the Story dispenser at `/tickertape/stories/`, the Morning Paper at `/tickertape/paper/`. The Morning Paper's folder stays `apps/brief`.
  - Every address survives a refresh and a pasted link. GitHub Pages has no fallback for single-page apps, so no route exists only in the browser. Every address is a real file. A `404.html` page links back to the site.
  - Both apps can be installed and work offline. They share one web address, so each app's offline cache and saved settings belong to its own path. Each service worker is scoped to its app's path. Browser storage is shared by the whole address, so every cache name and settings key starts with the app's name, and each app clears only its own. One app can never serve or wipe the other's files.
  - The site links to both apps, and each app links back to the site.
  - A publish starts only when Tony presses "Run workflow" on GitHub. The agent never starts it, from the command line or any other way. `.kiro/steering/unattended.md` says so.
  - It publishes only from master. It runs `pnpm test` and the release check first. If either fails, nothing goes live.
  - The release build leaves out every story that is not reviewed. If that would leave any shelf with no story, the publish fails with a clear message that names the shelf.
  - Every published page shows the build version, the site and the 404 page included. Tony can tell at a glance whether what is live is the build just published.
- **Stage 8, Tony's answers (1 December).** The second app is the Morning Paper, a paper Tony would really print every day. It is not a Halloween novelty: the rules ask for Halloween only in the Costume Contest category. "The Daily Haunt" is the name of its Halloween edition, a switch in the app. The switch is on in the judge build.
  - Every paper, top to bottom:
    1. Masthead, date and place.
    2. Weather today for that place, from Open-Meteo, with a small credit line.
    3. News: the top three headlines from Wikipedia's "In the news" feed, each cut to two lines, with a credit line. Then one "On this day" line from the same feed. First check that the feed can be fetched from a browser page with no key, and that its licence allows this use. If it cannot, say so in the morning record and leave news out. Never swap in another source without asking Tony.
    4. Sunrise, sunset and hours of daylight, worked out on the device. Times are in the city's own local time. If something does not happen that day, the paper says so in words.
    5. A sudoku chosen by the date, with exactly one solution, proved by the tests. The squares are big enough to write in on 58 mm paper, with a smaller grid there if needed. It is drawn as a line-art picture, so the kit needs no new part. Yesterday's solution prints small.
    6. A one-minute story chosen by the date. It is never trimmed. It is left out if it does not fit.
    7. The story stub, with a QR code to the Story dispenser. The QR code prints only once the site address is set.
    8. Tony's one note for the day, as plain text, not on a stub.
    9. The to-dos, one tear-off stub each, at the very foot of the paper. The first to-do on the list is at the bottom, so it tears off first.
  - To-dos (Tony's change, 1 December). No tick boxes. Tony types up to eight to-dos in the app before printing. They are saved on the device, and Tony can remove the done ones before the next print. Each to-do is its own stub, and Tony tears it off when the job is done. The to-do text is big enough to read on a fridge door.
  - Between to-do stubs is a dashed tear line. That is the default, and it works on any printer. A setting lets a printer with a cutter make a partial cut between stubs instead, so each stub hangs by a tab. The setting is offered only when the printer's profile says it can make a partial cut. A full cut is never used between stubs.
  - The screen printer shows the tear lines. Tony can tap a stub to tear it off there too.
  - Build with the kit's tear-off stub piece and the existing `cut` part. No new part unless there is no other way, and Tony is told if one is added.
  - Layout: the desk. The form is on the left. The right is the same screen printer as the Story dispenser: same slot, same paper, same look. The live paper is a preview from the same render. Print feeds it out of the slot, and tearing off a to-do works there. On a phone the paper sits below the form.
  - A first-time visitor sees a finished paper at once: London, today, two example to-dos, and one sentence saying what this is. The Print button is visible without scrolling, on a laptop and on a phone. On a phone it stays fixed at the bottom while Tony scrolls the form and the paper.
  - The place is always named, on screen and on the paper, with a "Use my location" button.
  - "Fits" shows each part as full, shortened or left out.
  - Build in slices, with a working app after each one: (1) masthead, date, place, sun times, to-dos and stub, with Print working; (2) weather; (3) news; (4) the sudoku; (5) the story; (6) the Daily Haunt switch. If the night runs out, whatever is finished still works.
- **Stage 3b, Tony's answers (1 December).** A small spec, `stub-additions`, built after browser printing and before the Morning Paper. It changes existing parts and adds none. Keep it cheap: the 6 mm text is the existing body font drawn at double size, not a new font. The paper must not depend on it. If this spec gets stuck, the to-dos use what the kit has today: one stub each, normal bold text, a dashed line made of characters, and no cuts. The morning record says so.
  - Weather and news are fetched when Tony presses print. With no network, the paper uses the last good data and says how old it is, or leaves that part out. It never invents either. Tests use fakes, never the network. Everything else works offline.
  - With the Daily Haunt switch on: the Halloween look; the sky section becomes The Dark Hours, with full dark and the moon; the Haunt changes the look, and the story is chosen as without it; and a countdown line shows the nights until Halloween or Christmas Eve, whichever comes next.
  - The paper has a budget in centimetres. Over budget, cut in this order: the On this day line, the moon, the story, then the sudoku. The masthead, date, weather, headlines, to-dos and stub always stay. The screen shows each part as full, shortened or left out.
  - The same date, place, settings and data always give the same paper.
  - The city list has about 100 cities, London first, each with its time zone, and a "Use my location" button.
- **Stage 9, Tony's answers (1 December).**
  - Layout: the receipt says hello. The page opens with the same screen printer as the apps, which feeds out a short receipt saying what Tickertape is.
  - The name and the one sentence are real text at the top of the page from the first moment, not only inside the receipt. A judge who looks for one second still knows what this is. The two app cards are visible without scrolling on a laptop.
  - The hello receipt is made by the kit, from a real receipt document, with the same render as the apps. The few lines of code of that document are shown beside or below the receipt. That is the pitch: this small thing made that receipt.
  - Claim nothing that is not true. The kit is not published as a package, so there is no `pnpm add` line. The page shows how to use the kit from the repository. It shows only links that work. No Video link until Tony gives one.
  - The feed is quick, a tap skips it, and reduced motion skips it. The hidden text copy for screen readers stays.
  - One line says that both apps work with no printer, and names the browsers that can print to a real one over USB: desktop and Android Chrome, Edge and Opera. Safari and Firefox cannot.
- **Stage 10.** Gather the facts for Tony's write-up from `records/`: what each stage's property tests caught, what surprised us, what was built unattended and what in chat. Tony writes the words. No empty folders at the freeze. Anything unbuilt is removed or listed in the README under "not built yet", one honest line each.
- **Stage 11.** Runs only if Thursday ends early. In this order: a skill that composes a receipt from the kit's parts, a skill that starts a third app by writing its spec, the `mcp-server` (two tools: check a document, return a preview picture), then the Power.

## Cut list

Cut in this order if time runs short:

1. The Power.
2. The `mcp-server`.
3. The two kit skills.
4. The Morning Paper's budget screen, down to one line.
5. The ruler and the save-bytes control.
6. Morning Paper parts, in the paper's own cut order: the On this day line, the moon, the story, then the sudoku. This order is the agent's default until Tony says otherwise.
7. Stories, from 12 down to 8.
8. Components, from 10 down to 7: cut the bar chart, then the callout, then the badge. Keep masthead, section bar, field with leader dots, tear-off stub, tick list, drop cap, ornament.

Never cut: the screen printer, the stories app, the Morning Paper with its weather, headlines and to-dos, the site, the README, the video.

## What Tony does

- Wednesday: read the first-choice stories in the order `pnpm stories:status` gives (dark tales first, shortest first), record each review, and swap in a reserve for any story Tony rejects.
- Wednesday evening: run the first real print.
- Thursday morning: after the release check, make the repository public and turn Pages on.
- Friday: record the video, write the write-up, submit.

## Risks

- Real USB may fail on Wednesday. The fake device proves the code, not the MUNBYN printer. Its USB maker ID may be its own or an Epson one, so USB is found by class first. Its print width is a stored setting, 576 or 512 dots, set after Tony reads the self-test page. The screen printer still carries the demo.
- Few ghost stories fit under 1,250 words: the first research found one. Bierce, Hearn and Saki are added, and dark tales count too. The count says so before 30 are promised.
- The Morning Paper is the biggest app. It has the most to cut if Thursday slips.
- On 1 December, both feeds answered a fetch from another web address with `access-control-allow-origin: *` and no key: `https://api.wikimedia.org/feed/v1/wikipedia/en/featured/<yyyy>/<mm>/<dd>` and `https://api.open-meteo.com/v1/forecast`. The full check is still done tonight and recorded.
- The news may still fail its check. Wikipedia text is under CC BY-SA 4.0, so the credit line must name the licence and say the headlines are shortened. If the feed cannot be used, news is left out, and Tony decides what comes next.
- Open-Meteo is free for non-commercial use, with credit under CC BY 4.0. The credit line says so.

## Later

Not this week:

- The station. It is one browser window beside the printer. It takes receipt documents, lays each out for its own paper, prints them in order, and prints the Morning Paper once a day, on time. It is the "device beside the printer" in `product.md`.
