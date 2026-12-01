import { describe, expect, it } from "vitest";
import { render404 } from "../src/page-404.js";
import { formatVersion } from "../src/version.js";

const version = { commit: "3f9a2c1" + "0".repeat(33), date: "2026-12-03" };

describe("404 page examples", () => {
  const html = render404(version);

  it("says what happened, then numbered steps, and links home", () => {
    expect(html).toContain("We could not find that page");
    expect(html).toContain("Go to Tickertape");
    expect(html).toContain("<ol>");
  });

  it("has no exclamation mark and no dash used as punctuation", () => {
    const text = html.replace(/<style>[\s\S]*?<\/style>/, "");
    expect(text).not.toContain("!" + "important");
    expect(text.replace("<!doctype html>", "")).not.toContain("!");
    expect(html).not.toContain("\u2014");
    expect(html).not.toContain("\u2013");
  });

  it("shows the version text", () => {
    expect(html).toContain(formatVersion(version));
    expect(html).toContain("Build 3f9a2c1, 3 December 2026");
  });
});
