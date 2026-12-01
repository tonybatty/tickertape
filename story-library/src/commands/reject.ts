import { activeStories, shelfOf } from "../select.js";
import { shelfName } from "../status.js";
import { serialiseRejections } from "../store.js";
import type { Rejection } from "../types.js";
import { NO_TERMINAL_MESSAGE, REJECTIONS_PATH, nearestIds, type Io } from "./io.js";

const MAX_REASON = 200;
const ATTEMPTS = 3;

/** Records that Tony left a story out, with a one-line reason. Never deletes or changes a story or a review. */
export async function runReject(argv: readonly string[], io: Io): Promise<0 | 1> {
  if (!io.isTTY) {
    io.print(NO_TERMINAL_MESSAGE);
    return 1;
  }
  const id = argv[0];
  if (id === undefined || id === "") {
    io.print("Say which story to reject, as in: pnpm stories:reject <id>. Nothing was changed.");
    return 1;
  }
  const data = io.data();
  const record = data.records.find((r) => r.id === id);
  if (record === undefined) {
    io.print(`There is no story with the id "${id}". Nothing was changed.`);
    io.print(`Did you mean: ${nearestIds(id, data.records.map((r) => r.id)).join(", ")}?`);
    return 1;
  }
  if (data.rejections.some((r) => r.id === id)) {
    io.print(`${id} is already rejected. Nothing was changed.`);
    return 0;
  }
  const reviewer = io.gitUserName().trim();
  if (reviewer === "") {
    io.print("Git has no user name, so the rejection would have no name. Nothing was changed.");
    io.print('  1. Run: git config --global user.name "Your Name"');
    io.print(`  2. Run pnpm stories:reject ${id} again.`);
    return 1;
  }

  let reason = "";
  for (let attempt = 1; attempt <= ATTEMPTS; attempt += 1) {
    const answer = (await io.ask(`Why is ${id} left out? One line, up to ${MAX_REASON} characters: `)).trim();
    if (answer !== "" && answer.length <= MAX_REASON) {
      reason = answer;
      break;
    }
    io.print(answer === "" ? "The reason cannot be empty." : `The reason is ${answer.length} characters. The limit is ${MAX_REASON}.`);
  }
  if (reason === "") {
    io.print("No reason was given. Nothing was changed.");
    return 1;
  }

  const rejection: Rejection = { id, reviewer, date: io.today(), reason };
  const before = new Set(activeStories(data.records, data.rejections).map((r) => r.id));
  const after = activeStories(data.records, [...data.rejections, rejection]);
  io.writeFile(REJECTIONS_PATH, serialiseRejections([...data.rejections, rejection]));
  io.print(`Rejected ${id}, ${reviewer}, ${rejection.date}. The story and its text are kept.`);
  const promoted = after.filter((r) => !before.has(r.id));
  const shelf = shelfOf(record);
  if (promoted.length > 0) {
    for (const r of promoted) io.print(`${r.id} moves up from the reserve.`);
  } else if (shelf !== null) {
    io.print(`${shelfName(shelf)} has no reserve left to move up.`);
  }
  return 0;
}
