import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { appBase, appLink, siteAddress, siteBase, siteLink, viteSettings } from "../src/paths.js";
import { readSiteSetting } from "../src/site-setting.js";

describe("paths with the real setting", () => {
  it("the real site.config.json is valid", () => {
    const text = readFileSync(new URL("../site.config.json", import.meta.url), "utf8");
    expect(readSiteSetting(text).ok).toBe(true);
  });

  it("gives the bases and links", () => {
    expect(siteBase()).toBe("/tickertape/");
    expect(appBase("stories")).toBe("/tickertape/stories/");
    expect(appBase("paper")).toBe("/tickertape/paper/");
    expect(siteLink()).toBe("/tickertape/");
    expect(appLink("paper")).toBe("/tickertape/paper/");
  });

  it("siteAddress is the live site address, and null while the origin is empty", () => {
    expect(siteAddress()).toBe("https://tonybatty.github.io/tickertape/");
    expect(siteAddress({ base: "/tickertape/", origin: "" })).toBeNull();
  });

  it("viteSettings carries the base, the version and the release flag", () => {
    const v = "Build 3f9a2c1, 3 December 2026";
    expect(viteSettings("stories", v).base).toBe("/tickertape/stories/");
    expect(viteSettings("site", v).base).toBe("/tickertape/");
    const release = viteSettings("paper", v, true);
    expect(release.define.__TICKERTAPE_RELEASE__).toBe(true);
    expect(JSON.parse(release.define.__TICKERTAPE_VERSION__)).toBe(v);
  });
});
