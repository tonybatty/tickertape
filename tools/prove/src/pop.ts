import type { Page } from "playwright";

// Samples the boxes of the text nodes of a page over its first second (spec font-loading, design "Measuring a pop").

export interface Sample {
  id: number;
  text: string;
  w: number;
  h: number;
  family: string;
  /** Whether the Grenze face was loaded at the time of the sample. */
  grenze: boolean;
}

/** Runs in the page from document start. Fills `window.__pop` with one array of samples per animation frame. */
export const POP_INIT = `(() => {
  const ids = new WeakMap();
  let next = 1;
  const log = [];
  window.__pop = log;
  const start = performance.now();
  const walk = () => {
    if (!document.body) return [];
    const out = [];
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const text = (n.data || "").trim();
      if (!text) continue;
      const el = n.parentElement;
      if (!el || el.closest("script,style,noscript,canvas")) continue;
      range.selectNodeContents(n);
      const r = range.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (!ids.has(n)) ids.set(n, next++);
      const cs = getComputedStyle(el);
      out.push({ id: ids.get(n), text, w: r.width, h: r.height, family: cs.fontFamily, grenze: document.fonts.check('600 24px "Tickertape Grenze"') });
    }
    return out;
  };
  const tick = () => {
    log.push(walk());
    if (performance.now() - start < 1200) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();`;

export async function samplePage(page: Page, url: string): Promise<Sample[][]> {
  await page.addInitScript(POP_INIT);
  await page.goto(url);
  await page.waitForFunction(() => (window as unknown as { __pop: unknown[] }).__pop.length > 5);
  await page.waitForTimeout(1400);
  return page.evaluate(() => (window as unknown as { __pop: Sample[][] }).__pop);
}

export interface Pop {
  id: number;
  text: string;
  what: "size" | "face";
  detail: string;
}

/** Nodes whose box or face changed after they first showed. A node whose text changes is not counted. */
export function pops(frames: Sample[][]): Pop[] {
  const first = new Map<number, Sample>();
  const changed = new Set<number>();
  const found: Pop[] = [];
  const reported = new Set<string>();
  for (const frame of frames) {
    for (const s of frame) {
      const f = first.get(s.id);
      if (f === undefined) {
        first.set(s.id, s);
        if (s.family.includes("Tickertape Grenze") && !s.grenze) found.push({ id: s.id, text: s.text, what: "face", detail: "first shown before the font was loaded" });
        continue;
      }
      if (f.text !== s.text) {
        changed.add(s.id);
        continue;
      }
      if (changed.has(s.id)) continue;
      if (Math.abs(f.w - s.w) > 0.5 || Math.abs(f.h - s.h) > 0.5) {
        const key = `${s.id}:size`;
        if (!reported.has(key)) {
          reported.add(key);
          found.push({ id: s.id, text: s.text, what: "size", detail: `${f.w.toFixed(1)}x${f.h.toFixed(1)} became ${s.w.toFixed(1)}x${s.h.toFixed(1)}` });
        }
      }
    }
  }
  return found;
}
