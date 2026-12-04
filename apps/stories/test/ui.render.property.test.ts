import { renderToString } from "@vue/server-renderer";
import fc from "fast-check";
import { createSSRApp, h } from "vue";
import { describe, expect, it } from "vitest";
import type { Offer } from "../src/choose.js";
import { Dock } from "../src/ui/dock.js";
import { FailureNotice } from "../src/ui/notice.js";
import { OfferNotice } from "../src/ui/offer.js";

const html = (component: object, props: Record<string, unknown>): Promise<string> =>
  renderToString(createSSRApp({ render: () => h(component as never, props) }));

const clean = (text: string): void => {
  expect(text).not.toMatch(/\b(null|undefined|NaN)\b/);
  expect(text).not.toMatch(/<button[^>]*>\s*<\/button>/);
};

describe("rendered states", () => {
  // Feature: story-dispenser, Property 22: Rendered states hold no null and no dead button
  it("Property 22: the Dock holds three radios, one switch and one button", async () => {
    for (const darkTales of [true, false]) {
      const text = await html(Dock, { darkTales });
      clean(text);
      expect(text.match(/class="length-option"/g)).toHaveLength(3);
      expect(text).not.toContain("disabled");
      expect(text.match(/role="switch"/g)).toHaveLength(1);
      expect(text).toContain(`aria-checked="${darkTales}"`);
      expect(text).not.toContain('class="slot"');
      expect(text).toContain("How long do you have?");
      expect(text).toContain("Print story");
      expect(text).toContain(darkTales ? ">On<" : ">Off<");
      expect(text.match(/<input type="radio"/g)).toHaveLength(3);
      for (const unit of [">minute<", ">minutes<"]) expect(text).toContain(unit);
    }
  });

  it("Property 22: the Offer and the failure notice hold no null and no empty button", async () => {
    const choice = fc.record({ shelf: fc.constantFrom(1 as const, 3 as const, 5 as const), darkTales: fc.boolean(), label: fc.stringMatching(/^Print [a-z ]{3,30}$/) });
    const offer = fc.record({
      reason: fc.constantFrom("no-dark" as const, "empty-shelf" as const, "empty-build" as const),
      title: fc.stringMatching(/^[A-Z][a-z ]{3,30}\.$/),
      choices: fc.array(choice, { maxLength: 2 }),
    });
    await fc.assert(
      fc.asyncProperty(offer, async (o: Offer) => {
        const text = await html(OfferNotice, { offer: o });
        clean(text);
        expect(text).toContain('role="status"');
        expect(text.match(/<button/g) ?? []).toHaveLength(o.choices.length);
      }),
      { numRuns: 100 },
    );
    const failure = await html(FailureNotice, {});
    clean(failure);
    expect(failure).toContain("The story could not be laid out.");
    expect(failure).toContain("<ol>");
  });
});
