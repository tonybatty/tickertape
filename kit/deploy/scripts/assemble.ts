import { pathToFileURL } from "node:url";
import { assembleArtifact, type ArtifactSources } from "../src/artifact.js";
import type { FileMap } from "../src/types.js";
import { readBuildVersion, stampPage, VERSION_TOKEN } from "../src/version.js";
import { isFolder, readFolder, writeFolder } from "./files.js";

const DEFAULTS = ["site/dist", "apps/stories/dist", "apps/brief/dist", "out/pages"];
const NAMES = ["site", "stories", "paper"] as const;

/**
 * Read the three dist folders and write the Artifact.
 * Arguments, in order: the site dist, the stories dist, the paper dist, the output folder.
 * Returns the exit code. It prints a plain message and never a stack trace.
 */
export function main(args: string[], env: Record<string, string | undefined>): number {
  const [siteDist, storiesDist, paperDist, out] = DEFAULTS.map((d, i) => args[i] ?? d) as [string, string, string, string];
  const folders = [siteDist, storiesDist, paperDist];

  const version = readBuildVersion(env, () => new Date());
  if (!version.ok) {
    console.error(`${version.message} Then run the assembly again.`);
    return 1;
  }

  const read: Array<FileMap | null> = [];
  for (const [i, folder] of folders.entries()) {
    const files = isFolder(folder) ? readFolder(folder) : {};
    if (Object.keys(files).length === 0) {
      console.log(`Notice: ${folder} is missing or empty, so a placeholder page was written for the ${NAMES[i]} build.`);
      read.push(null);
      continue;
    }
    if (!("index.html" in files)) {
      console.error(`The folder ${folder} has files but no index.html. Fix that build and run the assembly again. Nothing was written.`);
      return 1;
    }
    for (const [path, content] of Object.entries(files)) {
      if (path.endsWith(".html") && typeof content === "string" && content.includes(VERSION_TOKEN)) {
        const stamped = stampPage(content, version.value);
        if (stamped.ok) files[path] = stamped.value;
      }
    }
    read.push(files);
  }

  const sources: ArtifactSources = { site: read[0]!, stories: read[1]!, paper: read[2]! };
  const result = assembleArtifact(sources, version.value);
  if (!result.ok) {
    console.error(`${result.message} Nothing was written.`);
    return 1;
  }
  writeFolder(out, result.files);
  console.log(`Wrote ${Object.keys(result.files).length} files to ${out}.`);
  return 0;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exit(main(process.argv.slice(2), process.env));
}
