import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as core from "../../src/index.js";
import { COMPONENTS } from "../../src/components/index.js";
import { readingText } from "../components/describeComponent.js";
import {
  EXAMPLE_PATH,
  ROOT,
  SKILLS_DIR,
  SKILL_NAMES,
  backticked,
  exists,
  parseFrontmatter,
  pieceSections,
  read,
  readJson,
  rootScripts,
  section,
  skillPath,
  workspacePackageNames,
} from "./helpers.js";

const PATH_PREFIXES = [".kiro/", "kit/", "apps/", "story-library/", "site/", "records/", "docs/"];

const skill = (name: string) => {
  const text = read(skillPath(name));
  const front = parseFrontmatter(text);
  if (front === null) throw new Error(`${name}: no frontmatter`);
  return { text, ...front };
};

describe("Property 1: Skill files are in the format Kiro reads", () => {
  // Feature: kiro-skills-hooks, Property 1: Skill files are in the format Kiro reads
  it("has exactly the two skill folders, each with a SKILL.md", () => {
    const folders = readdirSync(SKILLS_DIR).sort();
    expect(folders).toEqual([...SKILL_NAMES].sort());
    for (const name of SKILL_NAMES) expect(exists(`.kiro/skills/${name}/SKILL.md`)).toBe(true);
  });

  for (const name of SKILL_NAMES) {
    it(`${name}: frontmatter, size and style`, () => {
      const { text, fields } = skill(name);
      expect(fields["name"]).toBe(name);
      expect(name).toMatch(/^[a-z0-9-]{1,64}$/);
      const description = fields["description"] ?? "";
      expect(description.length).toBeGreaterThan(0);
      expect(description.length).toBeLessThanOrEqual(1024);
      expect(description.toLowerCase()).toContain("use when");
      expect(text.split("\n").length).toBeLessThan(400);
      expect(text).not.toContain("\u2014");
      expect(text).not.toContain("\u2013");
      expect(text).not.toContain("!");
    });
  }
});

describe("Property 2: The pieces section matches the kit", () => {
  // Feature: kiro-skills-hooks, Property 2: The pieces section matches the kit
  const { body } = skill("compose-receipt");
  const pieces = pieceSections(section(body, "Pieces"));

  it("lists every piece of COMPONENTS and no other", () => {
    expect(pieces.map((piece) => piece.name).sort()).toEqual(COMPONENTS.map((definition) => definition.name).sort());
  });

  for (const definition of COMPONENTS) {
    it(`${definition.name}: lists exactly its options, in order`, () => {
      const listed = pieces.find((piece) => piece.name === definition.name);
      expect(listed?.options).toEqual(definition.options.map((option) => option.name));
    });
  }
});

describe("Property 2b: The pieces section gives each option's kind and limits", () => {
  // Feature: kiro-skills-hooks, Property 2: Requirement 2.1
  const { body } = skill("compose-receipt");
  const lines = section(body, "Pieces").split("\n");

  const bulletFor = (piece: string, option: string): string => {
    const start = lines.findIndex((line) => line === `### \`${piece}\``);
    const rest = lines.slice(start + 1);
    const end = rest.findIndex((line) => line.startsWith("### "));
    const found = (end < 0 ? rest : rest.slice(0, end)).find((line) => line.startsWith(`- \`${option}\`:`));
    if (found === undefined) throw new Error(`${piece}.${option} has no bullet`);
    return found;
  };

  const count = (n: number) => n.toLocaleString("en-US");
  const range = (min: number, max: number) => (min === max ? `${count(min)}` : `${count(min)} to ${count(max)}`);

  for (const definition of COMPONENTS) {
    for (const option of definition.options) {
      it(`${definition.name}.${option.name}: kind, limits and required match`, () => {
        const bullet = bulletFor(definition.name, option.name);
        expect(bullet, "required").toContain(option.required ? ", required" : ", optional");
        switch (option.kind) {
          case "text":
            expect(bullet).toContain(`text, ${range(option.min, option.max)} characters`);
            break;
          case "integer":
            expect(bullet).toContain(`${range(option.min, option.max)}`);
            break;
          case "boolean":
            expect(bullet).toContain("true or false");
            break;
          case "choice":
            for (const value of option.values) expect(bullet).toContain(`\`${value}\``);
            if (option.default !== undefined) expect(bullet).toContain(`default \`${option.default}\``);
            break;
          case "rows":
            expect(bullet).toContain(`${range(option.min, option.max)} rows`);
            for (const field of option.fields) expect(bullet).toContain(`\`${field.name}\``);
            break;
        }
      });
    }
  }
});

describe("Property 2c: Each standard part lists exactly its options", () => {
  // Feature: kiro-skills-hooks, Property 2: standard parts
  const { body } = skill("compose-receipt");
  const lines = section(body, "Standard parts").split("\n");

  for (const definition of core.standardPartDefinitions) {
    it(`${definition.name}: option bullets match the kit's options in order`, () => {
      const start = lines.findIndex((line) => line.startsWith(`- \`${definition.name}\`:`));
      expect(start, `${definition.name} is not listed`).toBeGreaterThanOrEqual(0);
      const options: string[] = [];
      for (const line of lines.slice(start + 1)) {
        if (line.startsWith("- ")) break;
        const match = /^ {2}- `([^`]+)`/.exec(line);
        if (match !== null) options.push(match[1]!);
      }
      expect(options).toEqual(definition.options.map((option) => option.name));
    });
  }

  it("gives the image option's four keys", () => {
    const text = lines.join("\n");
    for (const key of ["data", "width", "height", "byteSize"]) expect(text).toContain(`\`${key}\``);
  });
});

describe("Property 3: Every name a skill gives exists", () => {
  // Feature: kiro-skills-hooks, Property 3: Every name a skill gives exists
  const scripts = rootScripts();
  const packages = workspacePackageNames();
  const exported = new Set(Object.keys(core));

  for (const name of SKILL_NAMES) {
    const { text, body } = skill(name);
    const tokens = backticked(text);

    it(`${name}: every path it names is in the repo`, () => {
      const paths = tokens.filter(
        (token) => PATH_PREFIXES.some((prefix) => token.startsWith(prefix)) && !/[<*\s]/.test(token),
      );
      for (const path of paths) expect(exists(path), `${path} is missing`).toBe(true);
    });

    it(`${name}: every pnpm script it names is in package.json`, () => {
      const commands = tokens.filter((token) => token.startsWith("pnpm "));
      for (const command of commands) {
        const script = command.split(/\s+/)[1] ?? "";
        expect(Object.keys(scripts), `pnpm ${script} is not a script`).toContain(script);
      }
    });

    it(`${name}: every package it names is a workspace package`, () => {
      const named = tokens.filter((token) => /^@tickertape\/[a-z-]+$/.test(token));
      for (const pkg of named) expect(packages, `${pkg} is not a package`).toContain(pkg);
    });

    if (name === "compose-receipt") {
      it("every word in the Steps section that looks like a function or value is exported by the core", () => {
        const names = backticked(section(body, "Steps")).filter((token) => /^[A-Za-z]+$/.test(token));
        expect(names.length).toBeGreaterThanOrEqual(6);
        for (const word of names) expect(exported.has(word), `${word} is not exported by kit/core/src/index.ts`).toBe(true);
      });

      it("every standard part it lists is in the standard registry", () => {
        // The first token of each bullet is the part's name. Later tokens name its options.
        const listed = section(body, "Standard parts")
          .split("\n")
          .map((line) => /^- `([A-Za-z]+)`/.exec(line)?.[1])
          .filter((token): token is string => token !== undefined);
        expect(listed.length).toBeGreaterThanOrEqual(2);
        for (const part of listed) expect(core.standardRegistry.names, `${part} is not a standard part`).toContain(part);
      });

      it("names the skins and both widths", () => {
        const skinsText = section(body, "Skins and paper");
        for (const word of ["everydaySkin", "halloweenSkin", "58 mm", "80 mm"]) expect(skinsText).toContain(word);
      });
    }
  }
});

type Doc = { version: string; parts: { name: string }[] };

function run(skinName: "everyday" | "halloween", device: core.DeviceProfile, document: unknown) {
  const skin = skinName === "everyday" ? core.everydaySkin : core.halloweenSkin;
  const context = core.contextFor(device.printer);
  if (!context.ok) throw new Error(context.message);
  const expanded = core.expand(document, core.componentParts(skin), core.standardRegistry, undefined, context.context);
  if (!expanded.ok) throw new Error(`expand: ${JSON.stringify(expanded.errors)}`);
  const checked = core.validate(expanded.document, core.standardRegistry);
  if (!checked.ok) throw new Error(`validate: ${JSON.stringify(checked.errors)}`);
  const laid = core.layout(checked.document as unknown as core.ReceiptDocument, device.printer);
  if (!laid.ok) throw new Error(`layout: ${laid.field}: ${laid.message}`);
  return laid.page;
}

describe("Property 4: The worked example is a valid document", () => {
  // Feature: kiro-skills-hooks, Property 4: The worked example is a valid document
  const example = readJson(EXAMPLE_PATH) as Doc;
  const componentNames = new Set(COMPONENTS.map((definition) => definition.name));

  it("uses at least five pieces and two standard parts", () => {
    const names = new Set(example.parts.map((part) => part.name));
    expect([...names].filter((name) => componentNames.has(name)).length).toBeGreaterThanOrEqual(5);
    expect([...names].filter((name) => core.standardRegistry.names.includes(name)).length).toBeGreaterThanOrEqual(2);
    expect(example.version).toBe(core.CURRENT_VERSION);
  });

  for (const skinName of ["everyday", "halloween"] as const) {
    for (const [label, device] of [["58 mm", core.PROFILE_58MM], ["80 mm", core.PROFILE_80MM]] as const) {
      it(`expands, validates and lays out at ${label} in the ${skinName} skin, with nothing removed`, () => {
        const page = run(skinName, device, example);
        expect(page.layoutReport.filter((note) => note.kind === "part-removed")).toEqual([]);
        expect(readingText(page).length).toBeGreaterThan(0);
      });
    }
  }
});

describe("Property 6: The skill steps run", () => {
  // Feature: kiro-skills-hooks, Property 6: The skill steps run
  const { body } = skill("compose-receipt");
  const steps = section(body, "Steps");

  it("names the steps in the order expand, validate, layout, preview", () => {
    const at = (word: string) => steps.indexOf(word);
    const order = [at("`expand`"), at("`validate`"), at("`layout`"), at("`pnpm receipt:preview")];
    expect(order.every((index) => index >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(at("`componentParts`")).toBeLessThan(at("`expand`"));
    expect(at("`contextFor`")).toBeLessThan(at("`expand`"));
  });

  it("gives a page when those steps run on the example", () => {
    const page = run("everyday", core.PROFILE_80MM, readJson(EXAMPLE_PATH));
    expect(page.placedItems.length).toBeGreaterThan(0);
  });

  it("tells the agent to stop on a failure and never to edit kit/", () => {
    const rules = section(body, "Rules").toLowerCase();
    expect(rules).toContain("stop");
    expect(rules).toContain("quote");
    expect(rules).toContain("never edit `kit/`");
  });
});

describe("Property 7: The start-third-app skill carries the repo's rules", () => {
  // Feature: kiro-skills-hooks, Property 7: The start-third-app skill carries the repo's rules
  const { text } = skill("start-third-app");
  const required = [
    ".kiro/steering/specs.md",
    ".kiro/steering/structure.md",
    ".kiro/steering/tech.md",
    ".kiro/steering/roadmap.md",
    "requirements.md",
    "design.md",
    "tasks.md",
    ".config.kiro",
    ".kiro/specs/story-dispenser/",
    "apps/<name>/",
    "src/receipt/",
    "own name",
    "Tests come before the code",
    "names the requirement",
    "one task each",
    "full test command",
  ];
  for (const phrase of required) {
    it(`holds "${phrase}"`, () => {
      expect(text).toContain(phrase);
    });
  }

  it("holds no instruction to build, deploy, push or edit the roadmap", () => {
    for (const banned of ["pnpm deploy", "gh workflow", "git push", "pnpm build"]) expect(text).not.toContain(banned);
    expect(section(skill("start-third-app").body, "Where to stop").toLowerCase()).toContain("roadmap");
  });

  it("points at the real spec files of the story dispenser", () => {
    for (const file of ["requirements.md", "design.md", "tasks.md"]) expect(exists(`.kiro/specs/story-dispenser/${file}`)).toBe(true);
    expect(ROOT.length).toBeGreaterThan(0);
  });
});
