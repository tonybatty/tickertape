import { pathToFileURL } from "node:url";
import { checkRef } from "../src/guard.js";

/** Reads GITHUB_REF, prints the message and returns 1 if the ref is not the one that is published. */
export function main(_args: string[], env: Record<string, string | undefined>): number {
  const result = checkRef(env["GITHUB_REF"] ?? "");
  if (result.ok) return 0;
  console.error(result.message);
  return 1;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exit(main(process.argv.slice(2), process.env));
}
