import { isDeepStrictEqual } from "node:util";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { contextFor } from "../../src/components/context.js";
import { toCustomPart } from "../../src/components/define.js";
import { BAND_MM } from "../../src/components/sizes.js";
import { defineSkin } from "../../src/components/skin.js";
import { everydaySkinData, halloweenSkinData } from "../../src/components/skins.js";
import type { AcceptedSkin, ComponentContext, ComponentDefinition, ComponentOption, Skin } from "../../src/components/types.js";
import type { CustomPartDefinition } from "../../src/expand.js";
import { expand } from "../../src/expand.js";
import { layout } from "../../src/layout/layout.js";
import type { LayoutNote, Page, PrinterProfile } from "../../src/layout/types.js";
import { standardRegistry } from "../../src/parts/index.js";
import { diffBitmaps, type Bitmap } from "../../src/raster/bitmap.js";
import { bodyFont } from "../../src/raster/fonts/faces.js";
import { render } from "../../src/raster/render.js";
import type { ReceiptDocument } from "../../src/types.js";
import { CURRENT_VERSION } from "../../src/version.js";
import { optionsArbitrary } from "./arbitraries.js";
import { findInkBand } from "./inkBand.js";

export const TEST_WIDTHS = [384, 512, 576] as const;
export type TestWidth = (typeof TEST_WIDTHS)[number];

const RUNS = 100;

/** 8 dots per mm, the body face. 512 dots sits on a 576 dot head, so the Placement_Offset is 32. */
export function profileFor(width: TestWidth): PrinterProfile {
  return {
    paperWidth: width,
    dotsPerMm: 8,
    cutterMm: 5,
    bandLimit: 255,
    printHeadWidth: width === 512 ? 576 : width,
    font: bodyFont,
  };
}

const INVISIBLE = new Set(["\u00AD", "\u200B", "\u200C", "\u200D", "\u2060", "\uFEFF", "\u0085", "\u2028", "\u2029"]);
const isGap = (character: string): boolean => /\s/u.test(character) || INVISIBLE.has(character);
const clean = (text: string): string =>
  Array.from(text)
    .filter((character) => !isGap(character))
    .map((character) => (character >= "A" && character <= "Z" ? character.toLowerCase() : character))
    .join("");

/** The text items of a Page in reading order, with spaces, breaks and invisible characters removed. */
export function readingText(page: Page): string {
  return page.placedItems
    .filter((item) => item.kind === "text")
    .map((item, index) => ({ item, index }))
    .sort((a, b) => a.item.y - b.item.y || a.item.x - b.item.x || a.index - b.index)
    .map(({ item }) => clean(item.text ?? ""))
    .join("");
}

const hasNote = (notes: readonly LayoutNote[], kinds: readonly string[]): boolean => notes.some((note) => kinds.includes(note.kind));

const allStrings = (definition: ComponentDefinition, options: Record<string, unknown>): string[] => [...definition.textOf(options)];
const isSupported = (text: string): boolean => Array.from(text).every((character) => bodyFont.characters.has(character) || isGap(character));

function isSubsequence(needle: string, haystack: string): boolean {
  let at = 0;
  for (const character of Array.from(haystack)) {
    if (at < needle.length && character === needle[at]) at += 1;
  }
  return at === needle.length;
}

/** The words of `textOf`, cleaned, leaving out any word that holds a character the font lacks. */
function expectedWords(definition: ComponentDefinition, options: Record<string, unknown>): string[] {
  return allStrings(definition, options)
    .flatMap((text) => text.split(/\s+/u))
    .filter((word) => isSupported(word))
    .map(clean)
    .filter((word) => word.length > 0);
}

function deepFreeze<T>(value: T): T {
  if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const inner of Object.values(value)) deepFreeze(inner);
  }
  return value;
}

interface World {
  skin: AcceptedSkin;
  profile: PrinterProfile;
  context: ComponentContext;
  part: CustomPartDefinition;
  width: TestWidth;
}

type Run = { page: Page; document: ReceiptDocument };

function boxOf(page: Page): { width: number; height: number } {
  if (page.placedItems.length === 0) return { width: 0, height: 0 };
  const left = Math.min(...page.placedItems.map((item) => item.x));
  const right = Math.max(...page.placedItems.map((item) => item.x + item.width));
  const top = Math.min(...page.placedItems.map((item) => item.y));
  const bottom = Math.max(...page.placedItems.map((item) => item.y + item.height));
  return { width: right - left, height: bottom - top };
}

function shapeOf(page: Page) {
  return {
    lines: page.plainText.split("\n").length,
    total: page.totalLengthMm,
    ys: [...new Set(page.placedItems.map((item) => item.y))].sort((a, b) => a - b),
  };
}

/** One option set of each wrong kind, one wrong thing at a time, with the text the error must hold. */
function badVariants(definition: ComponentDefinition, options: Record<string, unknown>): { label: string; options: Record<string, unknown>; mention: string }[] {
  const variants: { label: string; options: Record<string, unknown>; mention: string }[] = [
    { label: "an unknown option", options: { ...options, bogus: 1 }, mention: "bogus" },
  ];
  const wrongKind = (option: ComponentOption): unknown => {
    switch (option.kind) {
      case "text":
        return 42;
      case "integer":
        return "x";
      case "boolean":
        return "yes";
      case "choice":
        return "no-such-choice";
      case "rows":
        return "x";
    }
  };
  for (const option of definition.options) {
    variants.push({ label: `a wrong kind for ${option.name}`, options: { ...options, [option.name]: wrongKind(option) }, mention: option.name });
    if (option.required) {
      const { [option.name]: _removed, ...rest } = options;
      variants.push({ label: `${option.name} missing`, options: rest, mention: option.name });
    }
    if (option.kind === "text") {
      variants.push({ label: `${option.name} too long`, options: { ...options, [option.name]: "x".repeat(option.max + 1) }, mention: option.name });
    }
    if (option.kind === "integer") {
      variants.push({ label: `${option.name} over its limit`, options: { ...options, [option.name]: option.max + 1 }, mention: option.name });
    }
    if (option.kind === "rows") {
      variants.push({ label: `too many ${option.name}`, options: { ...options, [option.name]: Array.from({ length: option.max + 1 }, () => ({})) }, mention: option.name });
      variants.push({ label: `a bad field in ${option.name}`, options: { ...options, [option.name]: Array.from({ length: Math.max(1, option.min) }, () => ({ bogusField: 1 })) }, mention: "bogusField" });
    }
  }
  return variants;
}

const DEFAULT_SKINS: readonly Skin[] = [everydaySkinData, halloweenSkinData];

/**
 * Runs every generated check on one piece, in one skin, at one paper width, and returns a
 * message for each check that failed. It never throws. `describeComponent` turns an empty
 * list into a pass. The harness tests call it on good and broken fakes.
 */
export function componentFailures(
  definition: ComponentDefinition,
  skinData: Skin,
  width: TestWidth,
  skins: readonly Skin[] = DEFAULT_SKINS,
  only?: number,
): string[] {
  const failures: string[] = [];
  const tag = `[${definition.name}, ${skinData.id} skin, ${width} dots]`;

  // Requirements 2.1, 2.4 and 7.8: a definition with a missing field fails before any property runs.
  const missing: string[] = [];
  if (typeof definition.name !== "string" || definition.name === "") missing.push("name");
  if (typeof definition.description !== "string" || definition.description === "") missing.push("description");
  if (!Array.isArray(definition.options)) missing.push("options");
  if (!Array.isArray(definition.skinFields)) missing.push("skinFields");
  if (typeof definition.build !== "function") missing.push("build");
  if (typeof definition.textOf !== "function") missing.push("textOf");
  if (typeof definition.sample !== "object" || definition.sample === null) missing.push("sample");
  const wider = definition.widerPaper;
  if (typeof wider !== "object" || wider === null || (wider.behaviour !== "fills" && wider.behaviour !== "keeps-size")) {
    missing.push("widerPaper.behaviour");
  } else if (typeof wider.says !== "string" || wider.says.trim() === "") {
    missing.push("widerPaper.says (it is empty)");
  }
  if (missing.length > 0) return [`definition incomplete ${tag}: ${missing.join(", ")}`];

  const worlds = new Map<string, World>();
  const worldFor = (data: Skin, at: TestWidth): World => {
    const key = `${data.id}/${at}`;
    const known = worlds.get(key);
    if (known) return known;
    const accepted = defineSkin(data, [definition]);
    if (!accepted.ok) throw new Error(`skin refused: ${accepted.errors.map((error) => error.message).join(" ")}`);
    const profile = profileFor(at);
    const context = contextFor(profile);
    if (!context.ok) throw new Error(`profile refused: ${context.message}`);
    const world = { skin: accepted.skin, profile, context: context.context, part: toCustomPart(definition, accepted.skin), width: at };
    worlds.set(key, world);
    return world;
  };

  let home: World;
  try {
    home = worldFor(skinData, width);
  } catch (error) {
    return [`skin ${tag}: ${(error as Error).message}`];
  }

  const documentOf = (options: Record<string, unknown>, extra: unknown[] = []) => ({
    version: CURRENT_VERSION,
    parts: [{ name: definition.name, ...options }, ...extra],
  });

  const lay = (world: World, source: unknown, budget?: number): Run => {
    const expanded = expand(source, [world.part], standardRegistry, undefined, world.context);
    if (!expanded.ok) throw new Error(`expand failed: ${expanded.errors.map((e) => e.message).join(" | ")}`);
    const document = expanded.document as unknown as ReceiptDocument;
    const laid = layout(document, world.profile, budget === undefined ? {} : { lengthBudgetMm: budget });
    if (!laid.ok) throw new Error(`layout failed on ${laid.field}: ${laid.message}`);
    return { page: laid.page, document };
  };

  const draw = (world: World, page: Page): Bitmap => {
    const drawn = render(page, world.profile);
    if (!drawn.ok) throw new Error(`render failed: ${drawn.error.message}`);
    return drawn.bitmap;
  };

  const check = (property: number, name: string, arbitrary: fc.Arbitrary<Record<string, unknown>>, test: (options: Record<string, unknown>) => void): void => {
    if (only !== undefined && only !== property) return;
    const details = fc.check(
      fc.property(arbitrary, (options) => {
        test(options);
      }),
      { numRuns: RUNS },
    );
    if (details.failed) {
      const reason = details.errorInstance instanceof Error ? details.errorInstance.message : String(details.errorInstance);
      failures.push(`${name} ${tag}: ${reason} (options ${JSON.stringify(details.counterexample?.[0])}, seed ${details.seed})`);
    }
  };

  const valid = optionsArbitrary(definition);
  const validSupported = optionsArbitrary(definition, true);
  const supportedOnly = (options: Record<string, unknown>) => allStrings(definition, options).every(isSupported);

  // Feature: component-library, Property 1: A piece never fails on valid options
  check(1, "valid options never fail", valid, (options) => {
    const world = home;
    const { page } = lay(world, documentOf(options));
    draw(world, page);
    if (supportedOnly(options) && hasNote(page.layoutReport, ["unsupported-character"])) {
      throw new Error("layout reported an unsupported character for supported text");
    }
  });

  // Feature: component-library, Property 2: A piece stays inside the paper
  check(2, "inside the paper", valid, (options) => {
    const { page } = lay(home, documentOf(options));
    const offset = Math.floor((home.profile.printHeadWidth - home.profile.paperWidth) / 2);
    for (const item of page.placedItems) {
      if (item.x < offset || item.x + item.width > offset + home.profile.paperWidth) {
        throw new Error(`an item lies from ${item.x} to ${item.x + item.width}, outside ${offset} to ${offset + home.profile.paperWidth}`);
      }
    }
    const clamped = page.layoutReport.find((note) => note.kind === "truncated" && note["truncation"] === "indent");
    if (clamped) throw new Error("the piece asked for an indent past the edge, and layout had to cut it back");
  });

  // Feature: component-library, Property 3: A piece loses no words
  check(3, "no words lost", valid, (options) => {
    const { page } = lay(home, documentOf(options));
    if (hasNote(page.layoutReport, ["truncated", "column-dropped", "part-removed"])) return;
    const words = expectedWords(definition, options);
    const reading = readingText(page);
    if (!isSubsequence(words.join(""), reading)) {
      throw new Error(`the words ${JSON.stringify(words)} are not all in the printed text ${JSON.stringify(reading)}`);
    }
  });

  // Feature: component-library, Property 4: A piece leaves its input unchanged
  check(4, "input unchanged", valid, (options) => {
    const source = documentOf(options);
    const before = structuredClone({ source, options, context: home.context });
    const frozen = deepFreeze(structuredClone({ source, options, context: home.context }));
    try {
      home.part.expand(frozen.options, frozen.context);
      const expanded = expand(frozen.source, [home.part], standardRegistry, undefined, frozen.context);
      if (!expanded.ok) throw new Error(`expand failed: ${expanded.errors.map((e) => e.message).join(" | ")}`);
      layout(expanded.document as unknown as ReceiptDocument, home.profile);
    } catch (error) {
      throw new Error(`it changed or could not read its frozen input: ${(error as Error).message}`);
    }
    if (!isDeepStrictEqual(frozen, before)) throw new Error("the document, options or context are not equal to their clones");
  });

  // Feature: component-library, Property 5: Wider paper never makes a piece taller
  check(5, "never taller on wider paper", valid, (options) => {
    const wide = lay(home, documentOf(options)).page;
    for (const narrowWidth of TEST_WIDTHS.filter((candidate) => candidate < width)) {
      const narrow = lay(worldFor(skinData, narrowWidth), documentOf(options)).page;
      if (hasNote(narrow.layoutReport, ["column-dropped", "truncated", "image-scaled", "qr-scaled", "qr-unfit"])) continue;
      if (wide.totalLengthMm > narrow.totalLengthMm + 1e-9) {
        throw new Error(`it is ${wide.totalLengthMm} mm at ${width} dots but ${narrow.totalLengthMm} mm at ${narrowWidth} dots`);
      }
    }
  });

  // Feature: component-library, Property 6: A piece that keeps its size keeps it
  if (definition.widerPaper.behaviour === "keeps-size" && width > 384) {
    check(6, "keeps its size", valid, (options) => {
      const wide = boxOf(lay(home, documentOf(options)).page);
      const narrow = boxOf(lay(worldFor(skinData, 384), documentOf(options)).page);
      if (wide.width !== narrow.width || wide.height !== narrow.height) {
        throw new Error(`it is ${wide.width} by ${wide.height} dots at ${width} dots but ${narrow.width} by ${narrow.height} at 384 dots`);
      }
    });
  }

  // Feature: component-library, Property 9: A skin never changes the shape
  const reference = skins[0];
  if (reference !== undefined && reference.id !== skinData.id) {
    check(9, "same shape in each skin", valid, (options) => {
      const mine = shapeOf(lay(home, documentOf(options)).page);
      const theirs = shapeOf(lay(worldFor(reference, width), documentOf(options)).page);
      if (!isDeepStrictEqual(mine, theirs)) {
        throw new Error(`the rows differ from the ${reference.id} skin: ${JSON.stringify(mine)} against ${JSON.stringify(theirs)}`);
      }
    });
  }

  // Feature: component-library, Property 11: Marks print
  check(11, "marks print", validSupported, (options) => {
    const { page } = lay(home, documentOf(options));
    if (hasNote(page.layoutReport, ["unsupported-character"])) throw new Error("layout reported an unsupported character");
    const wanted = allStrings(definition, options).join("").split("?").length - 1;
    const found = page.plainText.split("?").length - 1;
    if (found > wanted) throw new Error(`the page holds ${found} question marks, but the options hold ${wanted}`);
  });

  // Feature: component-library, Property 12: No near-solid band longer than 20 mm
  check(12, "no black slab", valid, (options) => {
    const { page } = lay(home, documentOf(options));
    const band = findInkBand(draw(home, page), BAND_MM * home.context.dotsPerMm, 8, 0.85);
    if (band) throw new Error(`a near-solid band of ${BAND_MM} mm or more starts at ${band.x},${band.y}`);
  });

  // Feature: component-library, Property 13: The same document gives the same dots
  check(13, "same dots", valid, (options) => {
    const first = lay(home, documentOf(options)).page;
    const second = lay(home, documentOf(options)).page;
    if (!isDeepStrictEqual(first, second)) throw new Error("two layouts of the same document differ");
    const diff = diffBitmaps(draw(home, first), draw(home, second));
    if (!diff.equal) throw new Error("two renders of the same page differ");
  });

  // Feature: component-library, Property 14: A priority keeps or removes a piece whole
  check(14, "priority keeps a piece whole", valid, (options) => {
    const filler = { name: "textLine", priority: 50, text: [{ text: "filler text", bold: false }] };
    const withPriority = { ...options, priority: 10 };
    const { page } = lay(home, documentOf(withPriority, [filler]), 1);
    const removed = page.layoutReport.some((note) => note.kind === "part-removed" && note.path.length === 2 && note.path[0] === "parts" && note.path[1] === 0);
    if (removed) {
      const fillerOnly = lay(home, { version: CURRENT_VERSION, parts: [filler] }).page;
      if (page.placedItems.length > fillerOnly.placedItems.length) throw new Error("part-removed was reported but some of the piece is still on the page");
      return;
    }
    const full = lay(home, documentOf(withPriority)).page;
    if (hasNote(page.layoutReport, ["truncated", "column-dropped"])) return;
    if (!isSubsequence(expectedWords(definition, options).join(""), readingText(page)) && isSubsequence(expectedWords(definition, options).join(""), readingText(full))) {
      throw new Error("the piece was cut down without a part-removed note");
    }
  });

  // Feature: component-library, Property 15: A bad option gives a clear error
  check(15, "bad options", valid, (options) => {
    for (const variant of badVariants(definition, options)) {
      let result;
      try {
        result = expand(documentOf(variant.options), [home.part], standardRegistry, undefined, home.context);
      } catch (error) {
        throw new Error(`expand threw for ${variant.label}: ${(error as Error).message}`);
      }
      if (result.ok) throw new Error(`expand accepted ${variant.label}`);
      const error = result.errors.find((candidate) => candidate.path.join("/") === "parts/0");
      if (!error) throw new Error(`no error at the path of the piece for ${variant.label}`);
      if (!error.message.includes(definition.name) || !error.message.includes(variant.mention)) {
        throw new Error(`the error for ${variant.label} does not name "${definition.name}" and "${variant.mention}": ${error.message}`);
      }
    }
  });

  return failures;
}

/** The properties the generated checks cover, with their titles from design.md. */
export const COMPONENT_PROPERTIES: readonly { n: number; title: string }[] = [
  { n: 1, title: "A piece never fails on valid options" },
  { n: 2, title: "A piece stays inside the paper" },
  { n: 3, title: "A piece loses no words" },
  { n: 4, title: "A piece leaves its input unchanged" },
  { n: 5, title: "Wider paper never makes a piece taller" },
  { n: 6, title: "A piece that keeps its size keeps it" },
  { n: 9, title: "A skin never changes the shape" },
  { n: 11, title: "Marks print" },
  { n: 12, title: "No near-solid band longer than 20 mm" },
  { n: 13, title: "The same document gives the same dots" },
  { n: 14, title: "A priority keeps or removes a piece whole" },
  { n: 15, title: "A bad option gives a clear error" },
];

/** Registers one test per property for each skin and paper width. Each runs 100 cases. */
export function describeComponent(definition: ComponentDefinition, skins: readonly Skin[] = DEFAULT_SKINS): void {
  describe(`${definition.name}: generated checks`, () => {
    for (const skin of skins) {
      for (const width of TEST_WIDTHS) {
        for (const { n, title } of COMPONENT_PROPERTIES) {
          // Property 6 only applies to a piece that keeps its size, on paper wider than 384 dots.
          if (n === 6 && !(definition.widerPaper?.behaviour === "keeps-size" && width > 384)) continue;
          // Property 9 compares against the first skin, so the first skin has nothing to compare.
          if (n === 9 && (skins[0] === undefined || skins[0].id === skin.id)) continue;
          it(
            `Property ${n}: ${title} (${skin.id} skin at ${width} dots)`,
            () => {
              const failures = componentFailures(definition, skin, width, skins, n);
              expect(failures, failures.join("\n")).toEqual([]);
            },
            180_000,
          );
        }
      }
    }
  });
}
