import { describe, expect, it } from "vitest";
import type { ComponentDefinition, Skin } from "../../src/components/types.js";
import { everydaySkinData, halloweenSkinData } from "../../src/components/skins.js";
import { componentFailures, TEST_WIDTHS } from "./describeComponent.js";
import { dropsWordFake, goodFake, growsFake, marksFake, marksSkins, mutatingFake, noSaysFake, pastEdgeFake, slabFake, throwingFake, widensFake } from "./fakes.js";

// Requirements 7.1 to 7.8: the generated suite fails a bad piece, naming the check, the skin and the width.

const failuresAt = (definition: ComponentDefinition, width: (typeof TEST_WIDTHS)[number], skin: Skin = everydaySkinData, skins?: readonly Skin[]) =>
  componentFailures(definition, skin, width, skins);

describe("componentFailures", () => {
  it("returns no failures for a good fake, at any width, in both skins", () => {
    for (const skin of [everydaySkinData, halloweenSkinData]) {
      for (const width of TEST_WIDTHS) expect(failuresAt(goodFake, width, skin), `${skin.id} ${width}`).toEqual([]);
    }
  }, 120_000);

  const broken: [string, ComponentDefinition, string, (typeof TEST_WIDTHS)[number]][] = [
    ["a build that throws", throwingFake, "valid options never fail", 384],
    ["an indent past the edge", pastEdgeFake, "inside the paper", 384],
    ["a dropped last word", dropsWordFake, "no words lost", 384],
    ["mutated options", mutatingFake, "input unchanged", 384],
    ["a row added only on wide paper", growsFake, "never taller on wider paper", 512],
    ["a keeps-size piece that widens", widensFake, "keeps its size", 576],
    ["an empty widerPaper.says", noSaysFake, "widerPaper.says", 384],
    ["a bar over 20 mm long", slabFake, "no black slab", 384],
  ];

  for (const [label, definition, check, width] of broken) {
    it(`fails ${label} with the check "${check}", the skin and the width`, () => {
      const failures = failuresAt(definition, width);
      const matching = failures.find((failure) => failure.includes(check));
      expect(matching, failures.join("\n") || "no failures").toBeDefined();
      expect(matching).toContain(definition.name);
      expect(matching).toContain("everyday");
      expect(matching).toContain(`${width} dots`);
    }, 120_000);
  }

  it("fails marks that differ in height between skins with the check 'same shape in each skin'", () => {
    const [one, two] = marksSkins;
    expect(failuresAt(marksFake, 384, one, [one, two])).toEqual([]);
    const failures = failuresAt(marksFake, 384, two, [one, two]);
    const matching = failures.find((failure) => failure.includes("same shape in each skin"));
    expect(matching, failures.join("\n") || "no failures").toBeDefined();
    expect(matching).toContain("two skin");
    expect(matching).toContain("384 dots");
  }, 120_000);
});
