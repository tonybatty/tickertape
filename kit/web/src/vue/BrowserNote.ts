import { defineComponent, h } from "vue";
import { textProp } from "./shared.js";

export const BrowserNote = defineComponent({
  name: "BrowserNote",
  props: { visible: { type: Boolean, default: false }, text: textProp },
  setup(props) {
    return () => (props.visible ? h("p", { class: "tt-browser-note" }, props.text.browserNote) : null);
  },
});
