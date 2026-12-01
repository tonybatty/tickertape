// Ticks tasks in the Morning Paper task list: node apps/brief/scripts/tick.mjs 1 1.1 1.2 ...
// A number ticks that task line and every sub-task line under it with the same prefix.
import { readFileSync, writeFileSync } from "node:fs";

const file = new URL("../../../.kiro/specs/morning-paper/tasks.md", import.meta.url);
const ids = process.argv.slice(2);
const lines = readFileSync(file, "utf8").split("\n");
let changed = 0;
for (let i = 0; i < lines.length; i++) {
  const m = /^(\s*)- \[ \] (\d+(?:\.\d+)?)\.? /.exec(lines[i]);
  if (m && ids.includes(m[2])) {
    lines[i] = lines[i].replace("- [ ]", "- [x]");
    changed++;
  }
}
writeFileSync(file, lines.join("\n"));
console.log(`ticked ${changed}`);
