import { describe, expect, it } from "vitest";
import { MUNBYN_ITPP047 } from "@tickertape/web";
import { MIN_TAIL_DOTS, WAYS, printOver, readTail } from "../../kit/web/test/real-tail.js";
import { realKit } from "../../apps/brief/src/kit.js";
import { buildPaper } from "../../apps/brief/src/receipt/build.js";
import { detectCapabilities } from "../../apps/brief/src/receipt/capabilities.js";
import { baseInput } from "../../apps/brief/test/support.js";

// Feature: feed-30, Properties 1 and 2 for the Morning Paper, with the longest paper: every section on, 45 cm,
// several to-dos. The first to-do is the foot of the paper, the last stub before the feed.

const TODOS = ["Phone the dentist", "Buy milk", "Call mum", "Book the car in", "Water the plants"];

describe.each(WAYS)("the Morning Paper, printer path %s", (way) => {
  it("ends with its last to-do stub, at least 30 mm of feed and one cut", async () => {
    let page: { placedItems: readonly { kind: string; y: number; height: number }[] } | undefined;
    const printed = await printOver(MUNBYN_ITPP047, way, (profile) => {
      const built = buildPaper(baseInput({ budgetCm: 45, todos: TODOS }), profile, realKit, detectCapabilities(realKit, profile));
      if (!built.ok) throw new Error(built.message);
      page = built.page;
      return built.document;
    });
    const tail = readTail(printed);
    expect(tail.feedDots).toBeGreaterThanOrEqual(MIN_TAIL_DOTS);
    // The last ink rows belong to the last stub: the last picture of the page, which holds the foot to-do.
    const pictures = page!.placedItems.filter((item) => item.kind === "image");
    const stub = pictures[pictures.length - 1]!;
    expect(tail.lastInkRow).toBeGreaterThanOrEqual(stub.y);
    expect(tail.lastInkRow).toBeLessThan(stub.y + stub.height);
  });
});
