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
