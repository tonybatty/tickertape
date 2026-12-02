# Design Document: MCP server

## Overview

Three small files in `kit/mcp-server/src/`, and one test folder.

| File | What it holds |
| --- | --- |
| `check.ts` | `checkDocument(input)` and `previewDocument(input, paperMm)`. Plain functions. No SDK. |
| `server.ts` | `createServer()`: an `McpServer` with the two tools, each calling a function in `check.ts`. |
| `main.ts` | Connects `createServer()` to `StdioServerTransport`. Nothing else. |
| `index.ts` | Exports `createServer`. |

```
agent -> stdio -> McpServer -> check_document   -> checkDocument -> expand, layout (both papers)
                            -> preview_document -> previewDocument -> expand, layout, render, pngDriver
```

## Research

1. The SDK is `@modelcontextprotocol/sdk` 1.32.2. `McpServer.registerTool(name, { description, inputSchema }, callback)` takes a Zod object shape. A callback returns `{ content: [...], isError? }`. An image block is `{ type: "image", data: <base64>, mimeType: "image/png" }`. `StdioServerTransport` is at `@modelcontextprotocol/sdk/server/stdio.js`. `InMemoryTransport.createLinkedPair()` at `@modelcontextprotocol/sdk/inMemory.js` joins a `Client` and the server in one process. `StdioClientTransport` at `@modelcontextprotocol/sdk/client/stdio.js` starts a server as a child process.
2. Kiro reads `.kiro/settings/mcp.json` for a workspace and `~/.kiro/settings/mcp.json` for a user, merges them with the workspace winning, and reloads on save. An entry has `command`, `args`, `env`, `disabled`, `autoApprove` and `disabledTools`.
3. `site/src/hello-receipt.ts` makes a receipt the way the apps do: `contextFor(profile)`, then `expand(document, componentParts(skin), standardRegistry, undefined, context)`, then `layout`, `render`, and the driver. The component Parts depend on the paper, so a Document is expanded once per Paper.
4. `PROFILE_58MM` and `PROFILE_80MM` are `DeviceProfile`s with `driver: "png"`. `profile.printer` goes to `contextFor`, `layout` and `render`. `pngDriver.encode({ receipts: [bitmap] }, normalizedProfile)` returns one PNG, and `validateDeviceProfile` gives the normalized profile. The bitmap is `printHeadWidth` wide: 384 or 576.
5. `Page.layoutReport` holds the layout notes and `Page.totalLengthMm` the length. A note is `{ kind, path, ...detail }`.
6. The skin is `everydaySkin`. The skin changes how pieces look. It is not an option of the tools.
7. The SDK itself uses Node's network modules inside its HTTP transports. The package never imports those transports, and the scan in Requirement 4 reads the package's own files.

## Interfaces

```ts
type PaperMm = 58 | 80;
type Notes = readonly { kind: string; path: readonly (string | number)[]; [detail: string]: unknown }[];

type CheckAnswer =
  | { result: "valid"; papers: { "58mm": { lengthMm: number; notes: Notes }; "80mm": { lengthMm: number; notes: Notes } } }
  | { result: "invalid"; errors: readonly { path: readonly (string | number)[]; message: string; suggestion?: string }[] };

function checkDocument(input: unknown): CheckAnswer;
function previewDocument(input: unknown, paperMm: PaperMm):
  | { ok: true; png: Uint8Array; widthDots: number; heightDots: number; lengthMm: number }
  | { ok: false; answer: Extract<CheckAnswer, { result: "invalid" }> };
```

A failure of `layout`, `render` or the driver becomes `{ result: "invalid", errors: [{ path: [], message: "58 mm layout failed on <field>: <message>" }] }`. Neither function throws.

`check_document` has the input `{ document: unknown }`. `preview_document` has `{ document: unknown, paperMm: 58 | 80 }`, with `paperMm` as `z.union([z.literal(58), z.literal(80)])`.

`check_document` returns `{ content: [{ type: "text", text: JSON.stringify(answer, null, 2) }] }`. `preview_document` returns the image block and a text block `"58 mm preview: 384 x 520 dots, 65 mm long."`, or the invalid JSON with `isError: true`.

## Correctness Properties

### Property 1: Valid means both papers
For any generated valid Document, `check_document` returns `valid` with an entry for `58mm` and one for `80mm`, each with a length above 0. **Validates: Requirements 2.1, 2.3**

### Property 2: A bad part is named by its path
For any generated Document with one unknown part name at a random index, `check_document` returns `invalid` and at least one error whose path starts with `["parts", index]`. **Validates: Requirements 2.2**

### Property 3: Any JSON gets an answer
For any JSON value, `checkDocument` returns `valid` or `invalid` and never throws. For a value that is not an object it returns an error at path `[]`. **Validates: Requirements 2.5**

### Property 4: The PNG is as wide as the paper
For any generated valid Document and each paper width, the PNG from `preview_document` decodes with `pngDriver.decode` to a bitmap 384 dots wide for 58 and 576 wide for 80, and the same height as `render` gives for the same page. **Validates: Requirements 3.1, 3.2**

### Property 5: Same input, same answer
For any generated valid Document, two calls of each tool give equal results (equal text, equal image data), and the input equals a deep copy made before the call. **Validates: Requirements 2.6, 3.6, 4.4**

### Property 6: An invalid document gives no picture
For any Document from Property 2, `preview_document` returns `isError` true and no image block. **Validates: Requirements 3.4**

### Property 7: Two tools and a refusal
The tool list holds exactly `check_document` and `preview_document`. A paper width of 50 is refused and makes no image. An unknown tool name is refused, and the next call works. **Validates: Requirements 1.1, 1.3, 3.5**

### Property 8: The files stay inside the kit
A scan of every file in `kit/mcp-server/src/` finds only the allowed imports, none of the banned names, and no mention of `workflow`, `deploy` or `push`. **Validates: Requirements 4.1, 4.2, 4.3**

### Property 9: The real config starts the real server
The `args` of the `tickertape` entry in `.kiro/settings/mcp.json`, run from the repository root through the SDK's stdio client, list the two tools, and a `check_document` call over that connection answers `valid`. **Validates: Requirements 1.2, 5.1, 5.4**

## Errors

Every error is data in the tool result, never an exception out of the callback. The SDK turns input that fails the schema into a protocol error.

## Testing

Vitest and fast-check. Tests start the Server in the same process with `InMemoryTransport` and an SDK `Client`, except Property 9, which starts a child process. Nothing uses the network. Test files are in `kit/mcp-server/test/`.

## Limits

shortcut: `check_document` and `preview_document` use the everyday skin and the standard component Parts only. A Document with an app's own Custom_Part is reported as invalid. Add a skin or a Part list to the tool input when an app needs it.
