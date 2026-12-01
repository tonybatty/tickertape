import { validateDeviceProfile } from "@tickertape/core";
import { expect, test } from "vitest";
import * as web from "../src/index.js";

// Requirement 3.5: no profile of kit/web says it can cut partway until someone has seen it do so.
test("MUNBYN_ITPP047 and every other profile exported by kit/web have partialCut false", () => {
  const profiles = Object.values(web).filter(
    (value): value is web.WebDeviceProfile => typeof value === "object" && value !== null && "printer" in value && "web" in value,
  );
  expect(profiles).toContain(web.MUNBYN_ITPP047);
  expect(profiles.length).toBeGreaterThanOrEqual(2);
  for (const profile of profiles) {
    const checked = validateDeviceProfile(profile);
    if (!checked.ok) throw new Error(checked.error.message);
    expect(checked.profile.printer.partialCut, profile.name).toBe(false);
  }
});
