import type { Page } from "playwright";

export interface LayoutFacts {
  /** The document is wider than the window by this many pixels (0 when it fits). */
  sidewaysOverflow: number;
  /** The smallest button, as width and height, and its label. */
  smallestButton: { width: number; height: number; label: string } | null;
  /** The Dock rectangle, or null when there is none. */
  dock: { top: number; bottom: number } | null;
  /** The bottom of the page heading and intro, in window coordinates. */
  headBottom: number;
  /** The window height. */
  windowHeight: number;
}

/** Measured facts about the page. They help the eye. They do not replace looking at the pictures. */
export function measureLayout(page: Page): Promise<LayoutFacts> {
  return page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll("button")).filter((b) => b.getBoundingClientRect().width > 0);
    let smallest: LayoutFacts["smallestButton"] = null;
    for (const b of buttons) {
      const r = b.getBoundingClientRect();
      if (smallest === null || r.width * r.height < smallest.width * smallest.height) {
        smallest = { width: Math.round(r.width), height: Math.round(r.height), label: (b.textContent ?? "").trim().slice(0, 40) };
      }
    }
    const dock = document.querySelector('[data-testid="dock"]')?.getBoundingClientRect();
    const head = document.querySelector(".page-head")?.getBoundingClientRect();
    return {
      sidewaysOverflow: Math.max(0, document.documentElement.scrollWidth - window.innerWidth),
      smallestButton: smallest,
      dock: dock === undefined ? null : { top: Math.round(dock.top), bottom: Math.round(dock.bottom) },
      headBottom: Math.round(head?.bottom ?? 0),
      windowHeight: window.innerHeight,
    };
  });
}
