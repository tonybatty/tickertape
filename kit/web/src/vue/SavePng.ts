import { defineComponent, h } from "vue";
import { textProp } from "./shared.js";

export const SavePng = defineComponent({
  name: "SavePng",
  props: { visible: { type: Boolean, default: false }, stopped: { type: Boolean, default: false }, text: textProp },
  emits: ["save"],
  setup(props, { emit }) {
    // The PNG is offered only once the paper has stopped, so it is never a half receipt.
    return () =>
      props.visible
        ? h("button", { type: "button", disabled: !props.stopped, onClick: () => emit("save") }, props.text.savePngButton)
        : null;
  },
});
