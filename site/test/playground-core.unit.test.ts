import { GENERIC_58MM } from "@tickertape/web";
import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { describePath, checkDocument } from "../src/playground-core";
import { EXAMPLES } from "../src/playground-examples";
import { helloDocument } from "../src/hello-document";
import { PLAYGROUND_TEXT } from "../src/playground-text";
import { styleDefects } from "./helpers/text-rules";

// Feature: playground, Properties 1, 2, 3, 4 and 8. Validates: Requirements 2.1, 3.1 to 3.6, 4.1, 4.3, 4.4, 5.1

const hello = EXAMPLES[0]!;
const check = (text: string) => checkDocument(text, GENERIC_58MM);

describe("the Examples", () => {
  test("Property 1: there are four, with their own names, and the kit accepts each on 58 mm paper", () => {
    expect(EXAMPLES.map((e) => e.name)).toEqual(["hello receipt", "to-do list", "story stub", "small table"]);
    expect(new Set(EXAMPLES.map((e) => e.text)).size).toBe(4);
    for (const example of EXAMPLES) {
      const result = check(example.text);
      expect(result.ok, `${example.name}: ${result.ok ? "" : result.message}`).toBe(true);
      if (result.ok) expect(result.page.plainText.trim()).not.toBe("");
    }
  });

  test("Property 2: the hello Example is the hello document", () => {
    expect(EXAMPLES[0]!.id).toBe("hello");
    expect(JSON.parse(hello.text)).toEqual(helloDocument);
  });
});

describe("the Message", () => {
  const withPart = (name: string): string => hello.text.replace('"textLine"', `"${name}"`);

  test("Property 3: an empty box, a broken text and a wrong document each give a plain Message", () => {
    for (const text of ["", "   \n", "{", '{"version": ', "[]", "7", "null", "{}", '{"version":"1","parts":"no"}', withPart("textLin"), withPart("nope")]) {
      const result = check(text);
      expect(result.ok, JSON.stringify(text)).toBe(false);
      if (result.ok) continue;
      expect(result.message, JSON.stringify(text)).not.toBe("");
      expect(styleDefects(result.message), JSON.stringify(text)).toEqual([]);
      expect(result.message).not.toMatch(/\bat\s+\S+\.(ts|js)|Error:|SyntaxError|stack/);
    }
  });

  test("Property 3: any text at all gives ok or a Message, and never throws", () => {
    fc.assert(
      fc.property(fc.string(), (text) => {
        const result = check(text);
        if (!result.ok) expect(result.message.trim()).not.toBe("");
      }),
      { numRuns: 200 },
    );
  });

  test("Property 3: a broken text says what happened, then numbered steps", () => {
    const result = check("{");
    if (result.ok) throw new Error("expected a Message");
    expect(result.message).toContain(PLAYGROUND_TEXT.invalidHead);
    expect(result.message).toContain("1. ");
    expect(result.message).toContain("2. ");
    expect(check("").ok).toBe(false);
    expect((check("") as { message: string }).message).toBe(PLAYGROUND_TEXT.empty);
  });

  test("Property 4: the Message names the part and the field", () => {
    const result = check(withPart("textLin"));
    if (result.ok) throw new Error("expected a Message");
    expect(result.message).toContain("part 2");
    expect(describePath([])).toBe("the document");
    expect(describePath(["parts", 1, "text"])).toBe("part 2, field text");
    expect(describePath(["parts", 0, "items", 2, "text"])).toBe("part 1, field items, entry 3, field text");
    expect(describePath(["version"])).toBe("field version");
  });

  test("Property 4: a long list of problems shows three and says more follow", () => {
    const parts = Array.from({ length: 6 }, () => ({ name: "nope" }));
    const result = check(JSON.stringify({ version: JSON.parse(hello.text).version, parts }));
    if (result.ok) throw new Error("expected a Message");
    expect(result.message.split("\n").filter((l) => /^part \d/.test(l))).toHaveLength(3);
    expect(result.message).toContain(PLAYGROUND_TEXT.more);
  });
});

describe("Property 8: the words are plain", () => {
  test("each string passes the site's style rules", () => {
    for (const [key, text] of Object.entries(PLAYGROUND_TEXT)) expect(styleDefects(text), key).toEqual([]);
  });

  test("the page claims a screen preview and nothing about a printer that is not true", () => {
    expect(PLAYGROUND_TEXT.lede).toContain("Nothing is sent to a printer");
    expect(PLAYGROUND_TEXT.lede).toContain("58 mm");
  });
});
