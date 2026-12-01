# Design Document

## Overview

The publish workflow is thin. The work is in the pieces it calls, which live in a new workspace package, `kit/deploy` (`@tickertape/deploy`). The workspace file `pnpm-workspace.yaml` already lists `kit/*`, so the package needs no workspace change. Apps and the site import it by package name, as an outside developer would (`.kiro/steering/structure.md`).

Everything that decides something is a plain function that takes its inputs as arguments: a file map, a cache store, a key store, a git runner, an environment. The workflow, the scripts and the apps are thin shells around those functions. That is why tests need no GitHub, no network and no browser.

```
.github/workflows/publish.yml          the workflow (text-checked, never run by the agent)
kit/deploy/
  package.json                         @tickertape/deploy, devDependency fast-check
  site.config.json                     the one web address setting
  src/
    index.ts                           exports every public function and type of every source file below, written once, in task 16.4, after the last task (16, the release check) that adds a public function
    site-setting.ts                    readSiteSetting, validation
    paths.ts                           siteBase, appBase, withBase, siteLink, appLink, siteAddress, viteSettings
    version.ts                         readBuildVersion, formatVersion, parseVersion, stampPage
    names.ts                           validateAppNames, cacheName, settingsKey, ownsCache, ownsKey, clearOwnData
    worker-core.js                     classic script, no imports: the service worker logic
    worker-core.d.ts                   types for the tests
    worker.ts                          emitWorker, workerCacheName
    register.ts                        registerWorker
    manifest.ts                        manifestFor
    page-404.ts                        render404
    artifact.ts                        assembleArtifact, checkArtifact, Artifact_Defect
    placeholder.ts                     renderPlaceholder
    release.ts                         isReleaseBuild, storiesForBuild
    guard.ts                           checkRef
    workflow-check.ts                  checkWorkflowText
    scans.ts                           scanForPublishStarts, scanForPagesEnable, scanForBannedStorageCalls, scanForNetworkUse
    release-check.ts                   runReleaseCheck
    secret-patterns.ts                 patterns as data
  scripts/
    check-ref.ts                       reads GITHUB_REF, calls checkRef
    assemble.ts                        reads the three dist folders, writes out/pages/
    check-artifact.ts                  reads out/pages/, calls checkArtifact
    release-check.ts                   real file reader and real git runner for runReleaseCheck
  test/
    fakes/                             FakeCacheStorage, FakeStorage, FakeServiceWorkerContainer, fakeGit, fakeFetch, memFiles
```

Build order: `kit/deploy` has no build step of its own, because the apps import its TypeScript source through the workspace, as the kit packages are imported today. The orchestrator runs this spec's build, and merges it, before the stage 5 app (the Morning Paper or the Story dispenser, whichever comes first), which imports `@tickertape/deploy` for `viteSettings`, `manifestFor`, `registerWorker`, `emitWorker`, `stampPage` and `storiesForBuild`. A stage 5 build that starts before `kit/deploy` is merged cannot resolve the package and must stop and say so. The same order holds in the workflow: `pnpm install --frozen-lockfile` links the workspace, and the three app builds come after it.

Root `package.json` gets three scripts, next to `sample:raster`:

```
"release:check":   "node --import ./kit/core/scripts/register.mjs kit/deploy/scripts/release-check.ts",
"deploy:assemble": "node --import ./kit/core/scripts/register.mjs kit/deploy/scripts/assemble.ts",
"deploy:check":    "node --import ./kit/core/scripts/register.mjs kit/deploy/scripts/check-artifact.ts out/pages"
```

`out/` is already ignored by git (checked in task 1).

The root `tsconfig.json` lists the folders it type-checks. Task 1 adds `kit/deploy` only if `kit` is not already covered. It is covered through `kit`, so no change is expected. The task checks.

## The setting and the paths

`kit/deploy/site.config.json`:

```json
{ "base": "/tickertape/", "origin": "" }
```

`origin` is empty until Tony sets it, for example to `https://tonybatty.github.io`. Nothing breaks while it is empty. Only features that need a full address (the Morning Paper's QR code) wait for it, through `siteAddress()` returning `null`.

`readSiteSetting(text)` returns `{ ok: true, value }` or `{ ok: false, field, message }`. The base rules: starts and ends with `/`, no `..`, no `//`, no `?` or `#`. The origin rules: empty, or `https://` plus a host, with no path.

`paths.ts` is the only code that writes an address path. A scan test (Property 4) keeps it that way.

- `siteBase()`: the setting's `base`.
- `appBase(app)`: `siteBase() + app + "/"`.
- `withBase(base, path)`: joins and refuses `..`.
- `siteLink()` and `appLink(app)`: the `href` values for the links between pages.
- `viteSettings(app, version)`: `{ base, define }`. `app` is `"site"`, `"stories"` or `"paper"`. The `define` keys are `__TICKERTAPE_VERSION__` (the Version_Text, as a JSON string) and `__TICKERTAPE_RELEASE__` (a boolean from `isReleaseBuild`).

Addresses are absolute under the base, not relative. The roadmap table says "relative paths", and what Tony needs is that nothing hard-codes the address, which one setting gives. Absolute addresses are also the only kind that work on `404.html`, which GitHub shows at any depth.

The local preview serves the same base, so a local build and the live build behave the same. This is a deliberate choice: it means `pnpm preview` finds the same files at the same addresses.

## The build version

`readBuildVersion(env, now)` is the one form of this function, everywhere. `env` is a plain object of strings and `now` is `() => Date`. It reads `TICKERTAPE_COMMIT` (40 hex) and `TICKERTAPE_COMMIT_DATE` (`YYYY-MM-DD`). With no commit it returns `{ ok: true, value: { commit: "local", date: <now() as YYYY-MM-DD in UTC> } }`, which prints as `Build local, 1 December 2026`. On bad input it returns `{ ok: false, field, message }`.

`formatVersion` gives `Build 3f9a2c1, 3 December 2026`. The commit date is the date of the commit, not the time of the run, so the same commit always gives the same text (Requirement 10.9) and a rebuild of an old commit cannot pass for a new one. The date is the commit date in UTC, so it does not move with the machine's time zone. The workflow takes it with `TZ=UTC git log -1 --format=%cd --date=format-local:%F HEAD`, which prints the committer date converted to UTC in the form `YYYY-MM-DD`. The month names are a fixed English list in the file, not `Intl`, so the text is the same on every machine.

`stampPage(html, version)` replaces every `%BUILD_VERSION%`. Each page source holds one element, `<p class="build-version" data-build-version>%BUILD_VERSION%</p>`. `parseVersion(text)` reads the Version_Text back, so that the artifact check can compare each page with `build.json`.

The workflow also prints the Version_Text to `$GITHUB_STEP_SUMMARY`. Tony presses "Run workflow", waits, opens the live page, and compares one line with one line.

## Names and ownership

Two apps share one origin. Browser storage (caches, `localStorage`, IndexedDB) is per origin, not per path. The only protection is naming, so naming is code, not habit.

- App names are `stories` and `paper`. The rule: lower-case letters only, and no name is a prefix of another (`validateAppNames`). Because a name has no `-` or `.`, the terminators `-` and `.` end the name unambiguously.
- A cache name is `<app>-<kind>-<commit7>`, such as `stories-shell-3f9a2c1`. `ownsCache(app, name)` is `name.startsWith(app + "-")`.
- A settings key is `<app>.<name>`, such as `paper.todos`. `ownsKey(app, key)` is `key.startsWith(app + ".")`.
- `clearOwnData(app, { caches, storage })` lists the names, filters by `ownsCache` and `ownsKey`, and deletes only those. It never calls a clear-everything method. A scan test keeps `localStorage.clear`, `indexedDB.deleteDatabase` and a bare `caches.delete` out of `kit/deploy/src/`.

`CacheStorageLike` is `{ keys(): Promise<string[]>, open(name): Promise<CacheLike>, delete(name): Promise<boolean> }`. `StorageLike` is `{ length, key(i), getItem, setItem, removeItem }`. The browser's own objects fit both. The fakes in `test/fakes/` implement the same shapes in memory.

## The service worker

`worker-core.js` is one classic script. It defines `createTickertapeWorker(config, scope)` and assigns it to `globalThis`. It has no imports and no build step, so it can be read as text, wrapped, and written as `sw.js`.

`emitWorker(config)` returns the text of `sw.js`: the core, then one line, `createTickertapeWorker(<config as JSON>, self);`. The app's build writes it to `<dist>/sw.js`. The `files` list is made from the built `dist/` folder (every file but `sw.js` itself), each name prefixed with the app's base.

`createTickertapeWorker` adds three listeners to `scope`.

- **install**: open `<app>-shell-<commit7>`, add every file in `config.files`, then `skipWaiting()`. If one file fails, the install fails, and the old worker stays.
- **activate**: list all cache names, delete those with `ownsCache(app, name)` that are not the current name, then `clients.claim()`. A name with another app's prefix, or no app's prefix, is left alone.
- **fetch**: parse `request.url`. Handle the request only when the method is `GET`, the origin matches `scope.location.origin`, and the parsed `pathname` starts with `config.base`. Because the URL parser has already resolved `..` and `%2e%2e`, `/tickertape/stories/../paper/x` becomes `/tickertape/paper/x` and is refused. A request that is not handled gets no `respondWith`. A handled request is answered in one of two ways. A **navigation** (`request.mode === "navigate"`, which includes `<base>index.html`) is network first: the worker asks the network, and a good answer (status 200 to 299, type `basic`) is put in the app's cache and returned. If the network fails, the worker answers from the cache with the request itself, then with the cached `<base>index.html`. This is why the first visit after a publish shows the new build version: the page is never served from the cache while the network works. Every **other file** is cache first, then network, and a good network answer is put in the cache. If both fail for a non-navigation, the worker gives a plain 504. The built files have versioned names (Vite adds a content hash), so a cached file is never the wrong one for a page the network has just served.

The worker reads and writes only the one cache it named. It never opens a cache by a name taken from a request.

`registerWorker(app, nav)` calls `nav.serviceWorker.register(appBase(app) + "sw.js", { scope: appBase(app) })`. With no `nav.serviceWorker`, it returns `{ ok: false, message }` and the app works online as normal. The worker is at `<base>sw.js`, so its default maximum scope is `<base>`, and no `Service-Worker-Allowed` header is needed. GitHub Pages cannot send custom headers anyway.

The site registers no worker. The site is a single page that must show the new build as soon as it is published. It is the one thing a stale cache would hurt most.

A known limit: a worker's scope is checked by the browser, but a page at `/tickertape/` is outside both apps' scopes, so the site never talks to a worker. Each app's worker could still be asked about a URL in the other's path by the other app's code. Requirement 8.6 handles this by path, not by who asks.

## The manifest

`manifestFor(app, { name, shortName, themeColor, backgroundColor, icons })` returns a manifest object. `id`, `start_url` and `scope` are all `appBase(app)`. `icons` must hold a 192 and a 512 entry, or the function returns a failure naming the size. Every icon `src` is checked to start with `appBase(app)`. The app's build writes the object as `manifest.webmanifest` in its own folder, and its `index.html` links it with `<link rel="manifest" href="/tickertape/stories/manifest.webmanifest">`, the address made by `withBase`.

The apps supply their own names, colours and icon files. This spec supplies no art.

## The 404 page

`render404(version)` returns one HTML string. Its styles are in a `<style>` element. It loads no script and no font. Every address in it comes from `siteLink()`. It holds the heading "We could not find that page", the numbered steps "1. Check the address for a typo. 2. Go to Tickertape and start again.", a link "Go to Tickertape" to `siteBase()`, and the `data-build-version` element. It names no error code and shows no raw error text.

It needs no relative address because GitHub Pages serves it at the address the visitor typed, whatever its depth.

## The artifact

`assembleArtifact(sources, version)` is the one form of this function, everywhere. `sources` is `{ site, stories, paper }`. Each value is a file map (path to bytes or text), or `null` when that build does not exist. `version` is a Build_Version. It returns `{ ok: true, files }` with one map for the Artifact, or `{ ok: false, source, message }`. The site's files go at the root, the stories' under `stories/`, the paper's under `paper/`, plus `404.html` (from `render404`) and `build.json`.

The Story dispenser must be publishable alone. When a source is `null`, `assembleArtifact` writes a placeholder page, from `renderPlaceholder(name, version)`, at that source's `index.html`: `index.html` for the site, `stories/index.html`, `paper/index.html`. The placeholder says "This part of Tickertape is not built yet" and links back with `siteLink()`. The site's placeholder links to both apps instead, since it is the root. Each placeholder holds the `data-build-version` element and a `data-placeholder` attribute. An app placeholder has no manifest and no `sw.js`. `checkArtifact` accepts a placeholder (see the table), so the publish goes through with only one real build.

A source map that is not `null` and has no `index.html` is a failure naming the source: that is a broken build, not a missing one. A source file whose path would land on a reserved path (`404.html`, `build.json`, or anything under another app's folder) is also a failure, so one build cannot overwrite another.

`scripts/assemble.ts` reads each `dist/` folder into a file map. Only a folder that is missing or empty becomes `null`. A folder that is not empty and has no `index.html` is a broken build: the script prints a failure that names the folder, writes nothing, and exits 1. It never turns a broken build into a placeholder, so a failed app build can never publish a placeholder over a real app. With every source read, it calls `assembleArtifact` and writes `out/pages/`. For each `null` it prints a notice that names the folder and says a placeholder was written. The only disk code in the package lives in `scripts/`.

`checkArtifact(files)` returns a list of Artifact_Defects, each `{ kind, file, detail }`. It does not stop at the first. The kinds:

| Kind | When |
| --- | --- |
| `missing-file` | `index.html` at the root, in `stories/` or in `paper/`; `404.html`; `build.json`; an app's `sw.js` or manifest. A placeholder `index.html` counts as present, and an app whose `index.html` is a placeholder is not asked for `sw.js` or a manifest |
| `missing-version` | an HTML file with no `data-build-version` element |
| `stale-token` | any file still holds `%BUILD_VERSION%` |
| `wrong-version` | a page's Version_Text is not the one in `build.json` |
| `broken-link` | an `href`, `src` or `link` address that is internal and has no file in the Artifact |
| `outside-base` | an internal address in a file that does not start with that file's own base |
| `missing-link` | the site does not link to both apps, or an app does not link to the site. The site's placeholder links to both apps, and an app's placeholder links to the site, so a placeholder passes |
| `bad-manifest` | `id`, `start_url` or `scope` is not the app's base, or an icon is missing from the Artifact |
| `bad-404` | `404.html` has a relative address, a `<script>` element, or no link to `siteBase()` |

"Internal" means an address that starts with `/`, or has no scheme. Links with a scheme (`https:`, `mailto:`) are not checked, because there is no network. An address with a `?` or `#` is checked without them. An address that ends in `/` resolves to the `index.html` in that folder.

The link finder is a small regex over `href="..."`, `src="..."` and `<link ... href>` attributes. The apps and the site are built by Vite, whose HTML output is regular. If a page uses another quoting style, the check reports it as `broken-link` and does not skip it silently.

## The release check

`runReleaseCheck(deps)` is the one form of this function, everywhere. `deps` is `{ readFile, exists, git }`. It returns seven results, `{ item, status: "pass" | "fail" | "manual", evidence, warnings }`, where `warnings` is a list of strings, empty for most items. `git` is `(args: string[]) => { code, stdout }`. The real runner in `scripts/release-check.ts` calls `git` with `execFileSync` and an argument array, never a shell string.

| Item | Check | Status |
| --- | --- | --- |
| 1 Builds from a fresh clone | `pnpm-lock.yaml` exists; `package.json` has `packageManager` and `engines` | pass or fail. The workflow's clean checkout and frozen install is the real proof |
| 2 Licence detected | `LICENSE` exists and opens with `MIT License` | pass or fail |
| 3 `.kiro` tracked and not ignored | `git ls-files .kiro` has output; `git check-ignore .kiro` has none | pass or fail |
| 4 No secrets in history | `git log --all -p` scanned against `SECRET_PATTERNS` | pass or fail. Evidence names commit and file, never the value |
| 5 App links work | needs a live site | manual |
| 6 Video link public | needs the video | manual |
| 7 README numbers match | needs the README | manual |

Items 5 to 7 are manual because they cannot be known before a publish. This is a choice made by this spec, and Tony can change it. The honest alternative, failing on them, would mean the workflow could never pass.

The history scan reads the whole of `git log --all -p`, never a part of it. Size never fails the item. If the history is over 50 MB, the result carries a warning that gives the size ("History is 73 MB. The scan reads all of it and may be slow.") and the scan still runs to the end. Only a secret found makes item 4 fail. The patterns are data: AWS access key ids, private key headers, GitHub tokens (`ghp_`, `github_pat_`), and generic `api_key`/`secret` assignments with a long value. The history may hold test fixtures that look like secrets. The patterns are tight to limit that, and an allow list in the same file names any known false hit by commit and file, with a reason.

## The workflow

`.github/workflows/publish.yml`, in outline. The agent writes this file and never runs it.

```yaml
name: Publish

on:
  workflow_dispatch:

concurrency:
  group: pages
  cancel-in-progress: false

jobs:
  check:
    if: github.repository == 'tonybatty/tickertape'
    runs-on: ubuntu-latest
    permissions:
      contents: read
    steps:
      - name: Only master is published
        run: |
          if [ "$GITHUB_REF" != "refs/heads/master" ]; then
            echo "Cannot publish $GITHUB_REF. Only refs/heads/master is published. Run the workflow from master."
            exit 1
          fi
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - run: pnpm test
      - run: pnpm release:check
      - run: pnpm stories:check --release

  build:
    if: github.repository == 'tonybatty/tickertape'
    needs: check
    runs-on: ubuntu-latest
    permissions:
      contents: read
    env:
      TICKERTAPE_RELEASE: "1"
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - name: Work out the build version
        run: |
          echo "TICKERTAPE_COMMIT=$GITHUB_SHA" >> "$GITHUB_ENV"
          echo "TICKERTAPE_COMMIT_DATE=$(TZ=UTC git log -1 --format=%cd --date=format-local:%F HEAD)" >> "$GITHUB_ENV"
      # --if-present: a package with no build script is skipped, and
      # assemble.ts puts a placeholder page where its build would be.
      - run: pnpm --filter ./site --if-present build
      - run: pnpm --filter ./apps/stories --if-present build
      - run: pnpm --filter ./apps/brief --if-present build
      - run: pnpm deploy:assemble
      - run: pnpm deploy:check
      - name: Show the build version
        run: echo "Published $(node -e 'console.log(require("./out/pages/build.json").text)')" >> "$GITHUB_STEP_SUMMARY"
      - uses: actions/upload-pages-artifact@v3
        with:
          path: out/pages

  deploy:
    if: github.repository == 'tonybatty/tickertape'
    needs: build
    runs-on: ubuntu-latest
    permissions:
      pages: write
      id-token: write
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

The ref guard step is first so that a wrong ref fails before the checkout. It is a shell step, not the TypeScript `checkRef`, because nothing is installed yet. `checkRef` holds the same rule as tested code, and `scripts/check-ref.ts` is available for the `build` job to repeat the check after install if a later change wants it. The text check makes sure the shell step compares against the same string, `refs/heads/master`.

Facts that rest on the other specs, and that the builder checks in the tree in task 20.1:

- `pnpm stories:check --release` exists and `story-library` exports `loadStories`. Both are made by the story-library spec. If either is missing when task 20 runs, the workflow is written anyway, with the step as given. The stage record says that the first run would fail at that step, and why. The builder never changes the story library, and never leaves the step out.
- The `build` script of `site`, `apps/stories` and `apps/brief` may not exist. The workflow does not depend on it: `--if-present` skips a package with no build script, and `assemble.ts` writes a placeholder page for each missing build (Requirement 3.3). The Story dispenser can therefore be published alone. The stage record lists which of the three were placeholders when the spec was built.
- `git log -1` in the `build` job needs the `.git` folder, which the default shallow checkout holds for HEAD.

`checkWorkflowText(text)` works line by line, with no YAML library, so that the tests need no new dependency. It finds the top-level keys by their indent. The violations it names: `extra-trigger`, `missing-dispatch`, `no-ref-guard`, `no-repo-guard`, `broken-chain`, `missing-step`, `step-order`, `continue-on-error`, `always-or-failure`, `wrong-permissions`, `no-environment`, `no-concurrency`, `deploys-other-artifact`, `no-release-flag` (the `build` job does not set `TICKERTAPE_RELEASE: "1"`), `no-version-summary` (the `build` job does not write the Version_Text to `$GITHUB_STEP_SUMMARY`).

`scanForPublishStarts(files)` searches given text files for `gh workflow run`, `gh workflow dispatch`, `gh api` followed by `dispatches` or `workflows`, `actions/workflows/.*dispatches`, and a `curl` to the same address. The test runs it on the real `package.json` scripts, `.github/**` and `kit/deploy/**` (excluding its own test fixtures, which are built from string pieces so they do not match).

## Error handling

- A function that can fail on bad input returns `{ ok: false, field, message }`, in the shape of `validateProfile` in the kit. Only scripts exit with a code, and only after printing the message.
- Scripts print the plain message and the next step, and never a stack trace. Exit code 1 on failure.
- The workflow shows the message of the failing step as it is. It does not reword it (Requirement 11.5).

## Testing strategy

Tests use vitest and fast-check, with at least 100 runs per property. Each property is named after its test and tagged `// Feature: deploy-workflow, Property N: ...`. Example tests cover the fixed cases (the real workflow file, the real site setting, known version texts).

Fakes, in `kit/deploy/test/fakes/`:

- `FakeCacheStorage`, `FakeCache`: in-memory, with a log of every `open`, `delete`, `put`, `match`.
- `FakeStorage`: in-memory `localStorage`.
- `FakeServiceWorkerContainer`: records `register(url, options)`.
- `fakeWorkerScope(origin)`: collects `addEventListener` handlers, lets a test fire `install`, `activate` and `fetch` events, and records `respondWith` and `waitUntil`.
- `fakeFetch(routes)`: answers from a table, or fails.
- `fakeGit(table)`: answers `git` calls from a table.
- `memFiles(obj)`: a file map.

To run the worker core, a test reads `worker-core.js` as text and runs it with `node:vm` in a fresh context that has only `globalThis`, so the test proves the file has no hidden imports.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system. Each one below names the requirement it checks.*

### Property 1: Only a manual trigger

For the real `publish.yml`, `checkWorkflowText` returns no violation. For any text made by adding one of `push`, `pull_request`, `schedule`, `workflow_run`, `release` or `repository_dispatch` under `on:`, it returns `extra-trigger`. For a text with `workflow_dispatch` removed it returns `missing-dispatch`.

**Validates: Requirements 1.1, 2.8**

### Property 2: Only master passes the guard

For all strings `ref`, `checkRef(ref)` is ok if and only if `ref === "refs/heads/master"`. This includes `refs/heads/master2`, `refs/heads/Master`, `refs/tags/master`, `refs/heads/master/x`, the empty string and strings with whitespace.

**Validates: Requirements 1.2, 1.3**

### Property 3: Nothing goes live if a check fails

For the real workflow and for texts made by breaking it one way at a time (removing `needs`, removing the test step, removing the release step, removing the stories step, swapping the order of the steps, adding `continue-on-error`, adding `if: always()`, giving `build` the `pages: write` permission, removing the repository guard, changing the guarded ref, making `deploy` download or deploy anything but the artifact `build` uploaded, giving the build a second upload step, removing `TICKERTAPE_RELEASE: "1"` from the `build` job, removing the step that writes the Version_Text to `$GITHUB_STEP_SUMMARY`), `checkWorkflowText` returns exactly the matching violation (`deploys-other-artifact` for the two upload breaks, `no-release-flag` for the missing release flag, `no-version-summary` for the missing summary line), and returns none for the unbroken text.

**Validates: Requirements 1.4, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 3.4, 10.7, 11.1, 11.4**

### Property 4: The address is made in one place

For all valid Site_Settings, apps and relative paths without `..`: `appBase(app)` starts with `siteBase()`, starts and ends with `/`, and the three bases (site, stories, paper) are different, and neither app base contains the other. `withBase(base, path)` starts with `base`. For any path with a `..` segment, `withBase` fails. A scan of the repository's source files finds `/tickertape/` as a string only in the allowed places.

**Validates: Requirements 4.1, 4.2, 4.5, 4.6**

### Property 5: A bad setting is refused

For all settings whose `base` breaks one rule (no leading `/`, no trailing `/`, `..`, `//`, `?`, `#`) or whose `origin` is not empty or `https://host`, `readSiteSetting` returns a failure whose `field` names the broken one. For all valid settings it returns the value unchanged. `siteAddress()` is `null` if and only if `origin` is empty.

**Validates: Requirements 4.3, 4.4, 4.7**

### Property 6: The version text carries the commit and the date

For all 40-character hex commits and real dates, `formatVersion` holds the first seven characters of the commit and the day, month name and year of the date, and `parseVersion(formatVersion(v))` gives back the first seven characters and the date. The same input always gives the same text. For all strings that are not 40 hex characters, or dates that do not exist (such as `2026-02-30`), `readBuildVersion` fails and names the variable.

**Validates: Requirements 10.1, 10.2, 10.3, 10.9**

### Property 7: Every page is stamped

For all HTML strings with one or more Version_Tokens, `stampPage` leaves no token and shows the Version_Text where each token was, and leaves every other character as it was. For HTML with no token, it fails. For an assembled Artifact, every HTML file has a `data-build-version` element, including `404.html`.

**Validates: Requirements 5.6, 10.4, 10.5**

### Property 8: Ownership never overlaps

For all pairs of different valid app names, and all strings `s`, `ownsCache(a, s)` and `ownsCache(b, s)` are never both true, and `ownsKey(a, s)` and `ownsKey(b, s)` are never both true. For all names made by `cacheName` and `settingsKey`, the owner test is true for the maker and false for every other app. `validateAppNames` fails for any list where one name is a prefix of another, or a name has a character other than a lower-case letter.

**Validates: Requirements 9.1, 9.2, 9.3, 9.4, 9.5**

### Property 9: Each app clears only its own

For all random sets of cache names and settings keys (made from the prefixes of both apps, plus foreign names, plus near misses such as `stories` with no dash, `storiesx-a`, `Stories-a`), after `clearOwnData(app, env)` the remaining caches and keys are exactly those that the app does not own, in their original order, and every one of them is untouched. The fake's log shows no call that names a store the app does not own. A scan of `kit/deploy/src/` finds no `localStorage.clear`, `indexedDB.deleteDatabase` or unscoped `caches.delete`.

**Validates: Requirements 8.9, 9.6, 9.7**

### Property 10: The worker handles only its own path

For all request URLs, made from random origins and random paths, with and without `..`, `%2e%2e`, doubled slashes, a query, a fragment, the other app's base, a path that merely starts with the same letters (`/tickertape/stories-x/`), and the site root: the worker of an app calls `respondWith` if and only if the method is `GET`, the origin is its own, and the parsed `pathname` starts with its base. The worker of `stories` never handles a URL under `/tickertape/paper/`, and the worker of `paper` never handles a URL under `/tickertape/stories/`.

**Validates: Requirements 8.1, 8.6**

### Property 11: A worker upgrade keeps other apps' caches

For all sets of cache names, and all current versions, after `activate` the caches left are exactly: every cache the app does not own, and the one current cache of the app. The app's older caches are gone. The fake's log shows `delete` called only with owned names.

**Validates: Requirements 8.4, 8.5, 8.9**

### Property 12: Offline answers come from the app's own cache

For a worker that has installed and a network that fails: a handled navigation gets the cached copy of that page if there is one, otherwise the cached `<base>index.html`; a handled request for a cached file gets the cached file; and a handled request for an uncached file gets a 504. For a network that works, the response is stored in the app's one cache only if its status is 200 to 299 and its type is `basic`. After any sequence of requests, the fake cache storage holds only caches that the app owns, and has opened no other.

**Validates: Requirements 8.4, 8.7, 8.8, 8.9**

### Property 13: The worker file is self-contained

`emitWorker(config)` for all valid configs gives text that runs in a `node:vm` context with only `globalThis` and `self`, adds `install`, `activate` and `fetch` listeners, and holds no `import` or `require`. The config in the text is the config given, unchanged.

**Validates: Requirements 8.2, 8.3**

### Property 14: A manifest is scoped to its app

For all apps and for all icon sets that include 192 and 512 entries under the app's base, `manifestFor` returns `id`, `start_url` and `scope` equal to `appBase(app)`. For an icon set missing either size, or with an icon outside the base, it fails and names the size or the icon. `checkArtifact` reports `bad-manifest` for each of these faults put into an assembled Artifact.

**Validates: Requirements 7.1, 7.2, 7.3, 7.5**

### Property 15: The registration uses the app's scope

For all apps, `registerWorker(app, nav)` makes one call to `register`, with the url `appBase(app) + "sw.js"` and the scope `appBase(app)`. With no `serviceWorker` it returns a failure and does not throw.

**Validates: Requirements 8.1**

### Property 16: The checker finds each fault, and only that fault

For a clean assembled Artifact, `checkArtifact` returns an empty list. It also returns an empty list for an Artifact assembled with any one, any two, or all three sources `null` (placeholders). For each fault put in alone (a missing `index.html`, a missing `404.html`, a missing `build.json`, a page with no version element, a page with a stale token, a page with a different version, a link to a file that is not there, an address outside the base, the site with no link to an app, an app with no link back, a bad manifest, a `404.html` with a relative address or a script), it returns a defect of exactly that kind and for that file, and no other kind. With several faults put in together it returns all of them.

**Validates: Requirements 3.3, 3.6, 5.1, 5.2, 5.4, 5.7, 5.8, 6.4, 7.5, 10.8**

### Property 17: Assembly puts each build in its own folder

For all three file maps with an `index.html` each, `assembleArtifact` puts every site file at the root and every other file under its own folder, loses no file, and invents none apart from `404.html` and `build.json`. For each source that is `null`, it writes a placeholder at that source's `index.html` and nothing else under that folder, and still returns `ok`. A source map that is not `null` and has no `index.html`, or a file that would land on another build's path or a reserved path, makes it fail and name the source.

**Validates: Requirements 3.2, 3.3, 3.5, 3.6**

### Property 18: The 404 page and the placeholder stand alone

`render404(version)` holds no relative address, no `<script>`, no external stylesheet, one link to `siteBase()`, and one `data-build-version` element with the Version_Text. It holds none of the words `error`, `undefined` or `null`. `renderPlaceholder(name, version)` for `site`, `stories` and `paper` holds the same: no relative address, no `<script>`, one `data-build-version` element, and the attribute `data-placeholder`. The words "not built yet" appear in it. An app's placeholder links to `siteLink()`. The site's placeholder links to `appLink("stories")` and `appLink("paper")`.

**Validates: Requirements 3.3, 5.4, 5.5, 5.6**

### Property 19: Only a release build is a release build

For all environments, `isReleaseBuild(env)` is true if and only if `TICKERTAPE_RELEASE` is exactly the string `1`. `storiesForBuild(env, loadStories)` calls the fake `loadStories` once, with `{ release: true }` when it is, and `{ release: false }` otherwise, and returns what the fake returned. `viteSettings` carries the same flag in its `define`.

**Validates: Requirements 11.1, 11.2, 11.3**

### Property 20: The release check names what failed

For a fake tree where everything is right, items 1 to 4 pass, items 5 to 7 are `manual`, and the check passes. A fake history over 50 MB with no secret still passes item 4, with a warning that gives its size, and the whole history was read. For each of: no lock file, no `packageManager`, no `LICENSE`, a licence that is not MIT, an empty `git ls-files .kiro`, an ignored `.kiro`, a planted secret in a fake history, exactly that item is `fail` and the others are as before. The evidence for the secret names the commit and file, and does not hold the secret. A manual item never makes the check fail.

**Validates: Requirements 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7**

### Property 21: Nothing in the tree starts the workflow or turns Pages on

`scanForPublishStarts` finds every one of a table of starting commands (`gh workflow run publish.yml`, `gh  workflow  run`, `gh workflow dispatch`, `gh api repos/x/y/actions/workflows/publish.yml/dispatches`, `curl -X POST .../dispatches`), however the spaces and the quotes are set, and finds none in the real `package.json` scripts, in `.github/`, or in `kit/deploy/`. `scanForPagesEnable` finds `actions/configure-pages` and the word `enablement` in a table of workflow texts, and finds neither in `.github/`.

**Validates: Requirements 1.5, 1.6**

### Property 22: No test needs the network

A scan of `kit/deploy/test/` and `kit/deploy/src/` finds no import of `node:http`, `node:https`, `node:net`, and no use of the global `fetch` outside `worker-core.js` (where `fetch` is the worker's own, replaced by `fakeFetch` in tests).

**Validates: Requirements 13.1, 13.2**

### Property 23: A navigation shows the new build first

For a worker whose cache holds an old `<base>index.html` and a network that answers a navigation with a new page, the answer is the new page, and the cache then holds the new page. For a handled non-navigation request whose file is in the cache, the answer is the cached file and the fake network is not called. The order of calls in the fake's log is network before cache for a navigation, and cache before network for any other file.

**Validates: Requirements 8.7**
