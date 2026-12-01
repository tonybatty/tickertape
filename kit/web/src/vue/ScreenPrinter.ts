import { defineComponent, h } from "vue";
import { readerLines } from "../reader-text.js";
import { textProp } from "./shared.js";

// Hidden from the eye and kept for screen readers (Requirement 8).
const READER_ONLY =
  "position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0";

export const ScreenPrinter = defineComponent({
  name: "ScreenPrinter",
  // surfaceReady: a Slip is on the paper, so the tear button shows.
  props: { surfaceReady: { type: Boolean, default: false }, plainText: { type: String, default: "" }, text: textProp },
  // `surface` carries the element that holds the Tiles. The page gives it to the DOM entry.
  emits: ["surface", "tear", "skip"],
  setup(props, { emit }) {
    let given: unknown = null;
    const holder = (element: unknown): void => {
      if (element !== null && element !== given) emit("surface", element);
      given = element;
    };
    return () =>
      h("div", { class: "tt-screen-printer" }, [
        // A tap on the paper finishes the feed. It adds no button and no text.
        h("div", { class: "tt-paper", "aria-hidden": "true", ref: holder, onClick: () => emit("skip") }),
        h(
          "div",
          { class: "tt-reader-text", role: "region", "aria-label": props.text.slipLabel, style: READER_ONLY },
          readerLines(props.plainText, props.text).map((line) => h("p", line)),
        ),
        ...(props.surfaceReady ? [h("button", { type: "button", onClick: () => emit("tear") }, props.text.tearButton)] : []),
      ]);
  },
});
