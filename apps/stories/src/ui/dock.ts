import { defineComponent, h, type PropType } from "vue";
import { SHELF_BUTTONS } from "../shelves.js";
import { SCREEN_TEXT, type AppText } from "../text.js";

/** The key panel: the heading and the Dark_Switch on top, the three Shelf_Buttons below. No button is ever disabled (Requirement 2.3). */
export const Dock = defineComponent({
  name: "Dock",
  props: {
    darkTales: { type: Boolean, default: true },
    text: { type: Object as PropType<AppText>, default: () => SCREEN_TEXT },
    /** The length the keys chose. It stays pressed (print-controls spec, Requirement 1.2). */
    chosen: { type: Number as PropType<1 | 3 | 5>, default: 5 },
    busy: { type: Boolean, default: false },
  },
  emits: ["shelf", "print", "dark"],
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
            h("button", { type: "button", class: "tt-button shelf-button", "aria-label": `${button.minutes} ${button.minutes === 1 ? "minute" : "minutes"}: ${button.label}`, "aria-pressed": String(button.shelf === (props.chosen ?? 5)), onClick: () => emit("shelf", button.shelf) }, [
              h("span", { class: "shelf-number" }, String(button.minutes)),
              // A real space, so the visible text reads "3 minutes" and the name can start with it.
              " ",
              h("span", { class: "shelf-unit" }, button.minutes === 1 ? "minute" : "minutes"),
            ]),
          ),
        ),
        h("button", { type: "button", class: "tt-button print-story", "data-testid": "print-story", onClick: () => emit("print") }, props.busy ? props.text.printStoryBusy : props.text.printStory),
      ]);
  },
});
