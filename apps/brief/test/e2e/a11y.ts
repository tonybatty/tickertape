import type { Page } from "playwright";

// Keyboard and screen reader facts read out of Chromium. No decisions of an app are made here.
// This file is copied, unchanged, to `apps/stories/test/helpers/a11y.ts` and `apps/brief/test/e2e/a11y.ts`,
// because an app's tests may not import from another package's folder. The polish spec (Design) says so.

export interface Stop {
  /** The place of the element among all elements of the page, so two stops are the same element only if this matches. */
  index: number;
  tag: string;
  name: string;
  tabindex: number | null;
  /** True when the element has a visible outline or shadow while it has focus. */
  focusVisible: boolean;
}

const CONTROLS =
  'a[href], button, input:not([type="hidden"]), select, textarea, summary, [role="switch"], [tabindex]:not([tabindex="-1"])';

/** Presses Tab from the top of the page until focus comes back to the first stop or leaves the page. */
export async function tabThrough(page: Page, max = 80): Promise<Stop[]> {
  await page.evaluate(() => {
    (document.activeElement as HTMLElement | null)?.blur();
    window.scrollTo(0, 0);
  });
  const stops: Stop[] = [];
  for (let i = 0; i < max; i += 1) {
    await page.keyboard.press("Tab");
    const stop = await page.evaluate<Stop | null>(() => {
      const el = document.activeElement as HTMLElement | null;
      if (el === null || el === document.body || el === document.documentElement) return null;
      const labelled = (el.getAttribute("aria-labelledby") ?? "")
        .split(/\s+/)
        .map((id) => document.getElementById(id)?.textContent ?? "")
        .join(" ");
      const labels = Array.from((el as HTMLInputElement).labels ?? []).map((l) => l.textContent ?? "").join(" ");
      const name = (el.getAttribute("aria-label") ?? labelled ?? labels ?? "") || labels || el.textContent || el.getAttribute("title") || "";
      const style = getComputedStyle(el);
      const outline = style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0;
      const shadow = style.boxShadow !== "none" && style.boxShadow !== "";
      const attr = el.getAttribute("tabindex");
      return {
        index: Array.from(document.querySelectorAll("*")).indexOf(el),
        tag: el.tagName.toLowerCase(),
        name: name.replace(/\s+/g, " ").trim(),
        tabindex: attr === null ? null : Number(attr),
        focusVisible: outline || shadow,
      };
    });
    if (stop === null) break;
    if (stops.length > 0 && stop.index === stops[0]!.index) break;
    stops.push(stop);
  }
  return stops;
}

/** The place, among all elements, of each visible Control that Tab should reach. */
export function visibleControls(page: Page): Promise<number[]> {
  return page.evaluate((selector) => {
    const all = Array.from(document.querySelectorAll("*"));
    return Array.from(document.querySelectorAll<HTMLElement>(selector))
      .filter((el) => {
        if ((el as HTMLButtonElement).disabled === true) return false;
        if (el.closest('[aria-hidden="true"], [hidden], [inert]') !== null) return false;
        if (el.closest("noscript") !== null) return false;
        // The content of a closed <details> is not shown, so Tab does not reach it until the summary is opened.
        const closed = el.closest("details:not([open])");
        if (closed !== null && !(el.tagName === "SUMMARY" && el.parentElement === closed)) return false;
        const rect = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        return rect.width > 0 && rect.height > 0 && style.visibility !== "hidden" && style.display !== "none";
      })
      .map((el) => all.indexOf(el));
  }, CONTROLS);
}

const ROLES = "button|link|switch|checkbox|textbox|combobox|radio|searchbox|slider|spinbutton|tab|menuitem|option";

/** Every Control of the accessibility tree that has no name, or a name with no letter or digit. */
export async function unnamed(page: Page): Promise<string[]> {
  const tree = await page.locator("body").ariaSnapshot();
  const bare = new RegExp(`^\\s*- (?:${ROLES})(?: \\[[^\\]]*\\])*:?\\s*$`);
  const named = new RegExp(`^\\s*- (?:${ROLES}) "([^"]*)"`);
  return tree.split("\n").filter((line) => {
    if (bare.test(line)) return true;
    const match = named.exec(line);
    return match !== null && !/[\p{L}\p{N}]/u.test(match[1]!);
  });
}

/** The whole accessibility tree, as text. */
export const tree = (page: Page): Promise<string> => page.locator("body").ariaSnapshot();

/** Every canvas that is not inside an `aria-hidden="true"` element. It should be none. */
export const readableCanvases = (page: Page): Promise<number> =>
  page.evaluate(() => Array.from(document.querySelectorAll("canvas")).filter((c) => c.closest('[aria-hidden="true"]') === null).length);

/** Presses Tab until the focused element has this name, up to `max` times. Returns false if it never does. */
export async function tabTo(page: Page, name: string | RegExp, max = 80): Promise<boolean> {
  for (let i = 0; i < max; i += 1) {
    await page.keyboard.press("Tab");
    const current = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (el === null) return "";
      const labels = Array.from((el as HTMLInputElement).labels ?? []).map((l) => l.textContent ?? "").join(" ");
      return (el.getAttribute("aria-label") ?? (labels || el.textContent || "")).replace(/\s+/g, " ").trim();
    });
    if (typeof name === "string" ? current === name : name.test(current)) return true;
  }
  return false;
}
