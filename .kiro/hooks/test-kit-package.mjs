// Runs the tests of the one kit package that a saved file belongs to.
// Used by .kiro/hooks/test-kit-on-save.json. Kiro passes the saved path as the first argument.
// Usage: node .kiro/hooks/test-kit-package.mjs [--print] <path>
// --print shows the command and runs nothing. With no path, a JSON payload on stdin may hold file_path or path, at the top or inside tool_input.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// Only these packages hold tests today. kit/station, kit/mcp-server and kit/power are empty.
const PACKAGES = ["core", "web", "deploy"];

/** The package a `.ts` file belongs to, or null. Both `/` and `\` separate folders. */
export function packageOf(path) {
  const normal = String(path).replaceAll("\\", "/");
  const match = /(?:^|\/)kit\/([^/]+)\/.+\.ts$/.exec(normal);
  if (match === null) return null;
  return PACKAGES.includes(match[1]) ? match[1] : null;
}

/** The command that tests the file's package, or null when the file is not in one. */
export function commandFor(path) {
  const pkg = packageOf(path);
  return pkg === null ? null : ["pnpm", "exec", "vitest", "run", `kit/${pkg}/`];
}

function pathFromStdin() {
  try {
    const payload = JSON.parse(readFileSync(0, "utf8"));
    // Top-level fields first, then the tool_input object that a tool-use payload may carry.
    const found = [payload?.file_path, payload?.filePath, payload?.path, payload?.tool_input?.file_path, payload?.tool_input?.path].find(
      (value) => typeof value === "string" && value !== "",
    );
    return found ?? "";
  } catch {
    return "";
  }
}

function main(argv) {
  const print = argv.includes("--print");
  let path = argv.filter((word) => word !== "--print")[0] ?? "";
  if (path === "" || path.includes("{{")) path = pathFromStdin();
  const command = commandFor(path);
  if (command === null) return 0;
  if (print) {
    console.log(command.join(" "));
    return 0;
  }
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
  const run = spawnSync(command[0], command.slice(1), { cwd: root, encoding: "utf8" });
  if (run.error !== undefined) {
    console.error(`The tests did not start: ${run.error.message}. Check that pnpm is installed, then save the file again.`);
    return 1;
  }
  if (run.status === 0) return 0;
  console.error(`${run.stdout ?? ""}${run.stderr ?? ""}`.trim());
  return run.status ?? 1;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exit(main(process.argv.slice(2)));
}
