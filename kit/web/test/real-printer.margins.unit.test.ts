import { CURRENT_VERSION, type ReceiptDocument } from "@tickertape/core";
import { describe, expect, it } from "vitest";
import { GENERIC_58MM, MUNBYN_ITPP047, runJob, type Transport } from "../src/index.js";

// Feature: real-paper, Properties 1 and 2 on the two real printer profiles, through runJob and a recording fake printer.

const document = {
  version: CURRENT_VERSION,
  parts: [{ name: "textLine", text: [{ text: "53 words, Dark tale, 1 min", bold: false }] }],
} as unknown as ReceiptDocument;

async function sent(profile: typeof MUNBYN_ITPP047): Promise<number[]> {
  const chunks: Uint8Array[] = [];
  const transport: Transport = {
    id: "fake",
    open: async () => ({ ok: true }),
    send: async (chunk) => {
      chunks.push(chunk);
      return { ok: true };
    },
    close: async () => {},
  };
  const state = await runJob({ document, profile, transport, onState: () => {} });
  expect(state.kind).toBe("done");
  return chunks.flatMap((chunk) => [...chunk]);
}

describe.each([
  ["80 mm MUNBYN", MUNBYN_ITPP047, 576],
  ["58 mm generic", GENERIC_58MM, 384],
])("%s", (_name, profile, width) => {
  it("asks for 5 mm of head and 20 mm of tail", () => {
    expect(profile.escpos).toMatchObject({ headFeedMm: 5, tailFeedMm: 20 });
  });

  it("starts with ESC @, a 40 dot feed and a Band, and ends with a 160 dot feed and the cut", async () => {
    const bytes = await sent(profile);
    expect(bytes.slice(0, 5)).toEqual([0x1b, 0x40, 0x1b, 0x4a, 40]);
    expect(bytes.slice(5, 9)).toEqual([0x1d, 0x76, 0x30, 0x00]);
    expect(bytes[9]).toBe(width / 8);
    expect(bytes.slice(-6)).toEqual([0x1b, 0x4a, 160, 0x1d, 0x56, 0x00]);
  });
});
