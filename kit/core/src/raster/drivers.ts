import type { Driver } from "./driver.js";
import { fail, type Result } from "./error.js";
import { escposDriver } from "./escpos.js";
import { pngDriver } from "./png.js";

/** The one place that knows every Driver. */
const DRIVERS: Readonly<Record<string, Driver>> = {
  "escpos-raster": escposDriver,
  png: pngDriver,
};

export function getDriver(id: string): Result<{ driver: Driver }> {
  const driver = Object.hasOwn(DRIVERS, id) ? DRIVERS[id] : undefined;
  if (driver === undefined) {
    return fail("unknown-driver", `There is no driver called ${JSON.stringify(id)}. The drivers are ${Object.keys(DRIVERS).join(" and ")}.`);
  }
  return { ok: true, driver };
}
