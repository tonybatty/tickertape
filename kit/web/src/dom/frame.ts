// The look of a page: "dark" while the Daily Haunt or Dark tales is on, "light" otherwise.
// The page calls applyLook from its own state. The stylesheet does the rest through data-look.
export type Look = "light" | "dark";

/** The desk colour of each look. The inline look scripts in the three index.html heads repeat these two values; a test keeps them equal. */
export const DESK_COLOUR: Readonly<Record<Look, string>> = { dark: "#151317", light: "#d8d3ca" };

export const lookFor = (dark: boolean): Look => (dark ? "dark" : "light");

/** The part of the page root that applyLook uses. `style` and `ownerDocument` are optional so a fake root with only setAttribute works. */
export interface LookRoot {
  setAttribute(name: string, value: string): void;
  style?: { backgroundColor: string };
  ownerDocument?: { querySelector(selector: string): { setAttribute(name: string, value: string): void } | null };
}

/** Sets data-look, and keeps the root colour and the theme-color meta that the head script set before first paint in step with it. */
export function applyLook(root: LookRoot, dark: boolean): Look {
  const look = lookFor(dark);
  root.setAttribute("data-look", look);
  if (root.style !== undefined) root.style.backgroundColor = DESK_COLOUR[look];
  root.ownerDocument?.querySelector('meta[name="theme-color"]')?.setAttribute("content", DESK_COLOUR[look]);
  return look;
}
