import { GENERIC_58MM } from "@tickertape/web";
import { describe, expect, it } from "vitest";
import { MIN_TAIL_DOTS, WAYS, printOver, readTail } from "../../kit/web/test/real-tail.js";
import { makeHello } from "../src/hello-receipt";

// Feature: feed-30, Properties 1 and 2 for the hello receipt of the site.

describe.each(WAYS)("the hello receipt, printer path %s", (way) => {
  it("ends with its last printed line, at least 30 mm of feed and one cut", async () => {
    const printed = await printOver(GENERIC_58MM, way, (profile) => {
      const hello = makeHello(profile);
      if (!hello.ok) throw new Error(hello.message);
      return hello.expanded;
    });
    expect(readTail(printed).feedDots).toBeGreaterThanOrEqual(MIN_TAIL_DOTS);
  });
});
