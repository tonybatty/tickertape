import { GENERIC_58MM } from "@tickertape/web";
import { describe, expect, test } from "vitest";
import { HELLO_FEED_SECONDS, helloProfile, makeHello } from "../src/hello-receipt";

// Feature: press-feeding, Property 9: the hello receipt feeds for a few seconds. Validates: Requirement 3.1
describe("helloProfile", () => {
  test("the hello receipt takes HELLO_FEED_SECONDS at the profile's speed", () => {
    const hello = makeHello(GENERIC_58MM);
    if (!hello.ok) throw new Error(hello.message);
    const profile = helloProfile(GENERIC_58MM, hello.bitmap.height);
    expect(hello.bitmap.height / profile.web.feedDotsPerSecond).toBeCloseTo(HELLO_FEED_SECONDS, 5);
    expect(HELLO_FEED_SECONDS).toBeGreaterThanOrEqual(2);
    expect(HELLO_FEED_SECONDS).toBeLessThanOrEqual(5);
    expect(GENERIC_58MM.web.feedDotsPerSecond).not.toBe(profile.web.feedDotsPerSecond);
  });
});
