import type { Downloader } from "../save.js";
import type { StorageLike } from "../settings.js";
import type { UsbLike } from "../usb-like.js";

// The few browser objects the page needs (browser-printing, Requirements 9, 14 and 20). Each takes
// the browser object as an argument, with the real one as the default, so a test can pass a
// stand-in. No decision is made here.

interface LinkLike {
  href: string;
  download: string;
  click(): void;
  remove(): void;
}
interface DownloadGlobals {
  document: { createElement(tag: "a"): LinkLike; body: { appendChild(child: never): unknown } };
  URL: { createObjectURL(blob: never): string; revokeObjectURL(url: string): void };
  Blob: new (parts: unknown[], options: { type: string }) => unknown;
}

export function browserDownloader(g: DownloadGlobals = globalThis as unknown as DownloadGlobals): Downloader {
  return {
    download(name, mime, bytes): void {
      const url = g.URL.createObjectURL(new g.Blob([bytes], { type: mime }) as never);
      try {
        const link = g.document.createElement("a");
        link.href = url;
        link.download = name;
        g.document.body.appendChild(link as never);
        link.click();
        link.remove();
      } finally {
        g.URL.revokeObjectURL(url);
      }
    },
  };
}

/** The storage with every throw turned into nothing. A missing storage reads as empty and drops writes. */
export function browserStorage(storage?: StorageLike): StorageLike {
  let held: StorageLike | undefined;
  try {
    held = storage ?? globalThis.localStorage;
  } catch {
    held = undefined;
  }
  return {
    getItem(key) {
      try {
        return held?.getItem(key) ?? null;
      } catch {
        return null;
      }
    },
    setItem(key, value) {
      try {
        held?.setItem(key, value);
      } catch {
        // shortcut: a refused write is dropped, so the choice is lost on reload.
      }
    },
    removeItem(key) {
      try {
        held?.removeItem?.(key);
      } catch {
        // an old key that cannot be removed is read again next time and removed then
      }
    },
  };
}

export function browserUsb(nav: { usb?: unknown } | undefined = globalThis.navigator as unknown as { usb?: unknown } | undefined): UsbLike | undefined {
  try {
    return (nav?.usb as UsbLike | undefined) ?? undefined;
  } catch {
    return undefined;
  }
}

/** The shape `detectSupport` takes. */
export function browserEnv(scope: { navigator?: { usb?: unknown }; isSecureContext?: boolean } = globalThis as never): {
  usb?: unknown;
  isSecureContext: boolean;
} {
  const usb = browserUsb(scope.navigator);
  return { ...(usb !== undefined ? { usb } : {}), isSecureContext: scope.isSecureContext === true };
}

/** True when the device asks for less motion. False when it cannot be read. */
export function browserReducedMotion(win: { matchMedia?: (query: string) => { matches: boolean } } = globalThis as never): boolean {
  try {
    return win.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
  } catch {
    return false;
  }
}

/**
 * Scrolls the page once, smoothly, so the printer is at the top of the screen, when it is out of view as a print starts
 * (the Morning Paper on a phone, where the printer sits below the form). A printer already in the upper half of the screen does not move
 * the page. Reduced motion jumps instead of gliding. The page never follows the paper after this (downward-feed spec, Requirement 2.2).
 */
export function showPrinter(
  doc: { querySelector(selector: string): { getBoundingClientRect(): { top: number; bottom: number }; scrollIntoView(o: { behavior: "auto" | "smooth"; block: "start" }): void } | null },
  win: { matchMedia(query: string): { matches: boolean }; innerHeight: number },
): void {
  const printer = doc.querySelector(".tt-press");
  if (printer === null) return;
  const { top, bottom } = printer.getBoundingClientRect();
  // In view: the top in the upper half, or the 150 px body and the first 48 px of paper all in the window (print-controls spec, 4.1).
  if (top >= 0 && bottom > 0 && (top < win.innerHeight / 2 || top + 198 <= win.innerHeight)) return;
  const reduced = win.matchMedia("(prefers-reduced-motion: reduce)").matches;
  printer.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
}
