import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  scanForBannedStorageCalls,
  scanForNetworkUse,
  scanForPagesEnable,
  scanForPublishStarts,
} from "../src/scans.js";
import { readTree, rootScripts } from "./tree.js";

// Every banned string below is built from pieces, so that this file does not match its own scan.
const GH = "g" + "h";
const CURL = "cu" + "rl";
const AW = "actions/" + "workflows";

const spaces = fc.constantFrom(" ", "  ", "   ", "\t");
const quote = fc.constantFrom("", '"', "'");

const startCommands = (sp: string, q: string): string[] => [
  `${GH}${sp}${q}workflow${q}${sp}${q}run${q} publish.yml`,
  `${GH}${sp}workflow${sp}dispatch publish.yml`,
  `${GH}${sp}api repos/x/y/${AW}/publish.yml/dispatches`,
  `${GH}${sp}api -X POST repos/x/y/${AW}/1/dispatches`,
  `${CURL} -X POST https://api.example.test/repos/x/y/${AW}/1/dispatches`,
  `${CURL}${sp}-H "Accept: x"${sp}-d '{}' https://api.example.test/x/dispatches`,
];

describe("scans", () => {
  // Feature: deploy-workflow, Property 21: Nothing in the tree starts the workflow or turns Pages on
  it("Property 21: every starting command is found, however the spaces and quotes are set", () => {
    fc.assert(
      fc.property(spaces, quote, fc.nat({ max: 5 }), fc.string({ maxLength: 20 }).filter((s) => !s.includes("\n")), (sp, q, i, pad) => {
        const command = startCommands(sp, q)[i]!;
        expect(scanForPublishStarts({ "a.sh": `echo ${pad}\n  ${command}\necho done` })).toHaveLength(1);
        expect(scanForPublishStarts({ "package.json": `{ "scripts": { "x": "${command.replace(/"/g, "'")}" } }` }).length).toBeGreaterThan(0);
      }),
      { numRuns: 200 },
    );
  });

  // Feature: deploy-workflow, Property 21: Nothing in the tree starts the workflow or turns Pages on
  it("Property 21: ordinary commands are not found", () => {
    const fine = [
      "pnpm test",
      "pnpm deploy:assemble",
      `${GH} pr create --fill`,
      `${GH} run list`,
      "git push origin feature/x",
      `${CURL} -s https://example.test/index.html`,
      "uses: actions/deploy-pages@v4",
    ];
    for (const line of fine) expect(scanForPublishStarts({ f: line }), line).toEqual([]);
  });

  // Feature: deploy-workflow, Property 21: Nothing in the tree starts the workflow or turns Pages on
  it("Property 21: the real package.json scripts, .github and kit/deploy hold no starting command", () => {
    const files = { ...rootScripts(), ...readTree(".github"), ...readTree("kit/deploy") };
    expect(scanForPublishStarts(files)).toEqual([]);
  });

  // Feature: deploy-workflow, Property 21: Nothing in the tree starts the workflow or turns Pages on
  it("Property 21: Pages enabling is found in a table of workflow texts, and not in .github", () => {
    const configure = "actions/" + "configure-pages";
    const enable = "enable" + "ment";
    const texts = [
      `      - uses: ${configure}@v5`,
      `        with:\n          ${enable}: true`,
      `      - uses: ${configure}@v5\n        with:\n          ${enable}: true`,
    ];
    for (const t of texts) expect(scanForPagesEnable({ "w.yml": t }).length, t).toBeGreaterThan(0);
    expect(scanForPagesEnable({ "w.yml": "      - uses: actions/deploy-pages@v4" })).toEqual([]);
    expect(scanForPagesEnable(readTree(".github"))).toEqual([]);
  });

  // Feature: deploy-workflow, Property 22: No test needs the network
  it("Property 22: network modules and a global fetch are found, and the worker file is exempt", () => {
    const http = "ht" + "tp";
    const f = "fet" + "ch";
    const net = "n" + "et";
    const bad = [
      `import x from "node:${http}";`,
      `import y from 'node:${http}s';`,
      `const n = require("node:${net}");`,
      `const r = await ${f}("/x");`,
      `  return ${f} ("/x");`,
    ];
    for (const line of bad) expect(scanForNetworkUse({ "a.ts": line }).length, line).toBeGreaterThan(0);
    expect(scanForNetworkUse({ "src/worker-core.js": `scope.${f}(request); ${f}(x);` })).toEqual([]);
    expect(scanForNetworkUse({ "a.ts": `scope.${f}(request); fake${f[0]!.toUpperCase()}${f.slice(1)}(x);` })).toEqual([]);
  });

  // Feature: deploy-workflow, Property 22: No test needs the network
  it("Property 22: kit/deploy/src and kit/deploy/test use no network", () => {
    const files = { ...readTree("kit/deploy/src"), ...readTree("kit/deploy/test") };
    expect(Object.keys(files).length).toBeGreaterThan(10);
    expect(scanForNetworkUse(files)).toEqual([]);
  });

  // Feature: deploy-workflow, Property 9: Each app clears only its own
  it("Property 9: wiping calls are found, and a cache delete passes only after an ownership check", () => {
    const clear = "clear";
    const wipes = [
      `localStorage.${clear}();`,
      `window.localStorage.${clear} ();`,
      `sessionStorage.${clear}();`,
      `indexedDB.deleteDatabase("x");`,
      `await caches.delete(name);`,
    ];
    for (const line of wipes) expect(scanForBannedStorageCalls({ "a.ts": line }).length, line).toBeGreaterThan(0);
    expect(scanForBannedStorageCalls({ "a.ts": "if (ownsCache(app, n)) await env.caches.delete(n);" })).toEqual([]);
    expect(scanForBannedStorageCalls({ "a.ts": "if (ownsCache(app, n)) {\n  await scope.caches.delete(n);\n}" })).toEqual([]);
    expect(scanForBannedStorageCalls({ "a.ts": "await x.caches.delete(n);" }).length).toBeGreaterThan(0);
  });

  // Feature: deploy-workflow, Property 9: Each app clears only its own
  it("Property 9: kit/deploy/src has no wiping call", () => {
    expect(scanForBannedStorageCalls(readTree("kit/deploy/src"))).toEqual([]);
  });
});
