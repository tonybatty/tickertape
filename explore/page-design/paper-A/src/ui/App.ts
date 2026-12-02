import { defineComponent, h, type PropType } from "vue";
import { FitsPanel } from "./FitsPanel.js";
import { Form } from "./Form.js";
import { Machine, PrintBar } from "./Machine.js";
import { TEXT, fill } from "./text.js";
import type { PaperState } from "./usePaper.js";

/** The Desk: the form on the left and the Machine on the right on a wide screen, the Machine below on a phone. */
export const App = defineComponent({
  name: "PaperDesk",
  props: {
    paper: { type: Object as PropType<PaperState>, required: true },
    onSurface: { type: Function as PropType<(element: unknown) => void>, required: true },
    siteHref: { type: String, required: true },
  },
  setup(props) {
    return () => {
      const p = props.paper;
      return h("div", { class: ["desk", p.haunt.value ? "haunt" : ""] }, [
        h("header", { class: "desk-head" }, [
          h("h1", p.haunt.value ? TEXT.hauntPageTitle : TEXT.pageTitle),
          h("p", { class: "intro" }, TEXT.intro),
          h("p", { class: "paper-for" }, fill(TEXT.paperFor, { place: p.place.value.name })),
        ]),
        h("main", { class: "desk-main" }, [
          // Paper first: the machine is the first thing in the page, on every screen size.
          h("div", { class: "desk-machine" }, [h(Machine, { paper: p, onSurface: props.onSurface })]),
          h("div", { class: "desk-form" }, [
            h(Form, { paper: p }),
            p.buildFailed.value
              ? h("div", { class: "message", role: "alert" }, [h("p", TEXT.buildFailed), h("ol", TEXT.buildFailedSteps.map((s) => h("li", s)))])
              : null,
            h("div", { class: "desk-fits" }, [h(FitsPanel, { paper: p.paper.value, budgetCm: p.budgetCm.value })]),
          ]),
        ]),
        // The dock: Print is fixed to the foot of the screen at every size.
        h(PrintBar, { paper: p }),
        h("footer", { class: "desk-foot" }, [h("a", { href: props.siteHref }, TEXT.siteLink)]),
      ]);
    };
  },
});
