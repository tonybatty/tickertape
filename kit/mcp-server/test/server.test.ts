import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { afterEach, describe, expect, it } from "vitest";
import { createServer } from "../src/server.js";
import { decodePng, helloDocument } from "./support.js";

type Block = { type: string; text?: string; data?: string; mimeType?: string };

const clients: Client[] = [];

async function connect(): Promise<Client> {
  const server = createServer();
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "test", version: "0.0.0" });
  await Promise.all([server.connect(serverSide), client.connect(clientSide)]);
  clients.push(client);
  return client;
}

afterEach(async () => {
  await Promise.all(clients.splice(0).map((client) => client.close()));
});

const blocks = (result: unknown): Block[] => (result as { content: Block[] }).content;
const textOf = (result: unknown): string => blocks(result).find((block) => block.type === "text")?.text ?? "";

describe("the server", () => {
  it("Property 7: lists exactly the two tools", async () => {
    // Feature: mcp-server, Property 7: Two tools and a refusal. Validates: Requirements 1.1
    const { tools } = await (await connect()).listTools();
    expect(tools.map((tool) => tool.name).sort()).toEqual(["check_document", "preview_document"]);
    for (const tool of tools) {
      expect(tool.description?.length ?? 0).toBeGreaterThan(0);
      expect(tool.inputSchema.type).toBe("object");
    }
  });

  it("checks a valid document for both papers", async () => {
    const client = await connect();
    const result = await client.callTool({ name: "check_document", arguments: { document: helloDocument } });
    const answer = JSON.parse(textOf(result));
    expect(answer.result).toBe("valid");
    expect(Object.keys(answer.papers)).toEqual(["58mm", "80mm"]);
    expect(answer.papers["58mm"].lengthMm).toBeGreaterThan(0);
  });

  it("names the path of an invalid part", async () => {
    const client = await connect();
    const document = { ...helloDocument, parts: [helloDocument.parts[0], { name: "nonsuch" }, helloDocument.parts[3]] };
    const result = await client.callTool({ name: "check_document", arguments: { document } });
    const answer = JSON.parse(textOf(result));
    expect(answer.result).toBe("invalid");
    expect(answer.errors.some((error: { path: unknown[] }) => error.path[0] === "parts" && error.path[1] === 1)).toBe(true);
  });

  it("returns a PNG 384 dots wide for 58 mm and 576 for 80 mm", async () => {
    const client = await connect();
    for (const [paperMm, width] of [[58, 384], [80, 576]] as const) {
      const result = await client.callTool({ name: "preview_document", arguments: { document: helloDocument, paperMm } });
      const image = blocks(result).find((block) => block.type === "image");
      expect(image?.mimeType).toBe("image/png");
      const bytes = new Uint8Array(Buffer.from(image?.data ?? "", "base64"));
      expect(decodePng(bytes).width).toBe(width);
      expect(textOf(result)).toContain(`${paperMm} mm`);
      expect((result as { isError?: boolean }).isError).not.toBe(true);
    }
  });

  it("Property 6: gives no picture for an invalid document", async () => {
    // Feature: mcp-server, Property 6: An invalid document gives no picture. Validates: Requirements 3.4
    const client = await connect();
    const result = await client.callTool({ name: "preview_document", arguments: { document: { version: "1", parts: [{ name: "nonsuch" }] }, paperMm: 58 } });
    expect((result as { isError?: boolean }).isError).toBe(true);
    expect(blocks(result).some((block) => block.type === "image")).toBe(false);
    expect(JSON.parse(textOf(result)).result).toBe("invalid");
  });

  it("Property 7: refuses a paper width of 50 and an unknown tool, then keeps working", async () => {
    // Feature: mcp-server, Property 7: Two tools and a refusal. Validates: Requirements 1.3, 3.5
    const client = await connect();
    const refused = await client.callTool({ name: "preview_document", arguments: { document: helloDocument, paperMm: 50 } }).then(
      (result) => result,
      (error: unknown) => ({ isError: true, content: [{ type: "text", text: String(error) }] }),
    );
    expect((refused as { isError?: boolean }).isError).toBe(true);
    expect(blocks(refused).some((block) => block.type === "image")).toBe(false);

    const unknown = await client.callTool({ name: "print_document", arguments: {} }).then(
      (result) => result,
      (error: unknown) => ({ isError: true, content: [{ type: "text", text: String(error) }] }),
    );
    expect((unknown as { isError?: boolean }).isError).toBe(true);

    const after = await client.callTool({ name: "check_document", arguments: { document: helloDocument } });
    expect(JSON.parse(textOf(after)).result).toBe("valid");
  });

  it("Property 5: gives the same text and image twice", async () => {
    // Feature: mcp-server, Property 5: Same input, same answer. Validates: Requirements 2.6, 3.6
    const client = await connect();
    const arguments_ = { document: helloDocument, paperMm: 80 };
    const first = await client.callTool({ name: "preview_document", arguments: arguments_ });
    const second = await client.callTool({ name: "preview_document", arguments: arguments_ });
    expect(second).toEqual(first);
  });
});
