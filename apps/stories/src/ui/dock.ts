import { defineComponent, h, type PropType } from "vue";
import { SHELF_BUTTONS } from "../shelves.js";
import { SCREEN_TEXT, type AppText } from "../text.js";

/** The Slot, the Dark_Switch and the three Shelf_Buttons. No button is ever disabled (Requirement 2.3). */
export const Dock = defineComponent({
  name: "Dock",
  props: {
    darkTales: { type: Boolean, default: true },
    text: { type: Object as PropType<AppText>, default: () => SCREEN_TEXT },
  },
  emits: ["shelf", "dark"],
  setup(props, { emit }) {
    return () =>
      h("div", { class: "dock-inner" }, [
        h("div", { class: "slot", "aria-hidden": "true" }),
        h(
          "button",
          {
            type: "button",
            class: "dark-switch",
            role: "switch",
            "aria-checked": String(props.darkTales),
            onClick: () => emit("dark", !props.darkTales),
          },
          [h("span", { class: "switch-knob", "aria-hidden": "true" }), props.text.darkLabel],
        ),
        h("p", { class: "dark-hint" }, props.darkTales ? props.text.darkOn : props.text.darkOff),
        h(
          "div",
          { class: "shelves" },
          SHELF_BUTTONS.map((button) => h("button", { type: "button", class: "shelf-button np-key", onClick: () => emit("shelf", button.shelf) }, button.label)),
        ),
      ]);
  },
});
