/**
 * The page scroll that puts the top of the receipt `gap` pixels below the top of the screen.
 * `receiptTop` is the `top` of the receipt's `getBoundingClientRect()`, `scrollTop` the page's current scroll.
 * The result is never below 0, and applying it twice gives the same value.
 */
export function settleTop(input: { receiptTop: number; scrollTop: number; gap: number }): number {
  return Math.max(0, input.scrollTop + input.receiptTop - input.gap);
}
