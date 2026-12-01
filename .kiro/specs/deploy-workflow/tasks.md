# Implementation Plan: Deploy Workflow

## Overview

All shared code goes in a new package, `kit/deploy/` (`@tickertape/deploy`), with sources in `kit/deploy/src/`, scripts in `kit/deploy/scripts/`, tests in `kit/deploy/test/` and fakes in `kit/deploy/test/fakes/`. The spec also adds three scripts to the root `package.json` (tasks 17 to 19) and one workflow file, `.github/workflows/publish.yml` (task 20). It changes no existing source. The kit, the story library, the site and the apps stay as they are.

**The agent never starts the publish workflow.** Not in this build, not in any later one. No task runs `gh workflow run`, `gh api`, or any other call that starts it. Only Tony starts it, by pressing "Run workflow" on GitHub. Task 20 writes the file and reads it as text. It never runs it. Pushing a branch or master cannot start it either, because `workflow_dispatch` is its only trigger. `.kiro/steering/unattended.md` says the same.

The apps and the site do not exist yet, and the story library is written in parallel. This spec therefore builds what they will use, and proves it with fakes. Two names are fixed by the story-library spec and used here as given: `loadStories({ release: true })` from `@tickertape/story-library`, and `pnpm stories:check --release`. The signatures used in every task are `assembleArtifact(sources, version)` with `sources` as `{ site, stories, paper }` (each a file map or `null`), `readBuildVersion(env, now)` with `now` as `() => Date`, and `runReleaseCheck(deps)` with `deps` as `{ readFile, exists, git }`.

**Build order.** `kit/deploy` (`@tickertape/deploy`) is built, and merged, before the stage 5 app, which imports it. The orchestrator runs this spec's build first. If the stage 5 app is built before `kit/deploy` is merged, it cannot resolve the package and must stop and say so.

Order of work: scaffold and fakes, then the independent pieces (setting and paths, version, names, release mode, guard, workflow check, scans, release check), then the worker, the manifest, the registration, the 404 page and the placeholder page, then the artifact, then the three scripts, the workflow file, and a record. Tasks 3, 4, 5, 11, 13, 14, 15 and 16 do not depend on each other, so each is its own task.

Tests use vitest and fast-check, with at least 100 runs per property and a `// Feature: deploy-workflow, Property N: ...` tag on each. A test named after its property says so in its name.

Every test task is required. Within each task the test sub-tasks come first. Nothing is marked optional.

Tests never use the network, GitHub, a browser or a real git history. Fakes only.

Run `pnpm test` from the repo root for every checkpoint.

## Tasks

- [ ] 1. Scaffold the package
  - [ ] 1.1 Create the package
    - Create `kit/deploy/package.json`: name `@tickertape/deploy`, `version` `0.0.0`, `private` true, `type` `module`, `license` `MIT`, and `devDependencies` of `fast-check` at the same version as `kit/core/package.json` and `@types/node` at the same version
    - Create `kit/deploy/src/index.ts` with no exports yet, and `kit/deploy/site.config.json` with `{ "base": "/tickertape/", "origin": "" }`
    - Run `pnpm install --offline` to update `pnpm-lock.yaml`. If that fails because a package is not in the store, run `pnpm install`. Then run `pnpm install --frozen-lockfile` and check that it passes. Commit the lock file with the package
    - Check that `kit` is covered by the `include` list of `tsconfig.json` and that `out/` is ignored by `.gitignore`. Change neither unless a check fails
    - Run `pnpm test` and check that every existing test passes unchanged
    - _Requirements: 13.4_

- [ ] 2. Write the fakes
  - [ ] 2.1 Write the tests of the fakes
    - File: `kit/deploy/test/fakes/fakes.unit.test.ts`: `FakeCacheStorage` opens, puts, matches, lists and deletes, and its log records each call; `FakeStorage` keeps `length`, `key(i)` in insertion order, and removes keys; `fakeWorkerScope` fires `install`, `activate` and `fetch` handlers and records `waitUntil`, `respondWith`, `skipWaiting` and `clients.claim`; `fakeFetch` answers from a table and rejects for an unknown address; `fakeGit` answers from a table and returns code 1 for an unknown call; `memFiles` reads and lists paths
    - _Requirements: 13.1, 13.2_

  - [ ] 2.2 Write the fakes
    - Files in `kit/deploy/test/fakes/`: `cache.ts` (`FakeCacheStorage`, `FakeCache`), `storage.ts` (`FakeStorage`), `container.ts` (`FakeServiceWorkerContainer`), `scope.ts` (`fakeWorkerScope`), `fetch.ts` (`fakeFetch`), `git.ts` (`fakeGit`), `files.ts` (`memFiles`), and `index.ts` exporting all
    - The shapes follow `CacheStorageLike`, `CacheLike` and `StorageLike` from the design. Put these three interfaces in `kit/deploy/src/types.ts`
    - _Requirements: 13.1, 13.2_

- [ ] 3. Build the setting and the paths
  - [ ] 3.1 Write the tests
    - File: `kit/deploy/test/paths.property.test.ts`: **Property 4: The address is made in one place. Validates: Requirements 4.1, 4.2, 4.5, 4.6**. Include the scan: walk the repository's tracked source files (`git ls-files` is not used; walk `kit/`, `apps/`, `site/` and `story-library/`, skipping `node_modules`, `dist`, `test` folders, `*.md`, `site.config.json`) and check that `/tickertape/` appears only in `kit/deploy/src/paths.ts` if at all
    - File: `kit/deploy/test/site-setting.property.test.ts`: **Property 5: A bad setting is refused. Validates: Requirements 4.3, 4.4, 4.7**
    - File: `kit/deploy/test/paths.unit.test.ts`: the real `site.config.json` is valid; `siteBase()` is `/tickertape/`; `appBase("stories")` is `/tickertape/stories/`; `appBase("paper")` is `/tickertape/paper/`; `siteLink()` is `/tickertape/`; `appLink("paper")` is `/tickertape/paper/`; `siteAddress()` is `null` with the real empty `origin`; `viteSettings("stories", v).base` is `/tickertape/stories/`; `viteSettings("site", v).base` is `/tickertape/`
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 6.3_

  - [ ] 3.2 Write the code
    - Files: `kit/deploy/src/site-setting.ts` (`readSiteSetting`) and `kit/deploy/src/paths.ts` (`siteBase`, `appBase`, `withBase`, `siteLink`, `appLink`, `siteAddress`, `viteSettings`). The setting is read once from `site.config.json` with an import assertion or `readFileSync`. Whichever is used, the functions that take a setting as an argument stay pure, and the test passes settings in
    - `viteSettings` takes the Build_Version text and the flag as arguments. It does not read the environment itself
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 6.3_

- [ ] 4. Build the version stamp
  - [ ] 4.1 Write the tests
    - File: `kit/deploy/test/version.property.test.ts`: **Property 6: The version text carries the commit and the date. Validates: Requirements 10.1, 10.2, 10.3, 10.9**, and **Property 7 (part 1): Every page is stamped. Validates: Requirements 10.4**, for `stampPage`
    - File: `kit/deploy/test/version.unit.test.ts`: `formatVersion` of commit `3f9a2c1` followed by 33 zeros and `2026-12-03` is `Build 3f9a2c1, 3 December 2026`; `2026-12-10` gives `10 December 2026`; a missing `TICKERTAPE_COMMIT` gives `Build local, 1 December 2026` for a fixed `now`; `2026-02-30` fails and names `TICKERTAPE_COMMIT_DATE`; a 39-character commit fails and names `TICKERTAPE_COMMIT`; upper-case hex is refused
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.9_

  - [ ] 4.2 Write the code
    - File: `kit/deploy/src/version.ts`: `readBuildVersion(env, now)`, `formatVersion`, `parseVersion`, `stampPage`, `VERSION_TOKEN`. The month names are a fixed English list in the file
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.9_

- [ ] 5. Build the names and the clearing
  - [ ] 5.1 Write the tests
    - File: `kit/deploy/test/names.property.test.ts`: **Property 8: Ownership never overlaps. Validates: Requirements 9.1, 9.2, 9.3, 9.4, 9.5**, and **Property 9 (part 1): Each app clears only its own. Validates: Requirements 9.6**, using `FakeCacheStorage` and `FakeStorage`
    - File: `kit/deploy/test/names.unit.test.ts`: `cacheName("stories", "shell", "3f9a2c1")` is `stories-shell-3f9a2c1`; `settingsKey("paper", "todos")` is `paper.todos`; `validateAppNames(["stories", "paper"])` is ok; `["story", "stories"]` fails (prefix); `["Stories"]` and `["my-app"]` fail; a cache called `stories` (no dash) and one called `storiesx-a` are not owned by `stories`
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6_

  - [ ] 5.2 Write the code
    - File: `kit/deploy/src/names.ts`: `APP_NAMES`, `validateAppNames`, `cacheName`, `settingsKey`, `ownsCache`, `ownsKey`, `clearOwnData`. Types `CacheStorageLike` and `StorageLike` come from `types.ts`
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6_

- [ ] 6. Build the service worker
  - [ ] 6.1 Write the tests
    - File: `kit/deploy/test/worker.scope.property.test.ts`: **Property 10: The worker handles only its own path. Validates: Requirements 8.1, 8.6**
    - File: `kit/deploy/test/worker.cache.property.test.ts`: **Property 11: A worker upgrade keeps other apps' caches. Validates: Requirements 8.4, 8.5, 8.9**, and **Property 12: Offline answers come from the app's own cache. Validates: Requirements 8.4, 8.7, 8.8, 8.9**
    - File: `kit/deploy/test/worker.emit.property.test.ts`: **Property 13: The worker file is self-contained. Validates: Requirements 8.2, 8.3**. Load the emitted text with `node:vm` in a context that has only `self`, `globalThis` and the fakes
    - File: `kit/deploy/test/worker.fetch.property.test.ts`: **Property 23: A navigation shows the new build first. Validates: Requirements 8.7**
    - File: `kit/deploy/test/worker.unit.test.ts`: install stores exactly `config.files` in `stories-shell-3f9a2c1` and calls `skipWaiting`; a failed `add` fails the install; activate with caches `stories-shell-old`, `paper-shell-1111111`, `random` leaves `paper-shell-1111111`, `random` and the current cache; a `POST` is not handled; a `chrome-extension:` URL is not handled; a navigation with a working network gets the network's page even when the cache holds an older one, and the cache then holds the new one; a navigation with a failing network gets the cached copy of that page, or else `/tickertape/stories/index.html`; a non-navigation file in the cache is answered from the cache and the network is not called; a failing request for `/tickertape/stories/x.js` not in the cache gets a 504; a 404 answer from the network is not stored; a `/tickertape/stories/../paper/index.html` request is not handled
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 8.8, 8.9_

  - [ ] 6.2 Write the code
    - File: `kit/deploy/src/worker-core.js`: one classic script with no imports. It defines `createTickertapeWorker(config, scope)` and sets `globalThis.createTickertapeWorker`. It has the three listeners and the rules in the design: navigations network first, every other file cache first. Add `// @ts-check` and JSDoc types
    - File: `kit/deploy/src/worker-core.d.ts`: the types of `createTickertapeWorker` and `WorkerConfig`
    - File: `kit/deploy/src/worker.ts`: `emitWorker(config)` (reads `worker-core.js` as text with `readFileSync`, adds the one call line) and `workerCacheName(config)`
    - The worker core repeats the rule `name.startsWith(app + "-")`. It cannot import `names.ts`. Add one test in `worker.unit.test.ts` that the worker core and `ownsCache` agree on 200 random names
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 8.8, 8.9_

- [ ] 7. Build the manifest
  - [ ] 7.1 Write the tests
    - File: `kit/deploy/test/manifest.property.test.ts`: **Property 14 (part 1): A manifest is scoped to its app. Validates: Requirements 7.1, 7.2, 7.3**
    - File: `kit/deploy/test/manifest.unit.test.ts`: `manifestFor("stories", ...)` has `display` `standalone`; icons without a 512 fail and name `512`; an icon at `/other/icon.png` fails
    - _Requirements: 7.1, 7.2, 7.3_

  - [ ] 7.2 Write the code
    - File: `kit/deploy/src/manifest.ts` (`manifestFor`)
    - _Requirements: 7.1, 7.2, 7.3_

- [ ] 8. Build the worker registration
  - [ ] 8.1 Write the tests
    - File: `kit/deploy/test/register.property.test.ts`: **Property 15: The registration uses the app's scope. Validates: Requirements 8.1**
    - File: `kit/deploy/test/register.unit.test.ts`: `registerWorker("paper", {})` returns a failure and does not throw; `registerWorker("stories", fakeContainer)` records one `register` call with `/tickertape/stories/sw.js` and the scope `/tickertape/stories/`
    - _Requirements: 8.1_

  - [ ] 8.2 Write the code
    - File: `kit/deploy/src/register.ts` (`registerWorker`)
    - _Requirements: 8.1_

- [ ] 9. Build the 404 page
  - [ ] 9.1 Write the tests
    - File: `kit/deploy/test/page-404.property.test.ts`: **Property 18 (part 1): The 404 page stands alone. Validates: Requirements 5.4, 5.5, 5.6**
    - File: `kit/deploy/test/page-404.unit.test.ts`: the page has the words "Go to Tickertape", numbered steps, no exclamation mark, no em dash, and the Version_Text of a fixed version
    - _Requirements: 5.4, 5.5, 5.6_

  - [ ] 9.2 Write the code
    - File: `kit/deploy/src/page-404.ts` (`render404`). Write the words in British English, short sentences, as `.kiro/steering/writing-style.md` asks
    - _Requirements: 5.4, 5.5, 5.6_

- [ ] 10. Build the placeholder page
  - [ ] 10.1 Write the tests
    - File: `kit/deploy/test/placeholder.property.test.ts`: **Property 18 (part 2): The placeholder stands alone. Validates: Requirements 3.3, 5.6**
    - File: `kit/deploy/test/placeholder.unit.test.ts`: the placeholder for `stories` holds the words "not built yet", a link to `/tickertape/`, `data-placeholder` and the Version_Text. The placeholder for `site` links to `/tickertape/stories/` and `/tickertape/paper/`
    - _Requirements: 3.3, 5.6_

  - [ ] 10.2 Write the code
    - File: `kit/deploy/src/placeholder.ts` (`renderPlaceholder(name, version)`, where `name` is `site`, `stories` or `paper`). Write the words in British English, short sentences, as `.kiro/steering/writing-style.md` asks
    - _Requirements: 3.3, 5.6_

- [ ] 11. Build the release mode
  - [ ] 11.1 Write the tests
    - File: `kit/deploy/test/release.property.test.ts`: **Property 19: Only a release build is a release build. Validates: Requirements 11.1, 11.2, 11.3**. The fake `loadStories` records its argument and returns a fixed list
    - File: `kit/deploy/test/release.unit.test.ts`: the values `1`, `0`, `true`, ``, ` 1` and an unset variable: only `1` is a release build
    - _Requirements: 11.2, 11.3_

  - [ ] 11.2 Write the code
    - File: `kit/deploy/src/release.ts`: `isReleaseBuild`, `storiesForBuild`. `loadStories` is a type parameter, `(options: { release: boolean }) => T`, so this package does not import `@tickertape/story-library`
    - _Requirements: 11.2, 11.3, 11.6_

- [ ] 12. Build the artifact assembly and check
  - [ ] 12.1 Write the tests
    - File: `kit/deploy/test/artifact.assemble.property.test.ts`: **Property 17: Assembly puts each build in its own folder. Validates: Requirements 3.2, 3.3, 3.5, 3.6**. Include the cases with one, two and three sources `null`
    - File: `kit/deploy/test/artifact.check.property.test.ts`: **Property 16: The checker finds each fault, and only that fault. Validates: Requirements 3.3, 3.6, 5.1, 5.2, 5.4, 5.7, 5.8, 6.4, 7.5, 10.8**, **Property 7 (part 2): Every page is stamped. Validates: Requirements 5.6, 10.5**, and **Property 14 (part 2): A manifest is scoped to its app. Validates: Requirements 7.5**. Build the clean artifact from a small fake site, a fake stories app and a fake paper app, written in the test folder as `fixtures.ts`
    - File: `kit/deploy/test/artifact.unit.test.ts`: the clean fixture has no defect; the fixture with `stories` as the only real build (site and paper `null`) has a placeholder at `index.html` and `paper/index.html` and no defect, and `checkArtifact` asks for no `sw.js` or manifest for `paper`; a source that is not `null` and has no `index.html` fails and names the source; `build.json` holds `commit`, `date` and `text`; an address that ends in `/` resolves to its `index.html`; an address with `?x=1#y` is checked without them; an address with `https:` is not checked; a link written in single quotes is reported as `broken-link`, not skipped
    - _Requirements: 3.2, 3.3, 3.5, 3.6, 5.1, 5.2, 5.4, 5.6, 5.7, 5.8, 6.1, 6.2, 6.4, 7.4, 7.5, 10.5, 10.6, 10.8_

  - [ ] 12.2 Write the code
    - File: `kit/deploy/src/artifact.ts`: `assembleArtifact(sources, version)`, `checkArtifact`, `ArtifactDefect`, `findAddresses`. A `null` source gets `renderPlaceholder` at its `index.html`. `checkArtifact` treats a page with `data-placeholder` as in the design table
    - _Requirements: 3.2, 3.3, 3.5, 3.6, 5.1, 5.2, 5.4, 5.7, 5.8, 6.4, 7.4, 7.5, 10.5, 10.6, 10.8_

- [ ] 13. Build the ref guard
  - [ ] 13.1 Write the tests
    - File: `kit/deploy/test/guard.property.test.ts`: **Property 2: Only master passes the guard. Validates: Requirements 1.2, 1.3**
    - _Requirements: 1.2, 1.3_

  - [ ] 13.2 Write the code
    - Files: `kit/deploy/src/guard.ts` (`checkRef`) and `kit/deploy/scripts/check-ref.ts` (reads `GITHUB_REF`, calls `checkRef`, prints the message and exits 1 on failure)
    - _Requirements: 1.2, 1.3_

- [ ] 14. Build the workflow check
  - [ ] 14.1 Write the tests
    - File: `kit/deploy/test/workflow.property.test.ts`: **Property 1: Only a manual trigger. Validates: Requirements 1.1, 2.8**, and **Property 3: Nothing goes live if a check fails. Validates: Requirements 1.4, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 3.4, 10.7, 11.1, 11.4**. Break a good fixture text one way at a time, including the `deploys-other-artifact` breaks, a break that removes `TICKERTAPE_RELEASE: "1"` from the `build` job (expects `no-release-flag`), and a break that removes the step that writes the Version_Text to `$GITHUB_STEP_SUMMARY` (expects `no-version-summary`). Keep the good fixture in `kit/deploy/test/fixtures/publish.good.yml`, a copy of the outline in the design
    - _Requirements: 1.1, 1.4, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 3.4, 10.7, 11.1, 11.4_

  - [ ] 14.2 Write the code
    - File: `kit/deploy/src/workflow-check.ts` (`checkWorkflowText`). It uses no YAML library. It reads top-level keys and job keys by their indent, as the design says, and names every violation the design lists, `no-release-flag` and `no-version-summary` included
    - _Requirements: 1.1, 1.4, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 3.4, 10.7, 11.1_

- [ ] 15. Build the scans
  - [ ] 15.1 Write the tests
    - File: `kit/deploy/test/scans.property.test.ts`: **Property 21: Nothing in the tree starts the workflow or turns Pages on. Validates: Requirements 1.5, 1.6**, **Property 22: No test needs the network. Validates: Requirements 13.1, 13.2**, and **Property 9 (part 2): Each app clears only its own. Validates: Requirements 9.7**. Build every banned string in the fixtures from pieces, so the test files do not match their own scan. The scan of `.github/` passes while the folder has no `publish.yml` yet
    - _Requirements: 1.5, 1.6, 9.7, 13.1, 13.2_

  - [ ] 15.2 Write the code
    - File: `kit/deploy/src/scans.ts`: `scanForPublishStarts`, `scanForPagesEnable` (finds `actions/configure-pages` and `enablement`), `scanForBannedStorageCalls`, `scanForNetworkUse`
    - _Requirements: 1.5, 1.6, 9.7, 13.1_

- [ ] 16. Build the release check
  - [ ] 16.1 Write the tests
    - File: `kit/deploy/test/release-check.property.test.ts`: **Property 20: The release check names what failed. Validates: Requirements 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7**. Use `fakeGit` and `memFiles`. Plant a fake secret made from pieces (for example `"AK" + "IA" + "ABCDEFGHIJKLMNOP"`) so the real history never holds one
    - File: `kit/deploy/test/release-check.unit.test.ts`: the seven lines print in the order of `.kiro/steering/release-check.md`; the output of a failing item has the commit and file and not the secret; a fake history over 50 MB with no secret passes item 4, carries a warning that gives its size, and was read to the end (a secret planted at the very end is still found); an allow-list entry (commit, file, reason) skips one hit and no other
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7_

  - [ ] 16.2 Write the code
    - Files: `kit/deploy/src/release-check.ts` (`runReleaseCheck(deps)` with `deps` as `{ readFile, exists, git }`, and `formatReleaseCheck`) and `kit/deploy/src/secret-patterns.ts` (`SECRET_PATTERNS`, `SECRET_ALLOW`)
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7_

  - [ ] 16.3 Write the test of the exports
    - File: `kit/deploy/test/index.unit.test.ts`: import `kit/deploy/src/index.ts` and check that it exports every public function of tasks 3 to 16, by name: `readSiteSetting`, `siteBase`, `appBase`, `withBase`, `siteLink`, `appLink`, `siteAddress`, `viteSettings`, `readBuildVersion`, `formatVersion`, `parseVersion`, `stampPage`, `validateAppNames`, `cacheName`, `settingsKey`, `ownsCache`, `ownsKey`, `clearOwnData`, `emitWorker`, `workerCacheName`, `manifestFor`, `registerWorker`, `render404`, `renderPlaceholder`, `isReleaseBuild`, `storiesForBuild`, `assembleArtifact`, `checkArtifact`, `checkRef`, `checkWorkflowText`, `scanForPublishStarts`, `scanForPagesEnable`, `scanForBannedStorageCalls`, `scanForNetworkUse`, `runReleaseCheck`, `formatReleaseCheck`
    - _Requirements: 13.4_

  - [ ] 16.4 Write the exports
    - File: `kit/deploy/src/index.ts`: export every public function and type of tasks 3 to 16, including `checkRef`, `checkWorkflowText`, the four scans and `runReleaseCheck`. This is the one place where `index.ts` gets its exports. It is done here because task 16 is the last task that adds a public function, so the file is written once and no earlier task leaves it half done. The scripts of tasks 17 to 19 import from the source files directly, not from `index.ts`
    - _Requirements: 13.4_

- [ ] 17. Write the assemble script
  - [ ] 17.1 Write the tests
    - File: `kit/deploy/test/assemble.script.test.ts`: in a temporary folder made with `mkdtemp` under the operating system's temp directory, make `dist/` folders from the fixtures and run the exported `main` of `assemble.ts` with its folders as arguments. Check that `out/pages/` has the expected files and `build.json` holds `commit`, `date` and `text`. Remove one `dist/` folder entirely, and empty another, and check that the script returns code 0, writes a placeholder at each path, and prints a notice that names each folder. Keep one `dist/` folder that holds files but no `index.html`, and check that the script returns code 1, prints a message that names the folder, and writes no placeholder at that path and no `out/pages/` at all, so a broken app build can never publish a placeholder over a real app. Check that the root `package.json` has the script `deploy:assemble` with the exact text in the design
    - _Requirements: 3.2, 3.3, 10.6_

  - [ ] 17.2 Write the script
    - File: `kit/deploy/scripts/assemble.ts`. It exports `main(args, env)` that returns an exit code, and calls it only when run directly. It reads `TICKERTAPE_COMMIT` and `TICKERTAPE_COMMIT_DATE` through `readBuildVersion(env, now)`, reads each `dist/` folder into a file map, with `null` only for a folder that is missing or empty (a folder that is not empty and has no `index.html` is a failure that names the folder, with exit code 1 and nothing written), stamps each HTML file with `stampPage` where it holds the token, calls `assembleArtifact(sources, version)` and writes `out/pages/`. It prints the plain message and the next step, never a stack trace
    - In the root `package.json` add `deploy:assemble` next to `sample:raster`, with the exact text in the design
    - _Requirements: 3.2, 3.3, 10.6_

- [ ] 18. Write the artifact check script
  - [ ] 18.1 Write the tests
    - File: `kit/deploy/test/check-artifact.script.test.ts`: in a temporary folder, write the clean fixture Artifact and run the exported `main` of `check-artifact.ts` on it: it returns 0. Remove `404.html` and check that it returns 1 and the output names `missing-file` and `404.html`. Check that the root `package.json` has the script `deploy:check` with the exact text in the design
    - _Requirements: 5.8_

  - [ ] 18.2 Write the script
    - File: `kit/deploy/scripts/check-artifact.ts`, with the same `main(args, env)` shape as task 17.2. It reads the folder in its first argument into a file map, calls `checkArtifact`, prints each Artifact_Defect and exits 1 if there is one
    - In the root `package.json` add `deploy:check` with the exact text in the design
    - _Requirements: 5.8_

- [ ] 19. Write the release check script
  - [ ] 19.1 Write the tests
    - File: `kit/deploy/test/release-check.script.test.ts`: run the exported `main` of `release-check.ts` with a fake `deps`: it returns 0 for a good tree and 1 when an item fails, and it prints one line for each of the seven items. Check that the root `package.json` has the script `release:check` with the exact text in the design
    - _Requirements: 12.1_

  - [ ] 19.2 Write the script
    - File: `kit/deploy/scripts/release-check.ts`, with the same `main(args, env)` shape. The real file reader uses `readFileSync`, and the real git runner calls `git` with `execFileSync` and an argument array, never a shell string. It prints each warning after its line
    - In the root `package.json` add `release:check` with the exact text in the design
    - _Requirements: 12.1, 12.5_

- [ ] 20. Write the workflow file
  - [ ] 20.1 Check what it depends on
    - Check that `pnpm stories:check` exists in the root `package.json` and that `story-library` exports `loadStories`. Check which of `site`, `apps/stories` and `apps/brief` have a `build` script
    - If `stories:check` or `loadStories` is missing, write the workflow anyway, with the step as given in the design, and note for the record exactly where the first run would fail and why. Never change the story library from this spec, and never leave the step out
    - A missing `build` script is not a failure: the workflow skips it and `assemble.ts` writes a placeholder (Requirement 3.3). Note which builds are missing, for the record
    - _Requirements: 3.3, 11.4, 11.6_

  - [ ] 20.2 Write the real-file test
    - File: `kit/deploy/test/workflow.real.test.ts`: reads `.github/workflows/publish.yml` and checks that `checkWorkflowText` returns no violation, and that `scanForPublishStarts` and `scanForPagesEnable` find nothing in the file. There is no `skipIf` and no existence guard. The test fails until the file exists, and that is the point: it is written before the workflow file
    - _Requirements: 1.1, 1.5, 1.6, 2.8_

  - [ ] 20.3 Write the workflow
    - File: `.github/workflows/publish.yml`, as in the design. Its only trigger is `workflow_dispatch`
    - Run `kit/deploy/test/workflow.real.test.ts` and check that it passes. Check that `scanForPublishStarts` finds nothing in the tree
    - **Do not run the workflow. Do not run `gh workflow run`, `gh api`, or any call that starts it.** The builder pushes only its own feature branch. The orchestrator merges into master and pushes master. Pushing cannot start the workflow, because `workflow_dispatch` is its only trigger
    - Do not touch `.github/workflows/ci.yml`
    - _Requirements: 1.1, 1.2, 1.4, 1.5, 1.6, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 3.4, 10.7, 11.1, 11.4, 11.5_

- [ ] 21. Checkpoint - Ensure all tests pass
  - Run `pnpm test`. If any test fails, stop and say why, naming it. Do not ask the user for input

- [ ] 22. Write the stage record
  - [ ] 22.1 Add the record
    - File: `records/<date>-deploy-workflow.md`, in the shape of `records/2026-12-01-raster-encoding.md`: result, test counts before and after, what was built, the task and commit table, what the property tests caught, what surprised us, anything cut and why
    - State plainly that the workflow was never run, that the worker, the artifact check and the release check are proven by fakes and by the text check only, and which of the contract items in task 20.1 were missing, which of the three builds were placeholders, and where the first run would fail if `pnpm stories:check --release` or `loadStories` was missing
    - List what Tony does: make the repository public, turn Pages on, set `origin` in `kit/deploy/site.config.json`, run the release check, press "Run workflow", and compare the Version_Text on the live page with the job summary
    - State only what was measured, and label anything else as an estimate
    - _Requirements: 14.1, 14.2, 14.3_

- [ ] 23. Final checkpoint - Ensure all tests pass
  - Check that these exist: `kit/deploy/site.config.json`, `kit/deploy/src/index.ts`, every file named in the design's folder list, `kit/deploy/test/fakes/index.ts`, `.github/workflows/publish.yml`, and `records/<date>-deploy-workflow.md`
  - Run `pnpm test`, then check that `git status --short` lists nothing under `out/`
  - Check that `.github/workflows/publish.yml` has `workflow_dispatch` as its only trigger, and that no command in the tree starts it
  - If any test fails, a file is missing or a check fails, stop and say why, naming it. Do not ask the user for input

## Notes

- Every test task is required, including every property test. Nothing is marked optional
- Test sub-tasks come before the code they check within a task, and share its wave or an earlier one
- Each task names the requirements it covers, for traceability
- This spec adds a package, three root scripts and one workflow file. It changes no existing source
- **The agent never starts the publish workflow.** Only Tony does. No task, script or test in this spec starts it, and a test fails if one does
- The agent never turns Pages on, makes the repository public, or changes a repository setting
- Never edit an approved requirement or the design to make a task easier. If a task cannot be done as written, stop and say why
- The apps, the site and the story library are not built or changed here

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["2.2"] },
    { "id": 3, "tasks": ["3.1", "4.1", "5.1", "11.1", "13.1", "14.1", "15.1", "16.1"] },
    { "id": 4, "tasks": ["3.2", "4.2", "5.2", "11.2", "13.2", "14.2", "15.2", "16.2"] },
    { "id": 5, "tasks": ["6.1", "7.1", "8.1", "9.1", "10.1"] },
    { "id": 6, "tasks": ["6.2", "7.2", "8.2", "9.2", "10.2"] },
    { "id": 7, "tasks": ["12.1", "16.3"] },
    { "id": 8, "tasks": ["12.2"] },
    { "id": 9, "tasks": ["16.4", "17.1", "18.1", "19.1"] },
    { "id": 10, "tasks": ["17.2", "18.2", "19.2"] },
    { "id": 11, "tasks": ["20.1"] },
    { "id": 12, "tasks": ["20.2"] },
    { "id": 13, "tasks": ["20.3"] },
    { "id": 14, "tasks": ["21"] },
    { "id": 15, "tasks": ["22.1"] },
    { "id": 16, "tasks": ["23"] }
  ]
}
```
