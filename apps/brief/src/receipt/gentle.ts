// The one word list behind "Headlines are chosen to be gentle." A headline or "On this day" item with any of these
// words is left out. Whole words only, any case. Spec paper-choices.
// shortcut: a word list is not judgement, a violent story with none of these words passes. Upgrade when the feed carries categories.

export const GENTLE_BLOCK_WORDS: readonly string[] = [
  "death", "deaths", "dead", "die", "died", "dies", "dying", "killed", "killing", "killings", "kills", "kill", "killer",
  "murder", "murders", "murdered", "war", "wars", "attack", "attacks", "attacked", "bombing", "bombings", "bomb", "bombed",
  "shooting", "shootings", "shot", "massacre", "genocide", "disaster", "disasters", "earthquake", "earthquakes", "flood",
  "floods", "flooding", "tsunami", "crash", "crashes", "crashed", "collision", "collisions", "crime", "crimes", "criminal",
  "arrested", "arrest", "terror", "terrorist", "terrorism", "hostage", "hostages", "assassinated", "assassination",
  "executed", "execution", "suicide", "victims", "victim", "casualties", "invasion", "invaded", "stabbing", "stabbed",
];

const BLOCKED = new RegExp(`\\b(?:${GENTLE_BLOCK_WORDS.join("|")})\\b`, "i");

export const isGentle = (text: string): boolean => !BLOCKED.test(text);
