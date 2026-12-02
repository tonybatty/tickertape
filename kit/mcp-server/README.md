# @tickertape/mcp-server

An MCP server that lets an agent check a Tickertape receipt document and see a picture of it. It talks over stdio, runs on Node 22, uses only `@tickertape/core` and the official `@modelcontextprotocol/sdk`, reaches no network and writes no file.

## Add it to Kiro

Kiro reads `.kiro/settings/mcp.json` for a workspace and `~/.kiro/settings/mcp.json` for a user. The workspace file wins when both name the same server. Kiro reloads the file when you save it.

Add this entry to `.kiro/settings/mcp.json`. The command runs from the repository root, because the paths are relative to it.

```json
{
  "mcpServers": {
    "tickertape": {
      "command": "node",
      "args": ["--import", "./kit/core/scripts/register.mjs", "kit/mcp-server/src/main.ts"],
      "autoApprove": ["check_document", "preview_document"]
    }
  }
}
```

Both tools only read, so `autoApprove` lists both. This repository does not ship the file, because the build environment may not write to `.kiro/settings/`. Tony adds it by hand.

## Tools

`check_document` takes `{ "document": <receipt document> }`. It returns JSON text.

```json
{ "document": { "version": "1", "parts": [{ "name": "textLine", "text": [{ "text": "Hello", "bold": false }] }] } }
```

For a valid document the answer is `{ "result": "valid", "papers": { "58mm": { "lengthMm": ..., "notes": [...] }, "80mm": { ... } } }`. For an invalid one it is `{ "result": "invalid", "errors": [{ "path": ["parts", 1], "message": "...", "suggestion": "..." }] }`.

`preview_document` takes `{ "document": <receipt document>, "paperMm": 58 }`, where `paperMm` is 58 or 80. It returns a PNG image block, 384 dots wide for 58 mm and 576 for 80 mm, and a text block with the size. An invalid document returns the same errors as `check_document`, with `isError` true and no image.

Documents may use the kit's standard Parts and its components, such as `masthead` and `tickList`. They are drawn in the everyday skin.

## Run it by hand

```
node --import ./kit/core/scripts/register.mjs kit/mcp-server/src/main.ts
```

It waits for MCP messages on standard input.
