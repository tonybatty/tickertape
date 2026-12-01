import { heldBackReasons } from "../held.js";
import { shelfOf } from "../select.js";
import { describeReason, shelfName } from "../status.js";
import { serialiseReviews } from "../store.js";
import type { Review } from "../types.js";
import { countWords } from "../words.js";
import { NO_TERMINAL_MESSAGE, REVIEWS_PATH, nearestIds, type Io } from "./io.js";

/** Records that Tony read a story. Refuses without a terminal and without the answer `yes`. */
export async function runReview(argv: readonly string[], io: Io): Promise<0 | 1> {
  if (!io.isTTY) {
    io.print(NO_TERMINAL_MESSAGE);
    return 1;
  }
  const id = argv[0];
  if (id === undefined || id === "") {
    io.print("Say which story to review, as in: pnpm stories:review <id>. Nothing was changed.");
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
    io.print(`${id} is rejected, so it cannot be reviewed. Nothing was changed.`);
    io.print("To undo the rejection, remove its object from story-library/src/data/rejections.ts in git, then run this command again.");
    return 1;
  }
  const reasons = heldBackReasons(record);
  if (reasons.length > 0) {
    io.print(`${id} is held back, so it cannot be reviewed. Nothing was changed.`);
    for (const reason of reasons) io.print(`  ${describeReason(reason)}`);
    return 1;
  }
  const reviewer = io.gitUserName().trim();
  if (reviewer === "") {
    io.print("Git has no user name, so the review would have no name. Nothing was changed.");
    io.print('  1. Run: git config --global user.name "Your Name"');
    io.print(`  2. Run pnpm stories:review ${id} again.`);
    return 1;
  }

  const shelf = shelfOf(record);
  io.print(`Title: ${record.title}`);
  io.print(`Author: ${record.author}`);
  io.print(`Shelf: ${shelf === null ? "none, the text is too long" : shelfName(shelf).replace(/^Shelf /, "")}`);
  io.print(`Words: ${countWords(record.text)}`);
  io.print(`Ghost story: ${record.ghost ? "yes" : "no"}. ${record.ghostReason}`);
  io.print(`First 200 characters: ${record.text.slice(0, 200)}`);
  const answer = await io.ask("Type yes to confirm that you have read the whole story in the local build and agree with the ghost line: ");
  if (answer !== "yes") {
    io.print("Nothing was changed.");
    return 1;
  }

  const review: Review = {
    id: record.id,
    reviewer,
    date: io.today(),
    textHash: record.textHash,
    ghost: record.ghost,
    ghostReason: record.ghostReason,
  };
  const others = data.reviews.filter((r) => r.id !== id);
  io.writeFile(REVIEWS_PATH, serialiseReviews([...others, review]));
  io.print(`Recorded your review of ${id}, ${review.reviewer}, ${review.date}.`);
  return 0;
}
