import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const srcDir = fileURLToPath(new URL("../src", import.meta.url));
const files = readdirSync(srcDir).filter((name) => name.endsWith(".ts"));

const ALLOWED = (specifier: string): boolean =>
  specifier.startsWith("./") ||
  specifier === "@tickertape/core" ||
  specifier === "zod" ||
  specifier.startsWith("@modelcontextprotocol/sdk/");

const BANNED = [/\bfetch\s*\(/, /node:fs/, /node:net/, /node:http/, /node:https/, /node:child_process/, /process\.env/, /writeFile/, /\bworkflow/i, /\bdeploy/i, /\bpush\b/i];

describe("the package files", () => {
  it("Property 8: stay inside the kit", () => {
    // Feature: mcp-server, Property 8: The files stay inside the kit. Validates: Requirements 4.1, 4.2, 4.3
    expect(files.sort()).toEqual(["check.ts", "index.ts", "main.ts", "server.ts"]);
    for (const file of files) {
      const text = readFileSync(join(srcDir, file), "utf8");
      for (const match of text.matchAll(/(?:from|import)\s+["']([^"']+)["']/g)) {
        expect(ALLOWED(match[1]!), `${file} imports ${match[1]}`).toBe(true);
      }
      for (const banned of BANNED) expect(banned.test(text), `${file} matches ${banned}`).toBe(false);
    }
  });
});
