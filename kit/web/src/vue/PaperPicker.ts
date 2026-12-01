import { defineComponent, h, type PropType } from "vue";
import { textProp } from "./shared.js";

const PAPERS = [58, 80] as const;
const WIDTHS = [384, 512, 576] as const;
type Paper = (typeof PAPERS)[number];
type Width = (typeof WIDTHS)[number];

export const PaperPicker = defineComponent({
  name: "PaperPicker",
  props: {
    paperMm: { type: Number as PropType<Paper>, default: 80 },
    printWidth: { type: Number as PropType<Width>, default: 576 },
    text: textProp,
  },
  emits: ["change"],
  setup(props, { emit }) {
    const valueOf = (event: unknown): number => Number((event as { target?: { value?: unknown } }).target?.value);
    // A value that is not on offer emits nothing.
    const pickPaper = (event: unknown): void => {
      const value = valueOf(event);
      if ((PAPERS as readonly number[]).includes(value)) emit("change", { paperMm: value as Paper, printWidth: props.printWidth });
    };
    const pickWidth = (event: unknown): void => {
      const value = valueOf(event);
      if ((WIDTHS as readonly number[]).includes(value)) emit("change", { paperMm: props.paperMm, printWidth: value as Width });
    };
    return () =>
      h("div", { class: "tt-paper-picker" }, [
        h("label", [
          props.text.paperLabel,
          h(
            "select",
            { onChange: pickPaper },
            PAPERS.map((mm) => h("option", { value: mm, selected: mm === props.paperMm }, props.text[mm === 58 ? "paper58" : "paper80"])),
          ),
        ]),
        h("label", [
          props.text.widthLabel,
          h(
            "select",
            { onChange: pickWidth },
            WIDTHS.map((dots) => h("option", { value: dots, selected: dots === props.printWidth }, props.text[`width${dots}`])),
          ),
        ]),
        h("p", props.text.widthHint),
      ]);
  },
});
