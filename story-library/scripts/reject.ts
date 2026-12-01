import { runReject } from "../src/commands/reject.js";
import { nodeIo } from "./io.js";

process.exitCode = await runReject(process.argv.slice(2), nodeIo());
