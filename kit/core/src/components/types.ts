/** The facts about the paper that a piece needs. All sizes are in dots. */
export interface ComponentContext {
  readonly contentWidth: number;
  readonly cellWidth: number;
  readonly lineHeight: number;
  readonly dotsPerMm: number;
  /** Worked out with `metrics(contentWidth, font)` and nowhere else. */
  readonly columns: number;
}
