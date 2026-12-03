import { describe, expect, it } from "vitest";
import { createPrintNow, type UsbLike } from "@tickertape/web";
import { fakeFetcher } from "../fakes/fake-fetcher.js";
import { fakePage } from "../fakes/fake-page.js";

// Feature: print-now, Properties 1, 3, 4, 5, 9 for the Morning Paper. No network: the fetcher is a fake.

/** A small pretend navigator.usb with one printer that is allowed or not. It records calls and bytes. The chooser throws. */
function createFakeUsb(known: boolean) {
  const log: string[] = [];
  let bytes = 0;
  const config = { configurationValue: 1, interfaces: [{ interfaceNumber: 0, alternates: [{ interfaceClass: 7, endpoints: [{ endpointNumber: 1, direction: "out" as const, type: "bulk" as const }] }] }] };
  const device = {
    vendorId: 1,
    productId: 2,
    configuration: null,
    configurations: [config],
    open: async () => void log.push("open"),
    selectConfiguration: async () => undefined,
    claimInterface: async () => undefined,
    transferOut: async (_e: number, data: Uint8Array) => {
      bytes += data.length;
      return { status: "ok" as const, bytesWritten: data.length };
    },
    close: async () => void log.push("close"),
  };
  const usb: UsbLike = {
    getDevices: async () => {
      log.push("getDevices");
      return known ? [device] : [];
    },
    requestDevice: () => {
      log.push("requestDevice");
      throw new Error("requestDevice was called");
    },
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  };
  return { usb, log, received: () => bytes };
}

function page(known: boolean) {
  const fake = createFakeUsb(known);
  return { fake, ...fakePage({ env: { usb: fake.usb, isSecureContext: true }, fetcher: fakeFetcher([{ kind: "throw" }]) }) };
}

describe("the Morning Paper with print=now", () => {
  it("waits for the paper, then prints once on the allowed printer", async () => {
    const { fake, paper } = page(true);
    const state = await paper.printNow();
    expect(state.kind).toBe("done");
    expect(paper.printing.fallbackNote.value).toBe(false);
    expect(fake.log.filter((l) => l === "open")).toHaveLength(1);
    expect(fake.log).not.toContain("requestDevice");
    expect(fake.received()).toBeGreaterThan(0);
    expect(fake.log).toContain("close");
  });

  it("falls back to the on-screen printer with the note when no printer is allowed", async () => {
    const { fake, paper } = page(false);
    await paper.printNow();
    expect(paper.printing.fallbackNote.value).toBe(true);
    expect(paper.printing.receiptShown.value).toBe(true);
    expect(fake.received()).toBe(0);
    expect(fake.log).not.toContain("requestDevice");
  });

  it("starts once for two mounts and cleans the address", async () => {
    const { fake, paper } = page(true);
    const start = createPrintNow();
    let href = "https://x.test/paper/?print=now&a=1";
    const o = {
      address: {
        get href() {
          return href;
        },
      },
      history: { replaceState: (_d: unknown, _u: string, url: string) => void (href = new URL(url, href).href) },
      run: () => paper.printNow(),
    };
    await Promise.all([start(o), start(o)]);
    expect(fake.log.filter((l) => l === "open")).toHaveLength(1);
    expect(href).toBe("https://x.test/paper/?a=1");
  });
});

describe("the Morning Paper without print=now", () => {
  it("does not print or read the printer list by itself", async () => {
    const { fake, paper } = page(true);
    await paper.opened;
    expect(paper.printing.job.value.kind).toBe("idle");
    expect(paper.printing.fallbackNote.value).toBe(false);
    expect(fake.log).toEqual([]);
  });
});
