// Every fixed string on the paper, as data. Writing style: British English, short sentences, no em dashes, no exclamation marks.

export const WORDS = {
  paperTitle: "The Morning Paper",
  hauntTitle: "The Daily Haunt",
  skyHeading: "The Sky",
  darkHeading: "The Dark Hours",
  noteHeading: "Note",
  sunrise: "Sunrise",
  sunset: "Sunset",
  daylight: "Daylight",
  skyLabel: "Worked out on this device from the date and place.",
  polarDay: "The sun does not set today.",
  polarNight: "The sun does not rise today.",
  notFullyDark: "It does not get fully dark tonight.",
  fullyDarkAllNight: "It stays fully dark all night.",
  storyStubTitle: "Another story?",
  storyStubCode: "Story dispenser",
  storyStubNote: "Scan or visit the site",
  exampleTodoOne: "Phone the dentist",
  exampleTodoTwo: "Buy milk",
  noData: "No data for today.",
  onlyHaunt: "Only in the Daily Haunt.",
  noGhostStory: "No one-minute ghost story.",
  noStory: "No one-minute story in this build.",
  nothingTyped: "Nothing typed.",
  overBudget: "Over the length budget.",
  yesterdayLeftOut: "Yesterday's answer left out to save paper.",
  noQr: "No QR code until the site address is set.",
  conditionsUnknown: "Conditions not available",
  weatherCredit: "Weather data by Open-Meteo.com, CC BY 4.0.",
} as const;

/** Fixed words for each fit reason, by name, for the reasons table. */
export const REASONS = {
  noData: WORDS.noData,
  onlyHaunt: WORDS.onlyHaunt,
  noGhostStory: WORDS.noGhostStory,
  noStory: WORDS.noStory,
  nothingTyped: WORDS.nothingTyped,
  overBudget: WORDS.overBudget,
  yesterdayLeftOut: WORDS.yesterdayLeftOut,
  noQr: WORDS.noQr,
} as const;
