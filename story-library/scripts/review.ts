import { runReview } from "../src/commands/review.js";
import { nodeIo } from "./io.js";

process.exitCode = await runReview(process.argv.slice(2), nodeIo());
