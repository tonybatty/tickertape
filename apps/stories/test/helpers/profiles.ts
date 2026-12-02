import { PROFILE_58MM, PROFILE_80MM, type PrinterProfile } from "@tickertape/core";

export const P384: PrinterProfile = PROFILE_58MM.printer;
export const P576: PrinterProfile = PROFILE_80MM.printer;
/** 512 dots of paper on a 576 dot head. */
export const P512: PrinterProfile = { ...PROFILE_80MM.printer, paperWidth: 512 };
export const WIDTHS: readonly PrinterProfile[] = [P384, P512, P576];
