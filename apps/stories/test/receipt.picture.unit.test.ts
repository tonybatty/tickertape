import { renderToString } from "@vue/server-renderer";
import { cleanForPrint, loadStories } from "@tickertape/story-library";
import { createSSRApp, h } from "vue";
import { describe, expect, it } from "vitest";
import { buildReceipt } from "../src/receipt/index.js";
import { pictureParts, receiptParts } from "../src/receipt/parts.js";
import type { ShownStory } from "../src/story.js";
import { Cover } from "../src/ui/cover.js";
import { storyPicture } from "../../../story-library/scripts/picture-assets.js";
import { renderStoriesModule } from "../vite/stories-module.js";
import { P384, P512, P576 } from "./helpers/profiles.js";

type Part = { name: string; [key: string]: unknown };

const base = loadStories({ release: false }).find((s) => s.id === "aesop-the-dog-and-the-shadow")!;
const plain: ShownStory = { ...base, words: 60 };
const picture = storyPicture(base.id)!;
const withPicture: ShownStory = { ...plain, picture };

describe("the picture on the story receipt", () => {
  // Feature: story-pictures, Property 5: A story with no picture prints as before
  it("Property 5: a story with no picture has no image part and no extra part", () => {
    const names = (receiptParts(plain) as Part[]).map((p) => p.name);
    expect(names).not.toContain("image");
    expect(pictureParts(plain, { width: 576, columns: 72 })).toEqual([]);
    expect(names.slice(0, 2)).toEqual(["masthead", "textLine"]);
  });

  // Feature: story-pictures, Property 6: The plate sits after the masthead, with its caption
  it("Property 6: the plate comes after the masthead, then the caption, then a blank line, then the title", () => {
    const parts = receiptParts(withPicture, { width: 576, columns: 72 }) as Part[];
    expect(parts.slice(0, 5).map((p) => p.name)).toEqual(["masthead", "image", "textLine", "blankLine", "textLine"]);
    expect((parts[2]!["text"] as { text: string }[])[0]!.text).toBe("Harrison Weir, 1867");
    expect((parts[4]!["text"] as { text: string }[])[0]!.text).toBe(plain.title);
    expect(parts[1]!["alignment"]).toBe("center");
  });

  // Feature: story-pictures, Property 7: The plate fits the paper
  it("Property 7: a 576 dot head gets the 80 mm plate and a narrower head the 58 mm plate, and both build", () => {
    expect(pictureParts(withPicture, { width: 576, columns: 72 })[0]).toMatchObject({ image: { width: 544 } });
    expect(pictureParts(withPicture, { width: 512, columns: 64 })[0]).toMatchObject({ image: { width: 352 } });
    expect(pictureParts(withPicture, { width: 384, columns: 48 })[0]).toMatchObject({ image: { width: 352 } });
    for (const printer of [P384, P512, P576]) expect(buildReceipt(withPicture, printer).ok).toBe(true);
  });

  it("changes no word of the story, its title or its byline", () => {
    const text = (story: ShownStory): string[] =>
      (receiptParts(story) as Part[]).filter((p) => p.name === "textLine" || p.name === "dropCap").map((p) => JSON.stringify(p));
    const picturePart = JSON.stringify((receiptParts(withPicture) as Part[]).find((p) => p.name === "textLine"));
    expect(text(withPicture).filter((t) => t !== picturePart)).toEqual(text(plain));
  });
});

describe("the cover", () => {
  const html = (story: ShownStory): Promise<string> => renderToString(createSSRApp({ render: () => h(Cover, { story }) }));

  // Feature: story-pictures, Property 8: The cover shows the picture and the title
  it("Property 8: shows the picture with the caption as its text alternative, and the title", async () => {
    const text = await html(withPicture);
    expect(text).toContain(`alt="Harrison Weir, 1867"`);
    expect(text).toContain("data:image/png;base64,");
    expect(text).toContain(plain.title);
  });

  it("shows the title only when the story has no picture", async () => {
    const text = await html(plain);
    expect(text).not.toContain("<img");
    expect(text).toContain(plain.title);
  });
});

describe("the stories module", () => {
  // Feature: story-pictures, Property 9: Only a story with a usable picture carries one
  it("Property 9: adds the picture to a story that has one and leaves the others alone", () => {
    const other = loadStories({ release: false }).find((s) => s.id === "saki-the-open-window")!;
    const module = renderStoriesModule([base, other], storyPicture);
    const shown = JSON.parse(module.slice("export default ".length, -1)) as ShownStory[];
    expect(shown[0]!.picture?.caption).toBe("Harrison Weir, 1867");
    expect(shown[1]!.picture).toBeUndefined();
    expect(shown[1]!.text).toBe(cleanForPrint(other.text));
  });
});
