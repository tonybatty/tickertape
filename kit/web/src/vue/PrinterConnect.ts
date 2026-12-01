import { defineComponent, h } from "vue";
import { connectView } from "../views.js";
import { textProp } from "./shared.js";

export const PrinterConnect = defineComponent({
  name: "PrinterConnect",
  props: { visible: { type: Boolean, default: false }, afterCancel: { type: Boolean, default: false }, text: textProp },
  emits: ["connect", "connectAny"],
  setup(props, { emit }) {
    return () => {
      if (!props.visible) return null;
      const view = connectView({ afterCancel: props.afterCancel }, props.text);
      return h("div", { class: "tt-connect" }, [
        h("p", view.hint),
        h("button", { type: "button", onClick: () => emit("connect") }, view.primary),
        ...(view.showAny ? [h("button", { type: "button", onClick: () => emit("connectAny") }, props.text.connectAnyButton)] : []),
      ]);
    };
  },
});
