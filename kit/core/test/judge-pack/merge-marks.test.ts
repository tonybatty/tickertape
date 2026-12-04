import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ROOT, git } from "./repo.js";

// Feature: readme-hero-and-titles, Property 5: no committed file has a merge conflict mark. Validates: Requirement 5.2
describe("Property 5: no leftover merge marks", () => {
  it("has no line starting with '<<<<<<< ', exactly '=======', or starting with '>>>>>>> ' in any committed text file", () => {
    const files = git("ls-files", "-z")
      .split("\0")
      .filter((f) => f !== "" && !f.split("/").includes("node_modules"));
    const found: string[] = [];
    for (const file of files) {
      let buffer: Buffer;
      try {
        buffer = readFileSync(join(ROOT, file));
      } catch {
        continue; // a file deleted in the working tree
      }
      if (buffer.includes(0)) continue; // binary
      buffer
        .toString("utf8")
        .split(/\r?\n/)
        .forEach((line, i) => {
          if (line.startsWith("<<<<<<< ") || line === "=======" || line.startsWith(">>>>>>> ")) found.push(`${file}:${i + 1}`);
        });
    }
    expect(found).toEqual([]);
  });
});
