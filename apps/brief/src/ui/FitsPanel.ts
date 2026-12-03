import { defineComponent, h, type PropType } from "vue";
import type { PaperResult } from "../receipt/types.js";
import { TEXT, fill } from "./text.js";

// The per-part list ("What fits on the paper") is gone. Only the length line stays, so a paper over budget still says why.
export const FitsPanel = defineComponent({
  name: "FitsPanel",
  props: {
    paper: { type: Object as PropType<PaperResult | null>, default: null },
    budgetCm: { type: Number, required: true },
  },
  setup(props) {
    return () => {
      const paper = props.paper;
      if (paper === null || !paper.ok) return h("section", { class: "fits", "aria-live": "polite" });
      return h("section", { class: "fits", "aria-live": "polite" }, [
        h("p", fill(TEXT.lengthReport, { length: paper.lengthCm, budget: props.budgetCm })),
        paper.overBudget === null ? null : h("p", fill(TEXT.overBudget, { over: paper.overBudget })),
      ]);
    };
  },
});
