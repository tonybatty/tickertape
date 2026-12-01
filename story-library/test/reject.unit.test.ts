import { describe, expect, it } from "vitest";
import { REJECTIONS_PATH } from "../src/commands/io.js";
import { runReject } from "../src/commands/reject.js";
import { serialiseRejections } from "../src/store.js";
import type { Rejection, StoryRecord } from "../src/types.js";
import { fakeIo } from "./fakes/io.js";
import { fakeRecord, textOfWords } from "./fakes/records.js";

const rec = (id: string, order: number, selection: "first" | "reserve" = "first"): StoryRecord =>
  fakeRecord({ id, order, selection, text: textOfWords(10, id) });
const shelf = [...Array.from({ length: 10 }, (_, i) => rec(`f${i + 1}`, i + 1)), rec("r1", 1, "reserve")];

describe("runReject", () => {
  it("writes one Rejection with the name, date and trimmed reason, and nothing else", async () => {
    const io = fakeIo({ answers: ["  Too grim.  "], today: "2026-12-04", data: { records: shelf } });
    expect(await runReject(["f2"], io)).toBe(0);
    expect([...io.written.keys()]).toEqual([REJECTIONS_PATH]);
    const expected: Rejection = { id: "f2", reviewer: "Fake Name", date: "2026-12-04", reason: "Too grim." };
    expect(io.written.get(REJECTIONS_PATH)).toBe(serialiseRejections([expected]));
  });

  it("asks again after an empty answer, and after one over 200 characters", async () => {
    const io = fakeIo({ answers: ["", "x".repeat(201), "Fine."], data: { records: shelf } });
    expect(await runReject(["f2"], io)).toBe(0);
    expect(io.asked).toHaveLength(3);
  });

  it("says which reserve moves up", async () => {
    const io = fakeIo({ answers: ["No."], data: { records: shelf } });
    await runReject(["f2"], io);
    expect(io.printed.join("\n")).toContain("r1 moves up from the reserve.");
  });

  it("says when the shelf has no reserve", async () => {
    const io = fakeIo({ answers: ["No."], data: { records: shelf.slice(0, 10) } });
    await runReject(["f2"], io);
    expect(io.printed.join("\n")).toContain("has no reserve left");
  });

  it("changes nothing for a story that is already rejected", async () => {
    const old: Rejection = { id: "f2", reviewer: "Tony", date: "2026-12-02", reason: "Old." };
    const io = fakeIo({ answers: ["No."], data: { records: shelf, rejections: [old] } });
    await runReject(["f2"], io);
    expect(io.written.size).toBe(0);
    expect(io.printed.join("\n")).toContain("already rejected");
  });
});
