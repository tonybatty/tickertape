// Data only. Thirty short riddles in plain present-day English. Each is marked "traditional" (a well-known folk riddle from
// common oral tradition, not taken from any modern book or website) or "new" (written for the project).
// Tony reads docs/riddles.md before this ships. Spec paper-choices.

export interface RiddleRecord {
  id: string;
  text: string;
  answer: string;
  source: "traditional" | "new";
}

const t = (n: number, text: string, answer: string): RiddleRecord => ({ id: `riddle-${String(n).padStart(2, "0")}`, text, answer, source: "traditional" });
const w = (n: number, text: string, answer: string): RiddleRecord => ({ id: `riddle-${String(n).padStart(2, "0")}`, text, answer, source: "new" });

export const RIDDLES: readonly RiddleRecord[] = [
  t(1, "What has a face and two hands, but no arms or legs?", "A clock."),
  t(2, "What has keys but cannot open a single lock?", "A piano."),
  t(3, "What goes up when the rain comes down?", "An umbrella."),
  t(4, "What has a neck but no head?", "A bottle."),
  t(5, "What has teeth but cannot bite?", "A comb."),
  t(6, "What gets wetter the more it dries?", "A towel."),
  t(7, "What has a heart that does not beat?", "An artichoke."),
  t(8, "What can you catch, but never throw?", "A cold."),
  t(9, "What has a mouth and a bed, but never eats or sleeps?", "A river."),
  t(10, "What has an eye, but cannot see?", "A needle."),
  t(11, "What has four legs, but cannot walk?", "A table."),
  t(12, "What falls down but never gets up?", "Rain."),
  t(13, "What building has the most stories?", "A library."),
  t(14, "I have no brothers or sisters, but that man's father is my father's son. Who is the man?", "My son."),
  t(15, "What belongs to you, but other people use it more than you do?", "Your name."),
  t(16, "What travels all over the world, but stays in one corner?", "A stamp."),
  t(17, "What can you break without ever touching it?", "A promise."),
  t(18, "The more of me you take, the more you leave behind. What am I?", "Footsteps."),
  t(19, "What has a thumb and four fingers, but is not alive?", "A glove."),
  t(20, "What begins with T, ends with T, and has T inside it?", "A teapot."),
  t(21, "What is full of holes, but still holds water?", "A sponge."),
  t(22, "What has a ring, but no finger?", "A telephone."),
  t(23, "What month has 28 days?", "All of them."),
  t(24, "What can fill a room, but takes up no space?", "Light."),
  t(25, "I am light as a feather, yet the strongest person cannot hold me for long. What am I?", "Your breath."),
  w(26, "I grow longer as the day goes on, and I am happiest when I am short. You write me, then cross me out. What am I?", "A to-do list."),
  w(27, "I have a spine but no bones, and a jacket but no arms. What am I?", "A book."),
  w(28, "I rise from the kettle, I vanish when you look away, and I fog your glasses. What am I?", "Steam."),
  w(29, "I have a mouse but no cheese, and keys but no door. What am I?", "A computer."),
  w(30, "I fall in winter, I am cold and white, and no two of me are the same. What am I?", "A snowflake."),
];
