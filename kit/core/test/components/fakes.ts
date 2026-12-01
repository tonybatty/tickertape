import { line, run } from "../../src/components/text.js";
import type { AcceptedSkin, ComponentDefinition, Skin } from "../../src/components/types.js";
import type { GroupPart } from "../../src/types.js";

const text = (name = "text") =>
  ({ name, kind: "text", required: true, min: 1, max: 60, description: "The text." }) as const;

/** A good fake: one `textLine` of its text. It has no Skin_Fields, so the shipped skins suit it. */
export const goodFake: ComponentDefinition = {
  name: "good",
  description: "One line of text.",
  options: [text()],
  skinFields: [],
  widerPaper: { behaviour: "fills", says: "Text wraps over the whole width." },
  build: (options, skin): GroupPart => ({
    name: "group",
    children: [line([run(String(options["text"]), "body", skin)])],
  }),
  textOf: (options) => [String(options["text"])],
  sample: { text: "Hello there" },
};

const withBuild = (name: string, build: ComponentDefinition["build"], extra: Partial<ComponentDefinition> = {}): ComponentDefinition => ({
  ...goodFake,
  name,
  build,
  ...extra,
});

const group = (...children: GroupPart["children"]): GroupPart => ({ name: "group", children });

export const throwingFake = withBuild("throws", () => {
  throw new Error("this piece always fails");
});

/** Asks for an indent far past the edge. Layout clamps it and reports it. */
export const pastEdgeFake = withBuild("past-edge", (options, skin, context) =>
  group({ ...line([run(String(options["text"]).slice(0, 3) || "x", "body", skin)]), indent: context.columns + 10 }),
);

export const dropsWordFake = withBuild("drops-word", (options, skin) =>
  group(line([run(String(options["text"]).replace(/\S+\s*$/, "") || " ", "body", skin)])),
);

export const mutatingFake = withBuild("mutates", (options, skin) => {
  (options as Record<string, unknown>)["text"] = "changed";
  return group(line([run("changed", "body", skin)]));
});

/** One extra row, only on wide paper. */
export const growsFake = withBuild("grows", (options, skin, context) => {
  const children: GroupPart["children"][number][] = [line([run(String(options["text"]), "body", skin)])];
  if (context.columns > 32) children.push(line([run("extra", "body", skin)]));
  return group(...children);
});

/** Declared `keeps-size`, but its rule row fills the width. */
export const widensFake = withBuild(
  "widens",
  (_options, skin, context) => group(line([run("=".repeat(context.columns), "body", skin)])),
  { widerPaper: { behaviour: "keeps-size", says: "It should keep its size." } },
);

export const noSaysFake = withBuild("no-says", goodFake.build, { widerPaper: { behaviour: "fills", says: "" } });

/** A bar with no indent runs the whole width: a black slab over 20 mm. */
export const slabFake = withBuild("slab", () => group({ name: "bar", value: 5 }));

/** One mark: one line with mark "a", two lines with any other mark. */
export const marksFake: ComponentDefinition = {
  ...goodFake,
  name: "marks",
  skinFields: [{ field: "m", cells: 1, description: "A mark." }],
  build: (options, skin: AcceptedSkin): GroupPart => {
    const mark = skin.marks["marks"]?.["m"] ?? "a";
    const first = line([run(String(options["text"]), "body", skin)]);
    return mark === "a" ? group(first) : group(first, line([run(mark, "body", skin)]));
  },
};

export const marksSkins: [Skin, Skin] = [
  { id: "one", label: "One", roles: { title: { bold: true, upper: false }, heading: { bold: true, upper: false }, body: { bold: false, upper: false } }, marks: { marks: { m: "a" } } },
  { id: "two", label: "Two", roles: { title: { bold: true, upper: false }, heading: { bold: true, upper: false }, body: { bold: false, upper: false } }, marks: { marks: { m: "b" } } },
];

/** A fake with a 2-cell Skin_Field, for the skin tests. */
export const frameFake: ComponentDefinition = {
  ...goodFake,
  name: "frame",
  skinFields: [
    { field: "open", cells: 2, description: "Opening mark." },
    { field: "close", cells: 1, description: "Closing mark." },
  ],
};
