import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { expect, it } from "vitest";
import { helloDocument } from "./support.js";

const root = fileURLToPath(new URL("../../..", import.meta.url));

it("Property 9: the config in the README starts the real server", async () => {
  // Feature: mcp-server, Property 9: The real config starts the real server. Validates: Requirements 1.2, 5.1, 5.4
  // The example entry is in the README, because the build may not write .kiro/settings/mcp.json.
  const readme = readFileSync(`${root}/kit/mcp-server/README.md`, "utf8");
  const config = JSON.parse(/```json\n([\s\S]*?)\n```/.exec(readme)![1]!);
  const entry = config.mcpServers.tickertape;
  expect(entry.command).toBe("node");
  expect(entry.args).toEqual(["--import", "./kit/core/scripts/register.mjs", "kit/mcp-server/src/main.ts"]);
  expect([...entry.autoApprove].sort()).toEqual(["check_document", "preview_document"]);

  const client = new Client({ name: "test", version: "0.0.0" });
  await client.connect(new StdioClientTransport({ command: entry.command, args: entry.args, cwd: root, stderr: "pipe" }));
  try {
    const { tools } = await client.listTools();
    expect(tools.map((tool) => tool.name).sort()).toEqual(["check_document", "preview_document"]);
    const result = await client.callTool({ name: "check_document", arguments: { document: helloDocument } });
    const text = (result as { content: { text: string }[] }).content[0]!.text;
    expect(JSON.parse(text).result).toBe("valid");
  } finally {
    await client.close();
  }
}, 30000);
