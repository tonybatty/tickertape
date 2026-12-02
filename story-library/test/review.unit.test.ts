import { describe, expect, it } from "vitest";
import { REVIEWS_PATH } from "../src/commands/io.js";
import { runReview } from "../src/commands/review.js";
import { serialiseReviews } from "../src/store.js";
import type { Rejection, Review } from "../src/types.js";
import { fakeIo } from "./fakes/io.js";
import { fakeRecord, textOfWords } from "./fakes/records.js";

const korbes = fakeRecord({ id: "grimm-mr-korbes", title: "Mr. Korbes", text: textOfWords(300, "k"), mark: "neither", markReason: "No. A sinister tale." });
const other = fakeRecord({ id: "grimm-the-elves", title: "The Elves", text: textOfWords(20, "e") });
const data = { records: [korbes, other] };

describe("runReview", () => {
  it("writes one Review in the fixed format with the fake name and date", async () => {
    const io = fakeIo({ answers: ["yes"], gitName: "Fake Name", today: "2026-12-05", data });
    expect(await runReview(["grimm-mr-korbes"], io)).toBe(0);
    const review: Review = {
      id: "grimm-mr-korbes",
      reviewer: "Fake Name",
      date: "2026-12-05",
      textHash: korbes.textHash,
      mark: "neither",
      markReason: "No. A sinister tale.",
    };
    expect([...io.written.keys()]).toEqual([REVIEWS_PATH]);
    expect(io.written.get(REVIEWS_PATH)).toBe(serialiseReviews([review]));
  });

  it("prints the title, author, shelf, word count, ghost line and the first 200 characters", async () => {
    const io = fakeIo({ answers: ["no"], data });
    await runReview(["grimm-mr-korbes"], io);
    const out = io.printed.join("\n");
    expect(out).toContain("Mr. Korbes");
    expect(out).toContain("Ann Author");
    expect(out).toContain("3 (3 minutes)");
    expect(out).toContain("300");
    expect(out).toContain("No. A sinister tale.");
    expect(out).toContain(korbes.text.slice(0, 200));
    expect(out).not.toContain(korbes.text.slice(0, 201));
  });

  it("replaces an earlier Review of the same story", async () => {
    const old: Review = { id: "grimm-mr-korbes", reviewer: "Old", date: "2026-01-01", textHash: "x", mark: "neither", markReason: "x" };
    const io = fakeIo({ answers: ["yes"], data: { ...data, reviews: [old] } });
    await runReview(["grimm-mr-korbes"], io);
    const written = io.written.get(REVIEWS_PATH) as string;
    expect(written).toContain("Fake Name");
    expect(written).not.toContain("Old");
  });

  it("prints the nearest ids for an unknown id and writes nothing", async () => {
    const io = fakeIo({ answers: ["yes"], data });
    expect(await runReview(["grimm-mr-korb"], io)).toBe(1);
    expect(io.written.size).toBe(0);
    expect(io.printed.join("\n")).toContain("grimm-mr-korbes");
  });

  it("writes nothing for a rejected story, and says how to undo it", async () => {
    const rejection: Rejection = { id: "grimm-mr-korbes", reviewer: "Tony", date: "2026-12-02", reason: "No." };
    const io = fakeIo({ answers: ["yes"], data: { ...data, rejections: [rejection] } });
    expect(await runReview(["grimm-mr-korbes"], io)).toBe(1);
    expect(io.written.size).toBe(0);
    expect(io.printed.join("\n")).toContain("rejections.ts");
  });

  it("writes nothing for a held-back story, and prints the reasons", async () => {
    const held = { ...korbes, unprintable: ["U+2603"] };
    const io = fakeIo({ answers: ["yes"], data: { records: [held] } });
    expect(await runReview(["grimm-mr-korbes"], io)).toBe(1);
    expect(io.written.size).toBe(0);
    expect(io.printed.join("\n")).toContain("unprintable character: U+2603");
  });

  it("writes nothing and prints two numbered steps when git has no name", async () => {
    const io = fakeIo({ answers: ["yes"], gitName: "", data });
    expect(await runReview(["grimm-mr-korbes"], io)).toBe(1);
    expect(io.written.size).toBe(0);
    const steps = io.printed.filter((l) => /^\s+\d\. /.test(l));
    expect(steps).toHaveLength(2);
  });
});
