import { defineComponent, h, type PropType } from "vue";
import type { PaperResult } from "../../../../../apps/brief/src/receipt/types.js";
import { TEXT, fill } from "./text.js";

export const FitsPanel = defineComponent({
  name: "FitsPanel",
  props: {
    paper: { type: Object as PropType<PaperResult | null>, default: null },
    budgetCm: { type: Number, required: true },
  },
  setup(props) {
    return () => {
      const paper = props.paper;
      if (paper === null || !paper.ok) return h("section", { class: "fits", "aria-live": "polite" }, [h("h2", TEXT.fitsHeading)]);
      const state = { full: TEXT.fitFull, shortened: TEXT.fitShortened, "left-out": TEXT.fitLeftOut };
      return h("section", { class: "fits", "aria-live": "polite" }, [
        h("h2", TEXT.fitsHeading),
        h(
          "ul",
          paper.fits.map((fit) =>
            h("li", { "data-fit": fit.state }, [
              h("strong", TEXT.partNames[fit.part]),
              " ",
              state[fit.state],
              ...(fit.reason !== null ? [" ", fit.reason] : []),
            ]),
          ),
        ),
        h("p", fill(TEXT.lengthReport, { length: paper.lengthCm, budget: props.budgetCm })),
        paper.overBudget === null ? null : h("p", fill(TEXT.overBudget, { over: paper.overBudget })),
      ]);
    };
  },
});
