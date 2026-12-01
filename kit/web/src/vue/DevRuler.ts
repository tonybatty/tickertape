import { defineComponent, h, type PropType } from "vue";
import { rulerView } from "../views.js";
import { textProp } from "./shared.js";

export const DevRuler = defineComponent({
  name: "DevRuler",
  props: {
    developer: { type: Boolean, default: false },
    reading: { type: Object as PropType<{ lengthCm: number; inkMetres: number } | null>, default: null },
    text: textProp,
  },
  setup(props) {
    return () =>
      props.developer === true
        ? h("div", { class: "tt-ruler" }, rulerView(props.reading, props.text).map((line) => h("p", line)))
        : null;
  },
});
