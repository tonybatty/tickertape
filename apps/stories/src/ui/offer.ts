import { defineComponent, h, type PropType } from "vue";
import type { Offer } from "../choose.js";

/** What a Shelf_Button gives when its Pool is empty: a plain notice and one button for each Choice. */
export const OfferNotice = defineComponent({
  name: "OfferNotice",
  props: { offer: { type: Object as PropType<Offer>, required: true } },
  emits: ["choose"],
  setup(props, { emit }) {
    return () =>
      h("section", { class: "offer", role: "status", "data-testid": "offer" }, [
        h("p", { class: "offer-title" }, props.offer.title),
        h(
          "div",
          { class: "offer-choices" },
          props.offer.choices.map((choice) => h("button", { type: "button", class: "tt-button choice-button", onClick: () => emit("choose", choice) }, choice.label)),
        ),
      ]);
  },
});
