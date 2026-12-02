// The picture names of the design pass, and the sizes. Pure, so a test can check them.

export const SIZES = {
  laptop: { width: 1366, height: 768 },
  phone: { width: 390, height: 844 },
} as const;

export type SizeName = keyof typeof SIZES;
export type ViewName = "first" | "printed";
export type StageName = "before" | "after";

/** `round<N>-<laptop|phone>-<first|printed>-<before|after>.png` */
export function shotName(round: number, size: SizeName, view: ViewName, stage: StageName): string {
  return `round${round}-${size}-${view}-${stage}.png`;
}
