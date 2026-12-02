import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { checkDocument, previewDocument } from "./check.js";

const document = z
  .unknown()
  .describe('A receipt document as JSON: { "version": "1", "parts": [ ... ] }. Parts are the kit\'s standard Parts and components such as masthead and tickList.');

/** The server with its two tools. It reads its input and answers; it keeps no state and touches nothing else. */
export function createServer(): McpServer {
  const server = new McpServer({ name: "tickertape", version: "0.0.0" });

  server.registerTool(
    "check_document",
    {
      description:
        "Check a Tickertape receipt document. Returns result 'valid' with the layout notes and page length for 58 mm and 80 mm paper, or result 'invalid' with every error and its path.",
      inputSchema: { document },
      annotations: { readOnlyHint: true },
    },
    async (args) => ({ content: [{ type: "text" as const, text: JSON.stringify(checkDocument(args.document), null, 2) }] }),
  );

  server.registerTool(
    "preview_document",
    {
      description:
        "Draw a Tickertape receipt document as a PNG picture for 58 mm (384 dots wide) or 80 mm (576 dots wide) paper. Returns the picture, or the errors when the document is not valid.",
      inputSchema: { document, paperMm: z.union([z.literal(58), z.literal(80)]).describe("Paper width in millimetres: 58 or 80.") },
      annotations: { readOnlyHint: true },
    },
    async (args) => {
      const preview = previewDocument(args.document, args.paperMm);
      if (!preview.ok) {
        return { isError: true, content: [{ type: "text" as const, text: JSON.stringify(preview.answer, null, 2) }] };
      }
      return {
        content: [
          { type: "image" as const, data: Buffer.from(preview.png).toString("base64"), mimeType: "image/png" },
          {
            type: "text" as const,
            text: `${args.paperMm} mm preview: ${preview.widthDots} x ${preview.heightDots} dots, ${preview.lengthMm} mm long.`,
          },
        ],
      };
    },
  );

  return server;
}
