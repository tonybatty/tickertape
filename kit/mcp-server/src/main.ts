import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createServer } from "./server.js";

// Standard output carries the protocol, so nothing else is written to it.
await createServer().connect(new StdioServerTransport());
