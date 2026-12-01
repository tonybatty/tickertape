---
inclusion: always
---

# Roadmap

Agreed on 1 December 2026. Read this before planning or ordering work. If a stage changes, change this file in the same commit.

## Category

We enter the Skeleton Crew category. The kit is the skeleton. The two apps built on it are `apps/stories` (the Story dispenser) and `apps/brief` (the Daily Haunt). Each is its own folder, as the rules ask.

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
| 4 | Story library | A research list, about 18 stories (first choice and reserve), rules, screening, review records | A shelf report: counts, thin shelves, what is held back |
| 5 | Story dispenser app | Three buttons, ghost switch, offline, build version | One click prints a ghost story on screen |
| 6 | Deploy workflow | Pages workflow, relative paths, one address setting | The stories app on a live link, Thursday morning |
| 7 | First real print | MUNBYN ITPP047 (80 mm, auto cutter) over USB, or a fix list | A real story on paper, Wednesday evening |
| 8 | Daily Haunt app | Sun, dark hour and moon from date and place, one builder, length budget, story card | Today's paper and the Christmas Eve paper |
| 9 | Site | One page: a receipt in two seconds, links | The top page of the site |
| 10 | Judge pack | README, tidy `.kiro`, facts for the write-up, video | Release check, then the video |
| 11 | Kit skills, `mcp-server`, Power | See below | A preview picture from an agent |
| 12 | Weather | Open-Meteo part, with the last good data | Weather on the paper |

Stage 7 sits at Wednesday evening only because the printer arrives then. It does not block the stages around it.

### Stage notes

- **Stage 2.** Ten pieces, in priority order: masthead, section bar, field with leader dots, tear-off stub, tick list, drop cap, ornament, badge, callout, bar chart. The apps use the first seven. Badge, callout and bar chart are cut first. Each is built only from layout parts. A masthead widens on 80 mm paper without growing taller. A stub keeps its 58 mm size. A skin that would change a column count is refused. A drop cap sets a letter, never a quotation mark.
- **Stage 3.** The screen printer draws the real dots from `render()`, in whole screen pixels. It is a Transport, so it never runs ahead of the bytes. Long receipts are split into tiles for phones. A hidden text copy is kept for screen readers. A cm and ink ruler is for developers only. The core has no Vue. USB is found by class and known makers' IDs, then any device. A cancelled chooser means no printer chosen. A cable pulled halfway marks the job failed.
- **Stage 4.** Shelves: up to 250 words for 1 minute, up to 750 for 3, up to 1,250 for 5. A story goes on the shortest shelf it fits. Public domain means the author and translator both died before 1956 and the edition came out before 1931. Each fact has a source. Stories are never trimmed or edited. A text is screened against a slur list kept as data, and any hit fails the build. Tony reads every story, and the library records who and when. A story missing any of these does not ship, and the build says which. Editions: Lucy Crane for Grimm, Dulcken for Andersen, Constance Garnett for Chekhov, Townsend for Aesop, the Raven Edition for Poe. "Fat and Thin" is left out. Ghost stories come first, with a switch.
- **Stage 4, Tony's answers (1 December).**
  - The agent picks the stories, after research. First it lists the candidates with word counts taken from the named editions. It says honestly how many fit each shelf and how many are ghost stories. If fewer than 12 fit, it ships what fits and says so. The list is saved in `docs/research/`.
  - It picks about 18 stories: 12 marked first choice and about 6 marked reserve. Tony can swap a reserve in on Wednesday without a new build.
  - A story is unreviewed until Tony has read it. Local builds show unreviewed stories, marked "awaiting review". The release build leaves them out. So the dispenser has stories in it on Wednesday morning.
  - Tony marks a story with one of two commands. `pnpm stories:review <id>` records Tony's name, the date and a hash of the exact text. If the text changes later, the review lapses and the story goes back to "awaiting review". `pnpm stories:reject <id>` asks for a one-line reason and keeps it. The story is marked rejected, never deleted, so the record shows what was left out and why. The next reserve moves up.
  - `pnpm stories:status` lists every story as reviewed, awaiting review, rejected or reserve, with the shelf counts.
  - The review records are committed with the project.
- **Stage 5 and 6.** Every address works under `/tickertape/`. Settings are saved under each app's own name. The build version shows in each app. The web address lives in one setting. Tony makes the repository public and turns Pages on, after the release check. The workflow never publishes by itself.
- **Stage 5, Tony's answers (1 December).**
  - The ghost switch is on by default. On means ghost stories only. The app saves the choice.
  - No dead buttons. If a shelf has no ghost story while the switch is on, its button still works. It says there is no ghost story that short. It offers two choices, one tap each: the nearest shelf that has a ghost story, or any story from this shelf.
  - No repeats. A shelf prints no story twice until it has printed every story on it. The app remembers this between visits.
  - The agent decides which stories are ghost stories and records why, one line each. Tony confirms that line as part of the story's review.
  - The shelf report says so if any shelf has no ghost story.
  - Layout: the machine. One column. The receipt comes out of a printer slot, and the story's own receipt is the page.
  - Reading comes first. When the feed ends, the receipt tears off and settles with the top of the story in view. Tony reads down by scrolling as normal and never hunts for the start.
  - The slot and the three buttons stay fixed at the bottom of the screen while Tony reads, so the next story is one tap away.
  - The feed is quick and can be skipped. One tap on the paper finishes the feed at once. If the device asks for reduced motion, the receipt appears with no animation.
  - On a laptop the machine sits centred at a sensible width, with the Halloween look around it. It must not look like a phone screen lost on an empty page.
  - The hidden text copy for screen readers stays.
  - Stage 3 must support this. The screen printer gets a call that finishes the feed at once, and it skips the animation for reduced motion. Both are added to the browser-printing spec before it is built.
- **Stage 6, Tony's answers (1 December).**
  - Addresses: the site at `/tickertape/`, the Story dispenser at `/tickertape/stories/`, the Daily Haunt at `/tickertape/haunt/`. The Daily Haunt's folder stays `apps/brief`.
  - Every address survives a refresh and a pasted link. GitHub Pages has no fallback for single-page apps, so no route exists only in the browser. Every address is a real file. A `404.html` page links back to the site.
  - Both apps can be installed and work offline. They share one web address, so each app's offline cache and saved settings belong to its own path. Each service worker is scoped to its app's path. Browser storage is shared by the whole address, so every cache name and settings key starts with the app's name, and each app clears only its own. One app can never serve or wipe the other's files.
  - The site links to both apps, and each app links back to the site.
  - A publish starts only when Tony presses "Run workflow" on GitHub. The agent never starts it, from the command line or any other way. `.kiro/steering/unattended.md` says so.
  - It publishes only from master. It runs `pnpm test` and the release check first. If either fails, nothing goes live.
  - The release build leaves out every story that is not reviewed. If that would leave any shelf with no story, the publish fails with a clear message that names the shelf.
  - Every published page shows the build version, the site and the 404 page included. Tony can tell at a glance whether what is live is the build just published.
- **Stage 8.** The same date, settings and data always give the same paper. The paper has a budget in centimetres. The screen shows each part as full, shortened or left out. The card for a second story has a QR code only once the site address is set. The city list has about 100 cities, London first, with a "Use my location" button. There is no puzzle.
- **Stage 10.** Gather the facts for Tony's write-up from `records/`: what each stage's property tests caught, what surprised us, what was built unattended and what in chat. Tony writes the words. No empty folders at the freeze. Anything unbuilt is removed or listed in the README under "not built yet", one honest line each.
- **Stage 11.** Runs only if Thursday ends early. In this order: a skill that composes a receipt from the kit's parts, a skill that starts a third app by writing its spec, the `mcp-server` (two tools: check a document, return a preview picture), then the Power.
- **Stage 12.** The last item. Cut it first.

## Cut list

Cut in this order if time runs short:

1. Weather.
2. The Power.
3. The `mcp-server`.
4. The two kit skills.
5. The Daily Haunt's budget screen, down to one line.
6. The ruler and the save-bytes control.
7. Stories, from 12 down to 8.
8. Components, from 10 down to 7: cut the bar chart, then the callout, then the badge. Keep masthead, section bar, field with leader dots, tear-off stub, tick list, drop cap, ornament.

Never cut: the screen printer, the stories app, the Daily Haunt, the site, the README, the video.

## What Tony does

- Wednesday: check the slur list. Read the first-choice stories, record each review, and swap in a reserve for any story Tony rejects.
- Wednesday evening: run the first real print.
- Thursday morning: after the release check, make the repository public and turn Pages on.
- Friday: record the video, write the write-up, submit.

## Risks

- Real USB may fail on Wednesday. The fake device proves the code, not the MUNBYN printer. Its USB maker ID may be its own or an Epson one, so USB is found by class first. Its print width is a stored setting, 576 or 512 dots, set after Tony reads the self-test page. The screen printer still carries the demo.
- Few ghost stories may fit under 1,250 words. The count script says so before 12 are promised.
- The Daily Haunt is the biggest app. It has the most to cut if Thursday slips.

## Later

Not this week:

- The station. It is one browser window beside the printer. It takes receipt documents, lays each out for its own paper, prints them in order, and prints the nightly paper once, on time. It is the "device beside the printer" in `product.md`.
- The full Daily Haunt.
