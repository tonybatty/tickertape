import { runFetch } from "../src/commands/fetch.js";
import { nodeIo } from "./io.js";

// The one place that uses the network.
async function fetchText(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return await response.text();
}

process.exitCode = await runFetch(process.argv.slice(2), nodeIo(), fetchText);
