import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import * as kit from "../../src/index.js";
import { COMPONENTS, componentParts, everydaySkin, halloweenSkin } from "../../src/components/index.js";
import { checkOptions } from "../../src/components/options.js";
import { expand } from "../../src/expand.js";
import { standardRegistry } from "../../src/parts/index.js";
import { CURRENT_VERSION } from "../../src/version.js";
import { contextAt } from "./helpers.js";

const NAMES = ["masthead", "sectionBar", "field", "stub", "tickList", "dropCap", "ornament", "badge", "callout", "barChart"];

describe("the library (Requirements 18.1 to 18.5)", () => {
  it("lists the ten names in the order of Requirement 18.1", () => {
    expect(COMPONENTS.map((definition) => definition.name)).toEqual(NAMES);
  });

  it("gives every definition a plain-words widerPaper.says and a sample that passes checkOptions", () => {
    for (const definition of COMPONENTS) {
      expect(definition.widerPaper.says.trim().length, definition.name).toBeGreaterThan(0);
      expect(() => checkOptions(definition, definition.sample), definition.name).not.toThrow();
    }
  });

  it("gives ten Custom_Parts for each skin that expand accepts together in one document", () => {
    for (const skin of [everydaySkin, halloweenSkin]) {
      const parts = componentParts(skin);
      expect(parts.map((part) => part.name)).toEqual(NAMES);
      const document = {
        version: CURRENT_VERSION,
        parts: COMPONENTS.map((definition) => ({ name: definition.name, ...definition.sample })),
      };
      const result = expand(document, parts, standardRegistry, undefined, contextAt(384));
      expect(result.ok, JSON.stringify(result)).toBe(true);
    }
  });

  it("exports the names of Requirement 18.5 from the package", () => {
    for (const name of ["componentParts", "contextFor", "defineSkin", "everydaySkin", "halloweenSkin"]) {
      expect(kit, name).toHaveProperty(name);
    }
    expect(kit.everydaySkin.id).toBe("everyday");
    expect(kit.halloweenSkin.id).toBe("halloween");
    // The types are checked by the compiler.
    const skin: kit.Skin | undefined = undefined;
    const accepted: kit.AcceptedSkin = kit.everydaySkin;
    const definition: kit.ComponentDefinition | undefined = undefined;
    const context: kit.ComponentContext | undefined = undefined;
    expect([skin, accepted.id, definition, context]).toHaveLength(4);
  });

  it("names the Safe_Minimum in a comment on the list", () => {
    const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "..", "src", "components", "index.ts"), "utf8");
    expect(source).toContain("Safe_Minimum");
  });
});
