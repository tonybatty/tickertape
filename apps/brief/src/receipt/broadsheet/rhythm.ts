// The paper's one spacing rhythm, in dots (spec paper-calm). Every gap on the Morning Paper and the Daily Haunt is a
// multiple of U. Nothing else in the receipt code sets a gap between a rule and ink, or between two sections.

/** The unit. 8 dots is 1 mm. */
export const U = 8;
/** Clear paper between a rule and the nearest ink, either side. */
export const RULE_PAD = U;
/** Clear paper between two sections: the space above the next section's rule. */
export const SECTION_GAP = 2 * U;
/** Paper above and below the words of a to-do stub, between the stub and its tear line. */
export const STUB_PAD = 3 * U;
/** The least clear space the tests accept between a to-do stub's ink and its tear line. */
export const STUB_CLEAR = 2 * U;
/** Credit lines (weather, news): smaller than the reading text. */
export const CREDIT_SIZE = 15;
export const CREDIT_LINE = 18;
