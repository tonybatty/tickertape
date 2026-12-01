import { expect, it } from "vitest";
import { COMPONENTS } from "../../src/components/index.js";
import { standardPartDefinitions } from "../../src/parts/index.js";

// Requirement 8.3: this spec adds no part and no piece.
it("holds ten standard parts and ten pieces", () => {
  expect(standardPartDefinitions).toHaveLength(10);
  expect(COMPONENTS).toHaveLength(10);
});
