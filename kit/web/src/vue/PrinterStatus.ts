import { defineComponent, h } from "vue";
import { statusView } from "../views.js";
import { jobProp, textProp } from "./shared.js";

export const PrinterStatus = defineComponent({
  name: "PrinterStatus",
  props: { job: jobProp, text: textProp },
  setup(props) {
    return () => {
      const view = statusView(props.job, props.text);
      return h("p", { class: "tt-status", role: "status", "data-kind": view.kind }, view.line);
    };
  },
});
