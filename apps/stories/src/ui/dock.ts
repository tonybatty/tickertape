import { defineComponent, h, type PropType } from "vue";
import { SHELF_BUTTONS } from "../shelves.js";
import { SCREEN_TEXT, type AppText } from "../text.js";

/** The key panel: the heading and the Dark_Switch on top, the three-way length choice below. No button is ever disabled (Requirement 2.3). */
export const Dock = defineComponent({
  name: "Dock",
  props: {
    darkTales: { type: Boolean, default: true },
    text: { type: Object as PropType<AppText>, default: () => SCREEN_TEXT },
    /** The length that is checked (length-choice spec, Requirement 1.4). */
    chosen: { type: Number as PropType<1 | 3 | 5>, default: 5 },
    busy: { type: Boolean, default: false },
  },
  emits: ["shelf", "print", "dark"],
  setup(props, { emit }) {
    return () =>
      h("div", { class: "dock-inner" }, [
        h("div", { class: "dock-head" }, [
          h("p", { id: "dock-title", class: "dock-title" }, props.text.panelTitle),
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
        // One choice from three (length-choice spec). Native radios give the arrow keys and the single tab stop; a change only chooses.
        h(
          "div",
          { class: "length", role: "radiogroup", "aria-labelledby": "dock-title" },
          SHELF_BUTTONS.map((button) =>
            h("label", { class: "length-option" }, [
              h("input", { type: "radio", name: "length", class: "length-input", value: String(button.shelf), checked: button.shelf === (props.chosen ?? 5), onChange: () => emit("shelf", button.shelf) }),
              h("span", { class: "length-face" }, [
                h("span", { class: "length-dot", "aria-hidden": "true" }),
                h("span", { class: "shelf-number" }, String(button.minutes)),
                // A real space, so the visible text reads "3 minutes" and the name is that text.
                " ",
                h("span", { class: "shelf-unit" }, button.minutes === 1 ? "minute" : "minutes"),
              ]),
            ]),
          ),
        ),
        h("button", { type: "button", class: "tt-button print-story", "data-testid": "print-story", onClick: () => emit("print") }, props.busy ? props.text.printStoryBusy : props.text.printStory),
      ]);
  },
});
