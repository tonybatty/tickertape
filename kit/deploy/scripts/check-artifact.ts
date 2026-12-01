import { pathToFileURL } from "node:url";
import { checkArtifact } from "../src/artifact.js";
import { isFolder, readFolder } from "./files.js";

/** Check the Artifact folder in the first argument (default `out/pages`). Returns 1 if there is any defect. */
export function main(args: string[], _env: Record<string, string | undefined>): number {
  const folder = args[0] ?? "out/pages";
  if (!isFolder(folder)) {
    console.error(`The folder ${folder} does not exist. Run the assembly first, then check again.`);
    return 1;
  }
  const defects = checkArtifact(readFolder(folder));
  if (defects.length === 0) {
    console.log(`The Artifact in ${folder} has no defects.`);
    return 0;
  }
  for (const d of defects) console.error(`${d.kind}: ${d.file}: ${d.detail}`);
  console.error(`${defects.length} defect(s) found. Fix them and build again.`);
  return 1;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exit(main(process.argv.slice(2), process.env));
}
