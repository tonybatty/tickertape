import { defineComponent, h, type PropType } from "vue";
import { SCREEN_TEXT, type AppText } from "../text.js";

/** A receipt that could not be built: what happened, then numbered steps. It shows no raw error text. */
export const FailureNotice = defineComponent({
  name: "FailureNotice",
  props: { text: { type: Object as PropType<AppText>, default: () => SCREEN_TEXT } },
  setup(props) {
    return () =>
      h("div", { class: "failure", role: "alert", "data-testid": "failure" }, [
        h("p", props.text.failureTitle),
        h("ol", props.text.failureSteps.map((step) => h("li", step))),
      ]);
  },
});
