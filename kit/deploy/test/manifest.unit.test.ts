import { describe, expect, it } from "vitest";
import { manifestFor } from "../src/manifest.js";
import { appBase } from "../src/paths.js";

const base = appBase("stories");
const icons = [
  { src: `${base}i192.png`, sizes: "192x192", type: "image/png" },
  { src: `${base}i512.png`, sizes: "512x512", type: "image/png" },
];
const opts = { name: "Story dispenser", shortName: "Stories", themeColor: "#000000", backgroundColor: "#ffffff" };

describe("manifest examples", () => {
  it("is standalone", () => {
    const result = manifestFor("stories", { ...opts, icons });
    expect(result.ok && result.value.display).toBe("standalone");
  });

  it("icons without a 512 fail and name 512", () => {
    const result = manifestFor("stories", { ...opts, icons: [icons[0]!] });
    expect(!result.ok && result.message).toContain("512");
  });

  it("an icon outside the base fails", () => {
    const result = manifestFor("stories", { ...opts, icons: [icons[0]!, { ...icons[1]!, src: "/other/icon.png" }] });
    expect(!result.ok && result.message).toContain("/other/icon.png");
  });
});
