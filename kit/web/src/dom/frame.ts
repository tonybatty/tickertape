// The look of a page: "dark" while the Daily Haunt or Dark tales is on, "light" otherwise.
// The page calls applyLook from its own state. The stylesheet does the rest through data-look.
export type Look = "light" | "dark";

export const lookFor = (dark: boolean): Look => (dark ? "dark" : "light");

export function applyLook(root: { setAttribute(name: string, value: string): void }, dark: boolean): Look {
  const look = lookFor(dark);
  root.setAttribute("data-look", look);
  return look;
}
