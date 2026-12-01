import { defineComponent, h } from "vue";
import { textProp } from "./shared.js";

export const SaveBytes = defineComponent({
  name: "SaveBytes",
  props: { visible: { type: Boolean, default: false }, text: textProp },
  emits: ["save"],
  setup(props, { emit }) {
    return () =>
      props.visible ? h("button", { type: "button", onClick: () => emit("save") }, props.text.saveBytesButton) : null;
  },
});
