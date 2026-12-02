import type { Story } from "../../src/stories.js";

// Fake stories for tests. Not the real library.

const story = (id: string, shelf: 1 | 3 | 5, mark: Story["mark"], text: string, translator: string | null = null): Story => ({
  id,
  title: `The ${id.replace(/-/g, " ")}`,
  author: "A. Writer",
  translator,
  shelf,
  mark,
  markReason: mark === "ghost" ? "A ghost appears." : mark === "dark" ? "Dark, no ghost." : "Neither.",
  text,
  status: "reviewed",
  editionYear: 1890,
});

export const FAKE_STORIES: readonly Story[] = [
  story("lamp-and-moth", 1, "neither", "A moth came to the lamp.\n\nThe lamp said nothing at all."),
  story("grey-lady", 1, "ghost", "She walked the hall at night.\n\nNo one saw her face.\n\nIn the morning the door was open.", "B. Translator"),
  story("long-road", 3, "neither", "A long story that is not on the one-minute shelf."),
  story("black-cellar", 1, "dark", "Something waited in the cellar.\n\nIt was only the dark."),
  story("old-mill", 1, "neither", "The mill turned and turned."),
  story("cold-well", 5, "ghost", "A ghost story too long for the paper."),
];
