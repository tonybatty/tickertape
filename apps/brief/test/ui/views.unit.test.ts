import { renderToString } from "@vue/server-renderer";
import { describe, expect, it } from "vitest";
import { createSSRApp, h } from "vue";
import { keyFor } from "../../src/receipt/store.js";
import type { PaperResult } from "../../src/receipt/types.js";
import { App } from "../../src/ui/App.js";
import { FitsPanel } from "../../src/ui/FitsPanel.js";
import { TEXT } from "../../src/ui/text.js";
import { fakePage } from "../fakes/fake-page.js";
import { fakeStorage } from "../fakes/fake-storage.js";

const render = (component: unknown, props: Record<string, unknown>) => renderToString(createSSRApp({ render: () => h(component as never, props) }));

function clean(html: string): void {
  for (const bad of ["null", "undefined", "NaN"]) expect(html.includes(`>${bad}<`) || html.includes(` ${bad} `), bad).toBe(false);
  expect(/<button[^>]*>\s*<\/button>/.test(html)).toBe(false);
}

describe("the views", () => {
  it("renders the Desk on a first visit", async () => {
    const { paper } = fakePage();
    const html = await render(App, { paper, onSurface: () => {}, siteHref: "/tickertape/" });
    clean(html);
    for (const id of ["print-button", "print-bar", "screen-paper"]) expect(html).toContain(`data-testid="${id}"`);
    // The intro and the page title are in index.html (spec no-flash, requirement 2.1); kit/web/test/look-script.unit.test.ts checks them.
    expect(html).toContain("Phone the dentist");
    expect(html).toContain("Buy milk");
    expect(html).toContain("London");
    for (const label of [TEXT.printPaper, TEXT.useLocation, TEXT.addTodo, TEXT.remove, TEXT.lengthLabel, TEXT.placeLabel]) expect(html).toContain(label);
    // The profile has no partial cutter, so the setting is not offered.
    expect(html).not.toContain(TEXT.cutBetweenStubs);
  });

  it("renders a saved list and the haunt look", async () => {
    const storage = fakeStorage({ [keyFor("todos")]: JSON.stringify(["Post the parcel"]), [keyFor("haunt")]: "true" });
    const { paper } = fakePage({ storage });
    const html = await render(App, { paper, onSurface: () => {}, siteHref: "/tickertape/" });
    clean(html);
    expect(html).toContain("Post the parcel");
    expect(html).not.toContain("Phone the dentist");
    expect(html).toContain("haunt");
  });

  it("renders each Fit state and the overrun", async () => {
    const result = {
      ok: true,
      document: { version: "1", parts: [] },
      page: {} as never,
      fits: [
        { part: "masthead", state: "full", reason: null },
        { part: "sky", state: "shortened", reason: "Yesterday's answer left out to save paper." },
        { part: "note", state: "left-out", reason: "Nothing typed." },
      ],
      lengthCm: 64.2,
      overBudget: 4.2,
    } as unknown as PaperResult;
    const html = await render(FitsPanel, { paper: result, budgetCm: 60 });
    clean(html);
    for (const t of ["64.2", "4.2"]) expect(html).toContain(t);
    expect(html).not.toContain("<h2");
    expect(html).not.toContain("<li");
    expect(html).not.toContain("What fits");
    clean(await render(FitsPanel, { paper: null, budgetCm: 60 }));
  });

  it("renders each job state without blanks", async () => {
    const { paper } = fakePage();
    for (const job of [{ kind: "idle" }, { kind: "drawing" }, { kind: "sending", accepted: 1, total: 2 }, { kind: "done" }, { kind: "failed", reason: "unplugged" }]) {
      paper.printing.job.value = job as never;
      clean(await render(App, { paper, onSurface: () => {}, siteHref: "/tickertape/" }));
    }
  });
});

describe("the Daily Haunt switch", () => {
  it("is named, shows its state, and sets the Halloween look", async () => {
    const off = fakePage();
    let html = await render(App, { paper: off.paper, onSurface: () => {}, siteHref: "/tickertape/" });
    expect(html).toContain(TEXT.hauntLabel);
    expect(html).toContain('role="switch"');
    expect(html).toContain('aria-checked="false"');
    expect(html).not.toContain('class="desk haunt"');
    off.paper.setHaunt(true);
    html = await render(App, { paper: off.paper, onSurface: () => {}, siteHref: "/tickertape/" });
    expect(html).toContain('aria-checked="true"');
    expect(html).toContain('class="desk haunt"');
  });

  it("follows the release flag by default, and a saved choice wins", () => {
    expect(fakePage({ release: true }).paper.haunt.value).toBe(true);
    expect(fakePage({ release: false }).paper.haunt.value).toBe(false);
    expect(fakePage({ release: true, storage: fakeStorage({ [keyFor("haunt")]: "false" }) }).paper.haunt.value).toBe(false);
    expect(fakePage({ release: false, storage: fakeStorage({ [keyFor("haunt")]: "true" }) }).paper.haunt.value).toBe(true);
  });
});
