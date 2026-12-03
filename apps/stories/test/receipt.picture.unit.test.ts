import { renderToString } from "@vue/server-renderer";
import { cleanForPrint, loadStories } from "@tickertape/story-library";
import { createSSRApp, h } from "vue";
import { describe, expect, it } from "vitest";
import { buildReceipt } from "../src/receipt/index.js";
import { receiptParts } from "../src/receipt/parts.js";
import { setSupplement } from "../src/receipt/supplement.js";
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

type ImagePart = { name: string; image: { data: string; width: number }; alignment: string };
const platesIn = (story: ShownStory, paper: { width: number; columns: number }): ImagePart[] =>
  (setSupplement(story, paper).parts as ImagePart[]).filter((p) => p.image.data === picture.wide.data || p.image.data === picture.narrow.data);

describe("the picture on the story receipt", () => {
  // Feature: story-pictures, Property 5: A story with no picture prints as before
  it("Property 5: a story with no picture has no plate and no stand-in", () => {
    expect(platesIn(plain, { width: 576, columns: 72 })).toEqual([]);
    expect(platesIn(plain, { width: 384, columns: 48 })).toEqual([]);
    const parts = receiptParts(plain) as Part[];
    expect(parts.slice(-3).map((p) => p.name)).toEqual(["textLine", "stub", "cut"]);
  });

  // Feature: story-pictures, Property 6: The plate sits after the head, before the title, and is centred
  // Feature: story-supplement, Property 4: Pictures, or none
  it("Property 6: the head comes first, then the plate, then the caption and the title", () => {
    const parts = receiptParts(withPicture, { width: 576, columns: 72 }) as Part[];
    expect(parts[0]!.name).toBe("image");
    expect(parts[1]).toMatchObject({ name: "image", alignment: "center", image: { data: picture.wide.data } });
    expect(parts[2]!.name).toBe("image");
    expect(setSupplement(withPicture, { width: 576, columns: 72 }).lines).toEqual(setSupplement(plain, { width: 576, columns: 72 }).lines);
  });

  // Feature: story-pictures, Property 7: The plate fits the paper
  it("Property 7: a 576 dot head gets the 80 mm plate and a narrower head the 58 mm plate, and both build", () => {
    expect(platesIn(withPicture, { width: 576, columns: 72 })).toMatchObject([{ image: { width: 544 } }]);
    expect(platesIn(withPicture, { width: 512, columns: 64 })).toMatchObject([{ image: { width: 352 } }]);
    expect(platesIn(withPicture, { width: 384, columns: 48 })).toMatchObject([{ image: { width: 352 } }]);
    for (const printer of [P384, P512, P576]) expect(buildReceipt(withPicture, printer).ok).toBe(true);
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
