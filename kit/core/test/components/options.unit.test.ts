import { describe, expect, it } from "vitest";
import { checkOptions } from "../../src/components/options.js";
import type { ComponentOption } from "../../src/components/types.js";

const options: readonly ComponentOption[] = [
  { name: "title", kind: "text", required: true, min: 1, max: 10, description: "t" },
  { name: "size", kind: "integer", required: false, min: 0, max: 5, description: "s" },
  { name: "loud", kind: "boolean", required: false, description: "l" },
  { name: "align", kind: "choice", required: false, values: ["left", "right"], description: "a" },
  {
    name: "rows",
    kind: "rows",
    required: false,
    min: 1,
    max: 3,
    description: "r",
    fields: [{ name: "text", kind: "text", required: true, min: 1, max: 5, description: "x" }],
  },
];
const definition = { name: "demo", options };

const messageOf = (value: unknown): string => {
  try {
    checkOptions(definition, value);
  } catch (error) {
    return (error as Error).message;
  }
  return "";
};

describe("checkOptions (Requirements 2.5, 2.6)", () => {
  it("accepts valid options, with and without a priority", () => {
    expect(() => checkOptions(definition, { title: "Hi" })).not.toThrow();
    expect(() => checkOptions(definition, { title: "Hi", size: 5, loud: true, align: "left", rows: [{ text: "a" }], priority: 0 })).not.toThrow();
    expect(() => checkOptions(definition, { title: "Hi", priority: 100 })).not.toThrow();
  });

  it("names the piece and the option for an unknown name", () => {
    const message = messageOf({ title: "Hi", colour: "red" });
    expect(message).toContain("demo");
    expect(message).toContain("colour");
    expect(message).toContain("title");
  });

  it("names the piece and the option for a wrong kind", () => {
    for (const [name, value] of [["title", 4], ["size", "x"], ["size", 1.5], ["loud", "yes"], ["align", "up"], ["rows", "x"]] as const) {
      const message = messageOf({ title: "Hi", [name]: value });
      expect(message, name).toContain("demo");
      expect(message, name).toContain(`"${name}"`);
    }
  });

  it("names the piece and the option for a value over its limit", () => {
    const message = messageOf({ title: "x".repeat(11) });
    expect(message).toContain("demo");
    expect(message).toContain("title");
    expect(message).toContain("1 to 10");
    expect(message).toContain("11");
    expect(messageOf({ title: "Hi", size: 6 })).toContain("size");
  });

  it("names a missing required option", () => {
    const message = messageOf({});
    expect(message).toContain("demo");
    expect(message).toContain("title");
  });

  it("refuses a rows count out of range and a bad field inside a row", () => {
    expect(messageOf({ title: "Hi", rows: [] })).toContain("rows");
    expect(messageOf({ title: "Hi", rows: [{ text: "a" }, { text: "a" }, { text: "a" }, { text: "a" }] })).toContain("rows");
    const inside = messageOf({ title: "Hi", rows: [{ text: "toolong" }] });
    expect(inside).toContain("rows");
    expect(inside).toContain("text");
    expect(inside).toContain("row 1");
    expect(messageOf({ title: "Hi", rows: [{ text: "a", extra: 1 }] })).toContain("extra");
    expect(messageOf({ title: "Hi", rows: [{}] })).toContain("text");
  });

  it("accepts a priority that is an integer from 0 to 100 and refuses others", () => {
    for (const bad of [-1, 101, 1.5, "10", null]) {
      expect(messageOf({ title: "Hi", priority: bad }), String(bad)).toContain("priority");
    }
  });
});
