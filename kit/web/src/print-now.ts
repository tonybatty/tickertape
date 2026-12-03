// Print now (print-now spec): a scheduled job opens a page with `print=now` and the page prints by itself.
// These are the small pure parts both apps share. How printing itself works is not changed.

export const PRINT_NOW = "now";

/** True only for the exact value `now`. */
export const wantsPrintNow = (search: string): boolean => new URLSearchParams(search).get("print") === PRINT_NOW;

/** The shelf of `shelf=1|3|5`, and 5 for a missing or any other value. */
export function shelfFromSearch(search: string): 1 | 3 | 5 {
  const value = new URLSearchParams(search).get("shelf");
  return value === "1" ? 1 : value === "3" ? 3 : 5;
}

/** The address as a path, with `print=now` taken out of the query. Other parameters and the hash stay. */
export function withoutPrintNow(href: string): string {
  const url = new URL(href);
  if (url.searchParams.get("print") === PRINT_NOW) url.searchParams.delete("print");
  return url.pathname + url.search + url.hash;
}

export interface PrintNowStart {
  address: { href: string };
  history: { replaceState(data: unknown, unused: string, url: string): void };
  run(): Promise<unknown>;
}

/**
 * One per page, held at module level. The returned function runs `run` once when the address has Print_Now,
 * then takes `print=now` out of the address, also when the job throws. It returns true when it ran.
 * A second call in the same page (a double mount) does nothing.
 */
export function createPrintNow(): (o: PrintNowStart) => Promise<boolean> {
  let started = false;
  return async (o) => {
    if (started || !wantsPrintNow(new URL(o.address.href).search)) return false;
    started = true;
    try {
      await o.run();
    } catch {
      // A failed job does not stop the clean-up: a reload must not print again.
    } finally {
      try {
        o.history.replaceState(null, "", withoutPrintNow(o.address.href));
      } catch {
        // An address that cannot change is left as it is.
      }
    }
    return true;
  };
}
