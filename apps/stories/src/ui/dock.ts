import { defineComponent, h, type PropType } from "vue";
import { SHELF_BUTTONS } from "../shelves.js";
import { SCREEN_TEXT, type AppText } from "../text.js";

/** The key panel: the heading and the Dark_Switch on top, the three Shelf_Buttons below. No button is ever disabled (Requirement 2.3). */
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
        h("div", { class: "dock-head" }, [
          h("p", { class: "dock-title" }, props.text.panelTitle),
          h(
            "button",
            {
              type: "button",
              class: "tt-switch dark-switch",
              role: "switch",
              "aria-checked": String(props.darkTales),
              // The visible state word is decoration, so the name is set here and does not include it.
              "aria-label": props.text.darkLabel,
              onClick: () => emit("dark", !props.darkTales),
            },
            [
              h("span", { class: "dark-name", "aria-hidden": "true" }, props.text.darkLabel),
              h("span", { class: "tt-switch__slot", "aria-hidden": "true" }, [h("span", { class: "tt-switch__knob" })]),
              h("span", { class: "tt-switch__state", "aria-hidden": "true" }, props.darkTales ? "On" : "Off"),
            ],
          ),
        ]),
        // Not shown, but read by screen readers.
        h("p", { class: "dark-hint visually-hidden" }, props.darkTales ? props.text.darkOn : props.text.darkOff),
        h(
          "div",
          { class: "shelves" },
          SHELF_BUTTONS.map((button) =>
            h("button", { type: "button", class: "tt-button shelf-button", "aria-label": button.label, onClick: () => emit("shelf", button.shelf) }, [
              h("span", { class: "shelf-number", "aria-hidden": "true" }, String(button.minutes)),
              h("span", { class: "shelf-unit", "aria-hidden": "true" }, button.minutes === 1 ? "minute" : "minutes"),
            ]),
          ),
        ),
      ]);
  },
});
