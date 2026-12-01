import { defineComponent, h } from "vue";
import { jobProp, textProp } from "./shared.js";

export const PrintButton = defineComponent({
  name: "PrintButton",
  props: { job: jobProp, text: textProp },
  emits: ["print"],
  setup(props, { emit }) {
    return () => {
      const busy = props.job.kind === "drawing" || props.job.kind === "sending";
      return h(
        "button",
        { type: "button", class: "tt-print", disabled: busy, onClick: () => emit("print") },
        busy ? props.text.printButtonBusy : props.text.printButton,
      );
    };
  },
});
