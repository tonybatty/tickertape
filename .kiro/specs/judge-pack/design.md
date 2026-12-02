# Design Document

## Overview

The judge pack is files and tests. The tests live in `kit/core/test/judge-pack/judge-pack.test.ts` (it needs `previewDocument` from `kit/core/scripts/render-document.ts`, and the root `vitest` run picks it up). A small helper, `kit/core/test/judge-pack/repo.ts`, reads the repository: the root, the README, the stories, the components, the hooks, the profiles.

## Layout

```
README.md
docs/images/            PNG pictures and the one document the preview renders
docs/research/          tidied notes
docs/write-up-facts.md
records/2026-12-02-judge-pack.md
```

## The pictures

| File | Source |
| --- | --- |
| `hello-58mm.png` | `pnpm receipt:preview docs/images/hello.json docs/images` (the site's hello document) |
| `story-58mm.png` | `pnpm receipt:preview docs/images/story.json`, where `story.json` is the receipt document the Story dispenser builds for the stored story `aesop-the-old-man-and-death` (`receiptParts` of `apps/stories`) |
| `gallery-everyday-58mm.png` | copy of `kit/core/test/components/golden/gallery-everyday-58mm.png` |
| `gallery-halloween-58mm.png` | copy of `kit/core/test/components/golden/gallery-halloween-58mm.png` |
| `todo-58mm.png` | copy of `kit/core/test/components/golden/todo-58mm.png` |

`receipt:preview` writes `receipt-58mm.png` and `receipt-80mm.png`. The 58 mm one is saved as `hello-58mm.png`.

## How the numbers are checked

The test holds a list of claims. A claim is a regular expression with one capture and a function that returns the true value from the repository. The test reads the README, removes fenced code, inline code, link targets and image paths, removes the text each claim matched, and then fails if any digit remains.

| Claim | True value from |
| --- | --- |
| stories in the local build | `loadStories({ release: false }).length` |
| stories stored | `STORIES.length` of the story library data |
| shelves | `SHELVES.length` |
| kit pieces | `COMPONENTS.length` |
| apps | folders under `apps/` |
| Node version | `engines.node` of the root `package.json` |
| paper widths | the 58 mm and 80 mm preview targets |
| agent hooks | `.json` files under `.kiro/hooks/` |

## Correctness Properties

### Property 1: Every number is a checked claim

For the README text outside code and links, every digit run is inside a matched claim, and each claim's number equals the repository's. Checks Requirements 2.1, 2.2, 2.3.

### Property 2: Pictures are real

Every PNG in `docs/images/` is either byte-equal to its golden source, or byte-equal to what `previewDocument` returns for its document (`hello.json` or `story.json`). `story.json` equals what `receiptParts` builds from the stored story. The README names every picture and every named picture exists. Checks Requirements 3.1 to 3.4, 1.3.

### Property 3: Every command is a real script

Every `pnpm` command in a README code block is a root script, or `pnpm --filter <name> <script>` where the package has that script, or `pnpm install` or `pnpm test`. Every address the README gives for an app starts with the app's base from `appBase`. Checks Requirements 1.4, 1.5.

### Property 4: No untrue claim

The README holds no `http` link to a live site, no word "video" except in the Not built yet section, and says "not published" about the kit. It says no live link exists yet. Checks Requirement 1.7.

### Property 5: Not built yet is honest

The Not built yet section has one line for each item in a fixed list: the station, weather fallback limits, the real printer, the partial cut, the hooks, the Power, the mcp-server, the stories not reviewed. Checks Requirements 1.6 and 1.8.

### Property 6: Research is clean

No file in `docs/research/` contains `/Users/` or "the brief". Checks Requirements 4.1, 4.2.

### Property 7: Every fact has a source

Every fact line of the Facts_File ends in a source. Each record file exists, each path exists, each hash is found by `git cat-file -e`. The file holds no word from a praise list. Checks Requirements 5.1, 5.3.

### Property 8: Credits add up

The table's rows sum to its total, in credits and in runs. Checks Requirement 5.4.

## Known limits

The test cannot prove a command works in a judge's shell. The task list runs each command once by hand, and the record says so.
