import { defineComponent, h } from "vue";
import { ERROR_TEXT } from "../text.js";
import { errorView } from "../views.js";
import { jobProp, textProp } from "./shared.js";

export const ErrorNotice = defineComponent({
  name: "ErrorNotice",
  props: { job: jobProp, text: textProp },
  setup(props) {
    return () => {
      if (props.job.kind !== "failed") return null;
      const view = errorView(props.job.reason, ERROR_TEXT);
      return h("div", { class: "tt-error", role: "alert" }, [
        h("p", view.title),
        h("ol", view.steps.map((step) => h("li", step))),
      ]);
    };
  },
});
