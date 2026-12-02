import { describe, expect, test } from "vitest";
import { classifyLink, contrast, decodeEntities, readAnchors, readCodeBlock, readLinks, type LinkContext } from "./page-facts";

// Feature: site, helpers. Validates: Requirements 8.1 to 8.6, 13.3
const ctx: LinkContext = {
  base: "/tickertape/",
  files: new Set(["index.html", "assets/a.js"]),
  apps: { stories: new Set(["index.html"]), paper: new Set(["assets/x.js"]) },
  appAddresses: { stories: "/tickertape/stories/", paper: "/tickertape/paper/" },
  repoRoot: new URL("../../../", import.meta.url).pathname,
  html: '<p id="here"></p>',
};

describe("page-facts", () => {
  test("readLinks finds an href and a src, and fails on another quoting style", () => {
    expect(readLinks('<a href="/a">x</a><script src="/b.js"></script>')).toEqual(["/a", "/b.js"]);
    expect(() => readLinks("<a href=/a>x</a>")).toThrow(/double quotes/);
  });

  test("readAnchors gives href, rel, target and text", () => {
    expect(readAnchors('<a href="https://x.test/" rel="noopener" target="_blank">Go <b>now</b></a>')).toEqual([
      { href: "https://x.test/", rel: "noopener", target: "_blank", text: "Go now" },
    ]);
  });

  test("classifyLink accepts a file, an app with an index.html and a repo path that exists", () => {
    expect(classifyLink("/tickertape/assets/a.js", ctx)).toEqual({ kind: "file" });
    expect(classifyLink("/tickertape/stories/", ctx)).toEqual({ kind: "app" });
    expect(classifyLink("https://github.com/tonybatty/tickertape/blob/master/LICENSE", ctx)).toEqual({ kind: "repo" });
    expect(classifyLink("#here", ctx)).toEqual({ kind: "file" });
  });

  test("classifyLink refuses the rest", () => {
    for (const bad of ["/tickertape/paper/", "/tickertape/nope.js", "https://github.com/tonybatty/tickertape/blob/master/NOPE", "mailto:a@b.c", "", "https://other.test/", "#gone"]) {
      expect(classifyLink(bad, ctx), bad).toHaveProperty("defect");
    }
  });

  test("decodeEntities undoes the five entities, and contrast is 21 and 1", () => {
    expect(decodeEntities("&lt;a&gt; &amp; &quot;b&quot; &#39;c&#39;")).toBe("<a> & \"b\" 'c'");
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrast("#336699", "#336699")).toBeCloseTo(1, 5);
  });

  test("readCodeBlock reads and decodes the block", () => {
    expect(readCodeBlock('<pre tabindex="0"><code>a &lt; b</code></pre>')).toBe("a < b");
  });
});
