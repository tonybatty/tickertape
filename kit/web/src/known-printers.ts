import type { StorageLike } from "./settings.js";
import type { UsbDeviceLike } from "./usb-like.js";

// The one list of printers the kit knows (printer-settings spec, Requirement 3.1). A known printer sets its
// paper and print width the moment it connects. Any other printer is asked once, and the answer is remembered.

export interface KnownPrinter {
  readonly name: string;
  /** USB vendor and product pairs. Empty while no reliable public source names them. */
  readonly ids: readonly { readonly vendorId: number; readonly productId: number }[];
  /** A printer that reports its own name is also recognised by it (the maker or product name contains this, any case). */
  readonly reportedName?: RegExp;
  readonly paperMm: 58 | 80;
  readonly printWidth: 384 | 576;
  readonly source: string;
}

export const KNOWN_PRINTERS: readonly KnownPrinter[] = [
  {
    name: "MUNBYN ITPP047",
    // TODO for Tony: the USB IDs of the ITPP047 are not in any public source this was built from. The vendor's driver
    // pages and help centre (support.munbyn.com, article "Receipt Printer (ITPP047)") list no vendor or product ID,
    // `usb.ids` has no entry, and the FCC filing (fccid.io, 2A5LY-ITPP047) has none. Read them from chrome://usb-internals
    // or `system_profiler SPUSBDataType` on the real printer and add the pair here. Until then the printer is
    // recognised by the name it reports, and a printer that reports none goes through the "Which paper" question.
    ids: [],
    reportedName: /itpp\s?-?047|munbyn/i,
    paperMm: 80,
    printWidth: 576,
    source: "MUNBYN ITPP047 data sheet: 80 mm paper, 576 dots (72 mm).",
  },
];

/** Four lower-case hex digits, so the same printer always gives the same key. */
const hex4 = (n: number): string => (n & 0xffff).toString(16).padStart(4, "0");

/** `vendorId:productId`, for example `04b8:0e28`. */
export const printerKey = (device: Pick<UsbDeviceLike, "vendorId" | "productId">): string => `${hex4(device.vendorId)}:${hex4(device.productId)}`;

export function lookupPrinter(device: Pick<UsbDeviceLike, "vendorId" | "productId" | "productName" | "manufacturerName">): KnownPrinter | null {
  for (const printer of KNOWN_PRINTERS) {
    if (printer.ids.some((id) => id.vendorId === device.vendorId && id.productId === device.productId)) return printer;
    const said = `${device.manufacturerName ?? ""} ${device.productName ?? ""}`;
    if (printer.reportedName?.test(said) === true) return printer;
  }
  return null;
}

export interface PaperChoice {
  paperMm: 58 | 80;
  printWidth: 384 | 576;
}

const choiceKey = (key: string): string => `tickertape.printer.${key}`;

/** The remembered choice for a printer, or null. A storage that throws or holds anything else gives null. */
export function loadChoice(storage: StorageLike | undefined, key: string): PaperChoice | null {
  try {
    const text = storage?.getItem(choiceKey(key));
    if (typeof text !== "string") return null;
    const value = JSON.parse(text) as { paperMm?: unknown; printWidth?: unknown } | null;
    if (value?.paperMm === 58 && value.printWidth === 384) return { paperMm: 58, printWidth: 384 };
    if (value?.paperMm === 80 && value.printWidth === 576) return { paperMm: 80, printWidth: 576 };
    return null;
  } catch {
    return null;
  }
}

export function saveChoice(storage: StorageLike | undefined, key: string, choice: PaperChoice): void {
  try {
    storage?.setItem(choiceKey(key), JSON.stringify(choice));
  } catch {
    // shortcut: a refused write is dropped, so the question comes again next visit.
  }
}

/** The width in dots for a paper: 384 for 58 mm, 576 for 80 mm. */
export const choiceFor = (paperMm: 58 | 80): PaperChoice => (paperMm === 58 ? { paperMm: 58, printWidth: 384 } : { paperMm: 80, printWidth: 576 });
