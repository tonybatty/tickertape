# Requirements Document: MCP server

## Introduction

`@tickertape/mcp-server` in `kit/mcp-server/` lets an agent in Kiro check a receipt document and see what it would print. It is a Model Context Protocol server that talks over stdio and has two tools. It uses only `@tickertape/core`. It reaches no network, writes no file and runs no workflow.

The server is built with the official TypeScript SDK, `@modelcontextprotocol/sdk` (version 1.32.2). Kiro starts it from `.kiro/settings/mcp.json`.

## Glossary

- **Server**: the MCP server made by `createServer` in `kit/mcp-server/src/server.ts`.
- **Document**: a receipt document as JSON, in the kit's format (`version` and `parts`).
- **Paper**: 58 mm (384 dots) or 80 mm (576 dots). These are `PROFILE_58MM` and `PROFILE_80MM` in `@tickertape/core`.
- **Check_Tool**: the tool `check_document`.
- **Preview_Tool**: the tool `preview_document`.
- **Kit_Error**: a `ValidationError` from the kit, with its `path`, `message` and optional `suggestion`.

## Requirements

### Requirement 1: A stdio server with two tools

**User Story:** As an agent, I want to find the two tools by name, so that I can check a document and see it.

1. THE Server SHALL list exactly two tools: `check_document` and `preview_document`. Each SHALL have a description and an input schema.
2. WHEN `kit/mcp-server/src/main.ts` runs, THE Server SHALL connect to the SDK's `StdioServerTransport` and SHALL write nothing to standard output except protocol messages.
3. THE Server SHALL answer a call to a tool name it does not have with a protocol error, and SHALL keep running.
4. THE package SHALL name `@modelcontextprotocol/sdk` as a dependency in `kit/mcp-server/package.json`.

### Requirement 2: Check a document

**User Story:** As an agent writing a receipt, I want to know whether the document is valid and how it lays out on each paper, so that I can fix it before anyone prints it.

1. WHEN `check_document` gets a Document that is valid on both Papers, THE Check_Tool SHALL return one text block of JSON with `result` set to `"valid"` and, for `"58mm"` and `"80mm"`, the layout notes and the page length in millimetres.
2. WHEN the Document is not valid, THE Check_Tool SHALL return one text block of JSON with `result` set to `"invalid"` and every Kit_Error, each with its `path`, `message` and, when the kit gives one, `suggestion`.
3. THE Check_Tool SHALL validate with the kit's `expand` and the standard Parts and component Parts, so a Document that uses `masthead` or `tickList` is valid.
4. IF a Document is valid but the layout of it fails on a Paper, THEN THE Check_Tool SHALL return `result` `"invalid"` and a message that names the Paper and the layout field.
5. THE Check_Tool SHALL accept any JSON value as the Document, and SHALL return the kit's own error at path `[]` for a value that is not an object.
6. THE Check_Tool SHALL return the same answer every time for the same Document.

### Requirement 3: Preview a document

**User Story:** As an agent, I want to see the receipt, so that I can judge how it looks.

1. WHEN `preview_document` gets a valid Document and a paper width of 58 or 80, THE Preview_Tool SHALL return an image block with MIME type `image/png` and the base64 of the PNG. The PNG SHALL be made by the kit's `layout`, `render` and `pngDriver`.
2. THE PNG SHALL be 384 dots wide for 58 mm and 576 dots wide for 80 mm.
3. THE Preview_Tool SHALL also return one text block that gives the paper, the PNG's width and height in dots and the page length in millimetres.
4. IF the Document is not valid, THEN THE Preview_Tool SHALL return the Check_Tool's `"invalid"` JSON with `isError` true, and no image.
5. IF the paper width is not 58 or 80, THEN THE Server SHALL refuse the call with the SDK's input validation error, and SHALL make no image.
6. THE Preview_Tool SHALL return the same PNG bytes every time for the same Document and paper width.

### Requirement 4: Nothing outside the kit

**User Story:** As Tony, I want a server that I can leave switched on, so that an agent cannot publish or change anything through it.

1. THE `src` files of the package SHALL import only `@tickertape/core`, `@modelcontextprotocol/sdk`, `zod` and each other.
2. THE `src` files SHALL not use `fetch`, `node:fs`, `node:net`, `node:http`, `node:https`, `node:child_process`, `process.env` or any write to disk.
3. THE Server SHALL not start, call or name any publish workflow, deploy or push.
4. THE tools SHALL not change their input.

### Requirement 5: Kiro can load it

**User Story:** As Tony, I want to add the server to Kiro in one step, so that I can try it.

1. THE file `.kiro/settings/mcp.json` SHALL hold an `mcpServers` entry named `tickertape` with `command` `node` and `args` that run `kit/mcp-server/src/main.ts` through `kit/core/scripts/register.mjs`.
2. THE file `kit/mcp-server/README.md` SHALL show that entry, say that Kiro reads `.kiro/settings/mcp.json` for a workspace and `~/.kiro/settings/mcp.json` for a user, say that the command must run from the repository root, and describe both tools with an example call.
3. THE README SHALL say that the Server runs on Node 22, uses no network and writes no file.
4. THE entry SHALL set `autoApprove` to the two tool names, because both tools only read.

### Requirement 6: The run record

1. THE file `records/2026-12-02-mcp-server.md` SHALL give the result, the commits, the test counts, the doc pages used and what was not checked, including that no live Kiro session loaded the server.

## Roadmap answers

| Roadmap answer (Stage 11 note) | Requirement |
| --- | --- |
| The `mcp-server` has two tools | 1.1 |
| One tool checks a document | 2.1, 2.2 |
| One tool returns a preview picture | 3.1, 3.2 |
| It is in the kit and uses the kit | 3.1, 4.1 |
