// USB vendor IDs of makers whose printers speak ESC/POS (browser-printing, Requirement 12.5).
// The IDs are best-known and not proven. They only narrow the browser's chooser, and a device with
// a printer interface (class 0x07) is found first whatever its vendor ID is.
// The evidence is from `usb.ids` (the Linux USB ID list), version 2026.11.25, read from
// `hwdb.d/usb.ids` in the systemd repository on 1 December 2026.
// "product listed" means that list names a thermal or receipt printer under that vendor.
// "owner only" means it names the vendor and no printer.
// The MUNBYN ITPP047 is not here. It is not in `usb.ids`, and it may report its own ID or an Epson one.
// Star Micronics (0x0519) is left out because Star printers are out of scope.

export interface UsbVendor {
  readonly vendorId: number;
  readonly maker: string;
  readonly evidence: string;
}

export const USB_VENDORS: readonly UsbVendor[] = [
  { vendorId: 0x04b8, maker: "Seiko Epson", evidence: "usb.ids names the owner. Epson's ESC/POS is the reference for every other maker." },
  { vendorId: 0x1504, maker: "Bixolon", evidence: "usb.ids, product listed: SRP-350II Thermal Receipt Printer" },
  { vendorId: 0x1d90, maker: "Citizen", evidence: "usb.ids, product listed: Thermal Receipt Printer [CT-E351]" },
  { vendorId: 0x2730, maker: "Citizen", evidence: "usb.ids, product listed: CT-S2000 Thermal Printer" },
  { vendorId: 0x0dd4, maker: "Custom Engineering", evidence: "usb.ids, product listed: K80 80mm Thermal Printer" },
  { vendorId: 0x154f, maker: "SNBC", evidence: "usb.ids, owner only" },
  { vendorId: 0x0416, maker: "Winbond Electronics", evidence: "usb.ids, owner only. Budget 58 mm printers are said to reuse it. Not checked here." },
  { vendorId: 0x0fe6, maker: "ICS Advent", evidence: "usb.ids, owner only. Budget printers are said to reuse it. Not checked here." },
  { vendorId: 0x28e9, maker: "GDMicroelectronics", evidence: "usb.ids, owner only. Budget printers are said to reuse it. Not checked here." },
];
