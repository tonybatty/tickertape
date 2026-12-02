// Writes today's sudoku and yesterday's answer as PNGs to apps/brief/out/, at 58 mm and 80 mm, to look at.
// Run: node --import ./kit/core/scripts/register.mjs apps/brief/scripts/sudoku-sample.ts 2026-12-01
import { mkdirSync, writeFileSync } from "node:fs";
import { addDays } from "../src/receipt/date.js";
import { drawSolution, drawSudoku, toImageData } from "../src/receipt/sudoku-image.js";
import { puzzleFor } from "../src/receipt/sudoku.js";

const date = process.argv[2] ?? "2026-12-01";
const out = new URL("../out/", import.meta.url);
mkdirSync(out, { recursive: true });
for (const [name, width] of [["58mm", 384], ["80mm", 576]] as const) {
  const grid = toImageData(drawSudoku(puzzleFor(date), width).bitmap);
  const answer = toImageData(drawSolution(puzzleFor(addDays(date, -1)).solution, width).bitmap);
  writeFileSync(new URL(`sudoku-${date}-${name}.png`, out), Buffer.from(grid.data, "base64"));
  writeFileSync(new URL(`answer-${date}-${name}.png`, out), Buffer.from(answer.data, "base64"));
  console.log(`${name}: grid ${grid.width} by ${grid.height} dots, answer ${answer.width} by ${answer.height} dots`);
}
