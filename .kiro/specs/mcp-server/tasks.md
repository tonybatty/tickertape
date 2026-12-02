# Implementation Plan: MCP server

## Overview

Tests first, then code. Every test task is required. A task is done when `pnpm test` passes. Code goes in `kit/mcp-server/src/` and tests in `kit/mcp-server/test/`. The package depends on `@modelcontextprotocol/sdk` 1.32.2, `zod`, and `@tickertape/core`. The spec changes no file in another package.

## Tasks

- [x] 1. The two functions
  - [x] 1.1 Write `kit/mcp-server/test/support.ts` (the valid Document arbitrary: a `masthead`, then 1 to 8 `textLine` and `tickList` parts, then `cut`; and the bad-part generator) and `kit/mcp-server/test/check.property.test.ts`. **Properties 1, 2, 3 and 5. Validates: Requirements 2.1 to 2.6, 4.4**
  - [x] 1.2 Write `kit/mcp-server/test/preview.property.test.ts`. **Properties 4 and 6. Validates: Requirements 3.1, 3.2, 3.4, 3.6**
  - [x] 1.3 Write `kit/mcp-server/src/check.ts`: `checkDocument` and `previewDocument`. _Requirements: 2.1 to 2.6, 3.1 to 3.4, 3.6_
- [x] 2. The server
  - [x] 2.1 Write `kit/mcp-server/test/server.test.ts`, which connects a `Client` through `InMemoryTransport` and calls both tools: a valid Document, an invalid one with its error path, a preview decoded to 384 and to 576 dots, a paper width of 50, and an unknown tool name. **Property 7. Validates: Requirements 1.1, 1.3, 2.1, 2.2, 3.1 to 3.5**
  - [x] 2.2 Write `kit/mcp-server/src/server.ts` (`createServer`), `src/index.ts` and `src/main.ts`, and add `exports` to `kit/mcp-server/package.json`. _Requirements: 1.1 to 1.4_
- [x] 3. Checkpoint: run `pnpm test`
- [x] 4. Safety and Kiro
  - [x] 4.1 Write `kit/mcp-server/test/source-scan.test.ts` (**Property 8. Validates: Requirements 4.1 to 4.3**) and `kit/mcp-server/test/stdio.test.ts`, which reads `.kiro/settings/mcp.json`, starts its `tickertape` entry with `StdioClientTransport` from the repository root, lists the tools and calls `check_document` (**Property 9. Validates: Requirements 1.2, 5.1, 5.4**).
  - [x] 4.2 Write `.kiro/settings/mcp.json` and `kit/mcp-server/README.md`. _Requirements: 5.1 to 5.4_
- [x] 5. The record
  - [x] 5.1 Write `records/2026-12-02-mcp-server.md`. _Requirement: 6.1_
- [x] 6. Final checkpoint: run `pnpm test`

## Notes

- Never weaken a test to make it pass. Never edit the requirements or design once committed.
- Tests never use the network.
- Task 4.2: the build could not write `.kiro/settings/mcp.json` (a host policy blocks that path). The entry is in `kit/mcp-server/README.md` only, and Property 9 reads it from there. Requirements 5.1 and 5.4 are met by the README entry until Tony adds the file.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "2.1"] },
    { "id": 1, "tasks": ["1.3"] },
    { "id": 2, "tasks": ["2.2"] },
    { "id": 3, "tasks": ["3"] },
    { "id": 4, "tasks": ["4.1", "4.2"] },
    { "id": 5, "tasks": ["5.1"] },
    { "id": 6, "tasks": ["6"] }
  ]
}
```
