import { buildArtifact } from "../src/build-artifact.js";

// Builds the pages as the publish workflow does and prints the folder. Used by hand, to look at the result.
console.log(await buildArtifact(process.argv[2] ?? "/tmp/tt-a11y"));
