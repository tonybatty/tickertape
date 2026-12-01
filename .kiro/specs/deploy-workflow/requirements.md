# Requirements Document

## Introduction

This spec covers stage 6 of the roadmap: the publish workflow. One GitHub Actions workflow builds three things into one GitHub Pages artifact: the site at `/tickertape/`, the Story dispenser (`apps/stories`) at `/tickertape/stories/`, and the Morning Paper (`apps/brief`) at `/tickertape/paper/`. Tony starts it by pressing "Run workflow" on GitHub. Nothing else starts it. The agent never starts it.

The apps and the site do not exist yet. This spec therefore builds the shared pieces that their specs will use, in a new workspace package, `kit/deploy` (package name `@tickertape/deploy`): the web address setting and base paths, the build version stamp, the service worker helper with its path scope, the manifest helper, the 404 page, the artifact check, the release check script, and a text check of the workflow file. Every one of these has tests that use fakes, with no GitHub, no network and no browser.

This spec does not build the apps, the site or the story library. It does not turn Pages on, make the repository public, or change any repository setting. Tony does those after the release check (`.kiro/steering/roadmap.md`, "What Tony does").

Conventions used in this document:

- **App name**: `stories` or `paper`. The name is the last part of the app's address. The Morning Paper's folder is `apps/brief`, but its app name is `paper`.
- A **base** is an address path that starts and ends with `/`, such as `/tickertape/stories/`.
- The workflow file is `.github/workflows/publish.yml`.
- Commands run through `node --import ./kit/core/scripts/register.mjs <file>.ts`, as the existing sample scripts do.

## Glossary

- **Site_Setting**: The one file that holds the web address: `kit/deploy/site.config.json`, with `base` (the path, `/tickertape/`) and `origin` (the full address, such as `https://tonybatty.github.io`, empty until Tony sets it).
- **Base**: The path an address lives under. The site's base is the Site_Setting `base`. An app's base is the site base plus the app name and `/`.
- **Artifact**: The folder `out/pages/`, which the workflow uploads to Pages. Its root is the site root.
- **Build_Version**: The record `{ commit, date }` of the commit being built. `commit` is 40 hex characters. `date` is the committer date of the commit, converted to UTC, as `YYYY-MM-DD`.
- **Version_Text**: The words shown on a page for a Build_Version. The form is `Build 3f9a2c1, 3 December 2026`: the first seven characters of the commit, then the date in British long form. A local build with no commit shows `Build local, <date>`.
- **Version_Token**: The text `%BUILD_VERSION%` in a page source, which the build replaces with the Version_Text.
- **Owned_Name**: A cache name that starts with `<app>-`, or a settings key that starts with `<app>.`. An app owns only its own.
- **Worker_Config**: `{ app, base, version, files }`: the app name, its base, the Build_Version, and the list of base-prefixed file paths to keep for offline use.
- **Release_Build**: A build made with the environment variable `TICKERTAPE_RELEASE` set to `1`.
- **Placeholder**: A small page that stands where a build does not exist yet. It says that part of Tickertape is not built yet and links back to the site. It holds the `data-build-version` element and the attribute `data-placeholder`.
- **Release_Check**: The script `pnpm release:check`, which runs the items of `.kiro/steering/release-check.md` that a machine can check before publishing.
- **Artifact_Defect**: One named fault found by the artifact check, such as `missing-file`, `missing-version`, `broken-link` or `bad-manifest`.

## Requirements

### Requirement 1: The workflow starts only by hand, and only from master

**User Story:** As Tony, I want a publish to happen only when I press "Run workflow" on master, so that nothing goes live by accident and a branch can never be published.

#### Acceptance Criteria

1. THE workflow file `.github/workflows/publish.yml` SHALL have `workflow_dispatch` as its only trigger. It SHALL NOT have `push`, `pull_request`, `schedule`, `workflow_run`, `release` or any other trigger.
2. WHEN the workflow runs on any ref other than `refs/heads/master`, THE first job SHALL fail before it installs anything, with a message that names the ref and says that only master is published.
3. THE function `checkRef(ref)` in `kit/deploy/src/guard.ts` SHALL return ok for `refs/heads/master` and for no other string.
4. THE workflow SHALL NOT run on a fork's master. It SHALL carry the condition `github.repository == 'tonybatty/tickertape'` on every job.
5. THE agent SHALL NOT start the workflow by `gh workflow run`, `gh api`, or any other way, tonight or ever. THE tasks of this spec SHALL say so. A scan (`scanForPublishStarts`) SHALL fail the tests if the root `package.json` scripts, anything under `.github/`, or anything under `kit/deploy/` holds a command that starts a workflow.
6. THE workflow SHALL NOT change a repository setting. It SHALL NOT enable Pages itself: it SHALL NOT use `actions/configure-pages` or any `enablement` setting. A scan (`scanForPagesEnable`) SHALL fail the tests if anything under `.github/` holds either.

### Requirement 2: Nothing goes live unless the checks pass

**User Story:** As Tony, I want the tests and the release check to pass before anything is published, so that a broken build never reaches the judges.

#### Acceptance Criteria

1. THE workflow SHALL have three jobs in a chain: `check`, then `build` (which `needs` `check`), then `deploy` (which `needs` `build`).
2. THE `check` job SHALL run, in this order: the ref guard, `pnpm install --frozen-lockfile`, `pnpm test`, `pnpm release:check`, and `pnpm stories:check --release`.
3. IF any step of the `check` job fails, THEN THE `build` and `deploy` jobs SHALL NOT run, and nothing SHALL go live.
4. THE workflow SHALL NOT use `continue-on-error` or `if: always()` or `if: failure()` on any step or job in the chain.
5. THE `deploy` job SHALL be the only job with `pages: write` and `id-token: write` permissions. All other jobs SHALL have `contents: read` only.
6. THE `deploy` job SHALL use the `github-pages` environment, and SHALL deploy only the artifact the `build` job uploaded.
7. THE workflow SHALL set `concurrency` with the group `pages` and `cancel-in-progress: false`, so that two publishes never overlap.
8. THE function `checkWorkflowText(text)` in `kit/deploy/src/workflow-check.ts` SHALL return a list of named violations for any workflow text that breaks acceptance criteria 1.1, 1.2, 1.4, 2.1, 2.2, 2.4, 2.5, 2.6, 2.7, 3.4, 10.7 or 11.1. This includes a `build` job with no `TICKERTAPE_RELEASE: "1"` (criterion 11.1) and a `build` job that does not write the Version_Text to the job summary (criterion 10.7). It SHALL return an empty list for `.github/workflows/publish.yml`.

### Requirement 3: One artifact, three addresses

**User Story:** As a judge, I want the site and both apps on one address, so that I can open each with one link.

#### Acceptance Criteria

1. THE `build` job SHALL build the site into `site/dist/`, the Story dispenser into `apps/stories/dist/`, and the Morning Paper into `apps/brief/dist/`. Each package that has a `build` script SHALL write there. A package with no `build` script SHALL be skipped, not fail the job.
2. THE script `kit/deploy/scripts/assemble.ts` SHALL copy the three builds into the Artifact: the site at the Artifact root, the Story dispenser at `stories/`, the Morning Paper at `paper/`, and write `404.html` and `build.json` at the root.
3. IF the `dist/` folder of the site or of an app is missing or empty, THEN `assemble.ts` SHALL put a Placeholder at that build's `index.html` path (`index.html`, `stories/index.html` or `paper/index.html`), SHALL print a notice that names the folder and says a Placeholder was written, and SHALL NOT fail. IF a `dist/` folder is not empty and has no `index.html`, THEN `assemble.ts` SHALL fail with a message that names the folder, and SHALL NOT write a Placeholder, so that a broken app build can never publish a Placeholder over a real app. THE site's Placeholder SHALL link to both apps, and an app's Placeholder SHALL link to `siteLink()`. THE Story dispenser can therefore be published alone. `checkArtifact` SHALL accept a Placeholder as the `index.html` of its path, and SHALL NOT ask for a `sw.js` or a manifest for an app whose `index.html` is a Placeholder. A `dist/` folder that has an `index.html` among other files is a build and is used as it is. An `assembleArtifact` source that is not `null` and has no `index.html` is a failure that names the source.
4. THE `build` job SHALL upload the Artifact once, with `actions/upload-pages-artifact`, and SHALL upload nothing else.
5. THE Artifact SHALL be served at `<origin>/tickertape/`, so that the site is at `/tickertape/`, the Story dispenser at `/tickertape/stories/` and the Morning Paper at `/tickertape/paper/`.
6. THE function `assembleArtifact(sources, version)` SHALL take `sources` as `{ site, stories, paper }`, each a file map or `null` for a missing build, and a Build_Version, and SHALL work on an in-memory file map, so that tests need no disk and no build tool.

### Requirement 4: The web address lives in one setting

**User Story:** As Tony, I want to set the web address in one place, so that I never hunt for it when the address changes.

#### Acceptance Criteria

1. THE web address SHALL live only in the Site_Setting `kit/deploy/site.config.json`.
2. THE functions `siteBase()`, `appBase(app)` and `withBase(base, path)` in `kit/deploy/src/paths.ts` SHALL be the only code that builds an address path. No other file in the repository SHALL write `/tickertape/` as a string. A test SHALL scan source files for it, apart from `kit/deploy/site.config.json`, this spec, steering files, records and tests.
3. THE Site_Setting SHALL be validated when read. `base` SHALL start and end with `/`, hold no `..`, no `//`, no query and no fragment. `origin` SHALL be empty or an `https://` address with no path.
4. IF the Site_Setting is invalid, THEN `readSiteSetting` SHALL return a failure that names the field, and the build SHALL stop.
5. THE function `appBase(app)` SHALL return `siteBase() + app + "/"`.
6. THE function `withBase(base, path)` SHALL return `base` followed by `path` without its leading `/`, and SHALL refuse a `path` that holds a `..` segment, so that no path leaves its base.
7. THE function `siteAddress()` SHALL return `origin + base` when `origin` is set, and `null` when it is not. A feature that needs the full address (such as the Morning Paper's QR code) SHALL treat `null` as "not set yet".
8. THE function `viteSettings(app, version)` SHALL return `{ base, define }` for an app's `vite.config.ts`, where `base` is `appBase(app)` and `define` makes the Version_Text and the release flag available to the app as `__TICKERTAPE_VERSION__` and `__TICKERTAPE_RELEASE__`. `viteSettings("site", version)` SHALL use `siteBase()`.

### Requirement 5: Every address is a real file

**User Story:** As a visitor, I want to refresh the page or paste a link and land in the right place, so that no link is ever broken by how it was reached.

#### Acceptance Criteria

1. THE Artifact SHALL hold `index.html` at its root, in `stories/` and in `paper/`. Each is either a real build's page or a Placeholder (Requirement 3.3).
2. THE Artifact SHALL hold a `404.html` at its root, which GitHub Pages shows for any address with no file.
3. THE apps and the site SHALL NOT use browser-only routes. Each has one address, and no address exists only in the browser's history.
4. THE page `404.html` SHALL be one self-contained file: its styles are inline, it loads no script, and it uses no relative address. It SHALL hold a link with the address `siteBase()` that says "Go to Tickertape".
5. THE page `404.html` SHALL say, in plain words, that the page was not found and what to do next, as numbered steps (`.kiro/steering/writing-style.md`). It SHALL show no raw error text.
6. THE page `404.html` SHALL show the Version_Text (Requirement 9).
7. EVERY internal link and asset address in every HTML file of the Artifact SHALL start with the base of the app that owns the file, or with `siteBase()` for the site and for `404.html`, and SHALL resolve to a file in the Artifact.
8. THE function `checkArtifact(files)` SHALL report an Artifact_Defect for each file listed in 5.1 and 5.2 that is missing, and for each link in 5.7 that does not resolve.

### Requirement 6: The site and the apps link to each other

**User Story:** As a visitor, I want to move between the site and the apps without typing an address, so that I never get lost.

#### Acceptance Criteria

1. THE site's `index.html` SHALL link to `appBase("stories")` and to `appBase("paper")`.
2. EACH app's `index.html` SHALL link back to `siteBase()`.
3. THE functions `siteLink()` and `appLink(app)` in `kit/deploy/src/paths.ts` SHALL give the `href` values for these links, so that no page writes them by hand.
4. THE function `checkArtifact(files)` SHALL report a `missing-link` defect for each link in 6.1 and 6.2 that is absent. A Placeholder holds the links of its path (Requirement 3.3), so it passes.

### Requirement 7: Both apps can be installed

**User Story:** As a visitor, I want to install an app to my home screen, so that it opens like any other app.

#### Acceptance Criteria

1. THE function `manifestFor(app, options)` in `kit/deploy/src/manifest.ts` SHALL return a web app manifest with `id`, `start_url` and `scope` all equal to `appBase(app)`, `display` set to `standalone`, and the `name`, `short_name`, `theme_color`, `background_color` and `icons` that the app passes in.
2. THE manifest SHALL hold at least one icon of 192 by 192 and one of 512 by 512, and every icon `src` SHALL start with `appBase(app)`.
3. IF `options` has no icon of one of those two sizes, THEN `manifestFor` SHALL return a failure that names the missing size.
4. EACH app's `index.html` SHALL link its manifest with a base-prefixed address, and the manifest file and every icon it names SHALL exist in the Artifact.
5. THE function `checkArtifact(files)` SHALL report a `bad-manifest` defect when an app's manifest has an `id`, `start_url` or `scope` that is not that app's base, or names an icon that is not in the Artifact.
6. THE site SHALL NOT register a service worker and has no manifest. Only the two apps are installable.
7. THE apps SHALL supply their own icons and names. This spec supplies no art.

### Requirement 8: Both apps work offline, each in its own path

**User Story:** As a visitor, I want an app I opened once to keep working with no network, and I never want one app to break the other.

#### Acceptance Criteria

1. EACH app SHALL register one service worker, at `<appBase>/sw.js`, with the scope `<appBase>`. THE function `registerWorker(app, nav)` in `kit/deploy/src/register.ts` SHALL do this through an injected `nav` (a `ServiceWorkerContainer`-like object) and SHALL return a failure, not throw, when `nav` has no `serviceWorker`.
2. THE worker file SHALL be `sw.js` in the app's own folder, so that the browser's default scope rule allows its scope without a special header.
3. THE worker core, `kit/deploy/src/worker-core.js`, SHALL be one classic script with no imports. THE function `emitWorker(config)` SHALL produce the app's `sw.js` from it and the Worker_Config.
4. WHEN the worker installs, IT SHALL store every address in `config.files` into one cache named `<app>-shell-<commit7>`, where `commit7` is the first seven characters of the commit, and SHALL call `skipWaiting`.
5. WHEN the worker activates, IT SHALL delete every cache whose name is an Owned_Name of this app and is not the current cache name. IT SHALL NOT delete any cache that is not an Owned_Name of this app. THEN IT SHALL claim its clients.
6. WHEN the worker gets a request, IT SHALL handle it only if the request is a GET to the same origin whose path, after the address is parsed and normalised, starts with its own base. Otherwise IT SHALL not call `respondWith` and the browser handles the request as usual.
7. FOR a handled navigation (a request whose mode is `navigate`, including `<base>index.html`), THE worker SHALL ask the network first, SHALL store a good answer in its cache, and SHALL answer from the cache only if the network fails, with the cached copy of that page or else the cached `<base>index.html`, so that the first visit after a publish shows the new build. FOR every other handled request, THE worker SHALL answer from its cache first, then from the network. IF both fail and the request is not a navigation, THE worker SHALL answer with a plain `504` response.
8. THE worker SHALL NOT cache a response that is not a success (status 200 to 299) or is not a basic same-origin response.
9. THE worker SHALL NOT read or write a cache with a name that is not an Owned_Name of its app.

### Requirement 9: Names and keys belong to their app

**User Story:** As a visitor, I want my settings and offline files in one app to be safe from the other app, because both share one web address and one browser storage.

#### Acceptance Criteria

1. EVERY cache name an app makes SHALL start with `<app>-`. EVERY settings key an app makes SHALL start with `<app>.`.
2. THE functions `cacheName(app, kind, commit7)` and `settingsKey(app, name)` in `kit/deploy/src/names.ts` SHALL be the only code that makes these names, and SHALL return a failure for an app name that is not a valid app name.
3. A valid app name SHALL be lower-case letters only, and SHALL NOT be a prefix of any other app name. `validateAppNames(names)` SHALL check this for a list of names.
4. THE functions `ownsCache(app, name)` and `ownsKey(app, key)` SHALL be true only for an Owned_Name of that app.
5. FOR any two different valid app names, NO name SHALL be an Owned_Name of both.
6. THE function `clearOwnData(app, env)` SHALL delete the app's own caches through `env.caches` and the app's own keys through `env.storage`, and nothing else. It SHALL work on the fakes `FakeCacheStorage` and `FakeStorage`, and on the browser's real objects.
7. EACH app SHALL offer clearing only through `clearOwnData`. No app SHALL call `localStorage.clear()`, `caches.delete` with a name it did not make, or `indexedDB.deleteDatabase` for a name that is not its own. A test scans `kit/deploy/src/` for these calls.

### Requirement 10: Every published page shows the build version

**User Story:** As Tony, I want to see at a glance whether what is live is the build I just published, so that I never wonder if the old one is still showing.

#### Acceptance Criteria

1. THE function `readBuildVersion(env, now)` in `kit/deploy/src/version.ts` SHALL read `TICKERTAPE_COMMIT` and `TICKERTAPE_COMMIT_DATE` and return a Build_Version. IF `TICKERTAPE_COMMIT` is not set, THEN it SHALL return the local form with the commit `local`, and the date, in UTC, from `now`, a function that returns a `Date`.
2. IF `TICKERTAPE_COMMIT` is set and is not 40 hex characters, or the date is not a real `YYYY-MM-DD`, THEN `readBuildVersion` SHALL return a failure that names the variable.
3. THE function `formatVersion(version)` SHALL return the Version_Text in the form given in the Glossary, with the month spelled out in English and no leading zero on the day.
4. THE function `stampPage(html, version)` SHALL replace every Version_Token with the Version_Text, and SHALL return a failure if the page has no Version_Token.
5. EVERY HTML file in the Artifact, the site's `index.html` and `404.html` included, SHALL show the Version_Text in a visible element with the attribute `data-build-version`.
6. THE function `assemble.ts` SHALL write `build.json` at the Artifact root as `{ "commit": "<40 hex>", "date": "<YYYY-MM-DD>", "text": "<Version_Text>" }`.
7. THE workflow SHALL write the Version_Text to the job summary, so that Tony can compare it with the live page.
8. THE function `checkArtifact(files)` SHALL report a `missing-version` defect for each HTML file with no element that has `data-build-version`, a `stale-token` defect for any file that still holds a Version_Token, and a `wrong-version` defect for a file whose Version_Text is not the one in `build.json`.
9. THE same commit SHALL always give the same Version_Text.

### Requirement 11: The release build ships only reviewed stories

**User Story:** As Tony, I want the live Story dispenser to hold only stories I have read, and the publish to stop if a shelf would be empty.

#### Acceptance Criteria

1. THE workflow's `build` job SHALL set `TICKERTAPE_RELEASE=1` for every build step.
2. THE function `isReleaseBuild(env)` in `kit/deploy/src/release.ts` SHALL be true only when `TICKERTAPE_RELEASE` is exactly `1`.
3. THE function `storiesForBuild(env, loadStories)` SHALL call the injected `loadStories` with `{ release: true }` when `isReleaseBuild(env)` is true, and with `{ release: false }` otherwise. `loadStories` is the function of that name from `@tickertape/story-library`. The Story dispenser's build and the Morning Paper's build SHALL use `storiesForBuild`, so that no app decides this by itself.
4. THE `check` job SHALL run `pnpm stories:check --release`. IF it reports an empty shelf, THEN the job SHALL fail, with the message the command prints, which names the shelf.
5. THE workflow SHALL NOT catch, hide or reword the failure of `pnpm stories:check --release`.
6. THE names `loadStories({ release: true })` and `pnpm stories:check --release` are fixed by the story-library spec. This spec SHALL NOT define or change them. IF that spec changes them, THEN this spec's tasks 11 and 20 change with it.

### Requirement 12: A release check a machine can run

**User Story:** As Tony, I want the release check to run before every publish, so that the things a machine can check are never forgotten.

#### Acceptance Criteria

1. THE command `pnpm release:check` SHALL run `kit/deploy/scripts/release-check.ts`, which prints one line for each of the seven items of `.kiro/steering/release-check.md`, as pass, fail or manual, with the evidence, and exits 1 if any item fails.
2. ITEM 1 (builds from a fresh clone) SHALL pass when `pnpm-lock.yaml` exists and `package.json` has the `packageManager` and `engines` fields. The real proof is the workflow itself: a clean checkout, `pnpm install --frozen-lockfile`, and the `build` job.
3. ITEM 2 (licence detected) SHALL pass when `LICENSE` exists and its text opens with the words `MIT License`.
4. ITEM 3 (`.kiro` tracked, not ignored) SHALL pass when `git ls-files .kiro` is not empty and `git check-ignore .kiro` finds nothing.
5. ITEM 4 (no secrets in history) SHALL scan the whole history with a list of patterns kept as data in `kit/deploy/src/secret-patterns.ts`, and SHALL fail with the commit and file, never the secret itself. THE size of the history SHALL NOT make it fail. IF the history is over 50 MB, THEN the result SHALL carry a warning that gives the size, and the scan SHALL still read all of it. THE `check` job SHALL fetch the full history.
6. ITEMS 5, 6 and 7 (app links work, video link is public, README numbers match) SHALL be reported as `manual`, with the reason. Item 5 can only be checked after the publish. Item 6 needs the video, which comes on Friday. Item 7 needs the README, which is stage 10. A manual item SHALL NOT fail the release check.
7. THE function `runReleaseCheck(deps)` SHALL take `deps` as `{ readFile, exists, git }`, its file reader, its file test and its git runner, so that tests use fakes.

### Requirement 13: Tests need no GitHub and no network

**User Story:** As an unattended builder, I want every test to run on a bare machine, so that the tests pass the same everywhere.

#### Acceptance Criteria

1. NO test of this spec SHALL use the network, GitHub, a browser, or a real git history. They SHALL use in-memory file maps, `FakeCacheStorage`, `FakeStorage`, a fake service worker container, a fake git runner and a fake `fetch`.
2. THE fakes SHALL live in `kit/deploy/test/fakes/` and SHALL be the only fakes for these interfaces.
3. EACH property test SHALL run at least 100 cases and carry a `// Feature: deploy-workflow, Property N: ...` tag.
4. `pnpm test` SHALL pass with the new package, with every existing test unchanged.

### Requirement 14: Stage record and limits

**User Story:** As Tony, I want a short record of what was built and what is left for me, so that Thursday morning is clear.

#### Acceptance Criteria

1. THE last task SHALL write `records/<date>-deploy-workflow.md` with the result, test counts, what was built, what Tony does next, and what is not proven.
2. THE record SHALL state plainly that the workflow was never run, because only Tony starts it, and that the worker, the artifact check and the release check are proven only by fakes and by the text check, not by a real publish. THE record SHALL list which of the three builds were Placeholders when the spec was built, and where the first run would fail if `pnpm stories:check --release` or `loadStories` was missing.
3. THE record SHALL list what Tony does: make the repository public, turn Pages on, set `origin` in `kit/deploy/site.config.json`, press "Run workflow", and compare the Version_Text on the live page with the job summary.

## Roadmap answers and the requirements that cover them

| Roadmap answer (Stage 5 and 6, Stage 6 answers) | Requirement |
| --- | --- |
| Every address works under `/tickertape/` | 3.5, 4.5, 5.7 |
| Settings are saved under each app's own name | 9.1, 9.2, 9.4 |
| The build version shows in each app | 10.5 |
| The web address lives in one setting | 4.1, 4.2 |
| Tony makes the repository public and turns Pages on; the workflow never publishes by itself | 1.6, 14.3 |
| Site at `/tickertape/`, Story dispenser at `/tickertape/stories/`, Morning Paper at `/tickertape/paper/`, folder stays `apps/brief` | 3.1, 3.2, 3.5, Introduction |
| Every address survives a refresh and a pasted link; every address is a real file | 5.1, 5.3, 5.7 |
| A `404.html` page links back to the site | 5.2, 5.4 |
| Both apps installable | 7.1 to 7.5 |
| Both apps work offline | 8.1 to 8.9 |
| Each service worker is scoped to its app's path | 8.1, 8.2, 8.6 |
| Every cache name and settings key starts with the app's name; each app clears only its own | 9.1 to 9.7 |
| One app can never serve or wipe the other's files | 8.5, 8.6, 8.9, 9.5, 9.6 |
| The site links to both apps, and each app links back | 6.1 to 6.4 |
| A publish starts only when Tony presses "Run workflow"; the agent never starts it | 1.1, 1.5 |
| It publishes only from master | 1.2, 1.3 |
| It runs `pnpm test` and the release check first; if either fails, nothing goes live | 2.1 to 2.4, 12.1 |
| The release build leaves out unreviewed stories | 11.1 to 11.3 |
| If a shelf would have no story, the publish fails with a message that names the shelf | 11.4, 11.5 |
| Every published page shows the build version, the site and the 404 page included | 10.3, 10.5, 10.8, 5.6 |
| Tony can tell at a glance whether what is live is the build just published | 10.6, 10.7, 14.3 |
