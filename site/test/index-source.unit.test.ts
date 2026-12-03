import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";

// Feature: site, Property 1 (source half): the name and the sentence are in the page. Validates: Requirements 1.1, 1.5, 2.1, 6.7, 13.1
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

describe("site/index.html", () => {
  test("language, one h1 called Tickertape, and the lede token", () => {
    expect(html).toContain('<html lang="en">');
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(/<h1 class="np-plate">Tickertape<\/h1>/.test(html)).toBe(true);
    expect(/<p class="lede np-headline">%SENTENCE%<\/p>/.test(html)).toBe(true);
  });

  test("landmarks", () => {
    for (const tag of ["header", "main", "footer"]) expect(html).toContain(`<${tag}>`);
  });

  test("two cards in the order stories, paper, after the h1", () => {
    const cards = [...html.matchAll(/<li class="app-card">/g)];
    expect(cards).toHaveLength(2);
    expect(html.indexOf("<h1>")).toBeLessThan(cards[0]!.index!);
    expect(html.indexOf("%LINK_STORIES%")).toBeLessThan(html.indexOf("%LINK_PAPER%"));
    expect(cards[0]!.index!).toBeLessThan(html.indexOf("%LINK_STORIES%"));
    expect(html.indexOf("%LINK_STORIES%")).toBeLessThan(cards[1]!.index!);
  });

  test("the tokens, the version, the hello paper and the code block", () => {
    for (const token of ["%BROWSER_LINE%", "%HELLO_CAPTION%", "%USE_TITLE%", "%LINK_REPO%", "%LINK_LICENCE%"]) expect(html).toContain(token);
    expect(/data-build-version>%BUILD_VERSION%</.test(html)).toBe(true);
    expect(html).toContain("data-hello-paper");
    expect(html).toContain('<pre tabindex="0"><code>%HELLO_CODE%</code></pre>');
  });
});
