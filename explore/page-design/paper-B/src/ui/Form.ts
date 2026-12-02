import { defineComponent, h, type PropType } from "vue";
import { CITIES, cityById } from "../../../../../apps/brief/src/receipt/cities.js";
import { BUDGET_CHOICES } from "../../../../../apps/brief/src/receipt/store.js";
import { TEXT, fill } from "./text.js";
import type { PaperState } from "./usePaper.js";

const value = (event: Event): string => (event.target as HTMLInputElement | null)?.value ?? "";
const checked = (event: Event): boolean => (event.target as HTMLInputElement | null)?.checked === true;

export const Form = defineComponent({
  name: "PaperForm",
  props: { paper: { type: Object as PropType<PaperState>, required: true } },
  setup(props) {
    return () => {
      const p = props.paper;
      const place = p.place.value;
      // Open on a laptop. Folded on a phone, so the paper shows on the first screen.
      const wide = typeof matchMedia === "function" && matchMedia("(min-width: 1100px)").matches;
      return h("form", { class: "paper-form", onSubmit: (e: Event) => e.preventDefault() }, [
        h("div", { class: "field place" }, [
          h("label", { for: "paper-place" }, TEXT.placeLabel),
          h(
            "select",
            {
              id: "paper-place",
              onChange: (e: Event) => {
                const city = cityById(value(e));
                if (city !== undefined) p.setPlace(city);
              },
            },
            [
              ...(place.id === "device" ? [h("option", { value: "device", selected: true }, place.name)] : []),
              ...CITIES.map((c) => h("option", { value: c.id, selected: c.id === place.id }, `${c.name}, ${c.country}`)),
            ],
          ),
          h("button", { type: "button", onClick: () => void p.useLocation() }, TEXT.useLocation),
        ]),
        p.message.value === null
          ? null
          : h("div", { class: "message", role: "alert" }, [h("p", p.message.value.text), h("ol", p.message.value.steps.map((s) => h("li", s)))]),
        h("details", { class: "fold", open: wide }, [
        h("summary", fill("{heading} ({n})", { heading: TEXT.todosHeading, n: String(p.todos.value.length) })),
        h("fieldset", { class: "todos" }, [
          h("legend", TEXT.todosHeading),
          ...p.todos.value.map((todo, i) =>
            h("div", { class: "todo-row", key: i }, [
              h("label", { for: `todo-${i}`, class: "visually-hidden" }, fill(TEXT.todoLabel, { n: i + 1 })),
              h("input", { id: `todo-${i}`, type: "text", maxlength: 60, value: todo, onInput: (e: Event) => p.setTodo(i, value(e)) }),
              h("button", { type: "button", "aria-label": fill(TEXT.removeTodo, { n: i + 1 }), onClick: () => p.removeTodo(i) }, TEXT.remove),
            ]),
          ),
          h("button", { type: "button", onClick: () => p.addTodo() }, TEXT.addTodo),
        ]),
        ]),
        h("details", { class: "fold fold-more", open: wide }, [
        h("summary", "Note, Daily Haunt and paper length"),
        h("div", { class: "field note" }, [
          h("label", { for: "paper-note" }, TEXT.noteLabel),
          h("textarea", { id: "paper-note", rows: 3, maxlength: 500, value: p.note.value, onInput: (e: Event) => p.setNote(value(e)) }),
        ]),
        h("label", { class: "field haunt-switch" }, [
          h("input", {
            type: "checkbox",
            role: "switch",
            "aria-checked": p.haunt.value ? "true" : "false",
            checked: p.haunt.value,
            onChange: (e: Event) => p.setHaunt(checked(e)),
            // A checkbox answers Space only, and Enter in a form would do nothing here. A switch answers both.
            onKeydown: (e: KeyboardEvent) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              p.setHaunt(!p.haunt.value);
            },
          }),
          TEXT.hauntLabel,
          h("span", { class: "hint" }, p.haunt.value ? TEXT.hauntOn : TEXT.hauntOff),
        ]),
        p.caps.value.partialCut
          ? h("label", { class: "field" }, [
              h("input", { type: "checkbox", checked: p.partialCut.value, onChange: (e: Event) => p.setPartialCut(checked(e)) }),
              TEXT.cutBetweenStubs,
            ])
          : null,
        h("div", { class: "field length" }, [
          h("label", { for: "paper-length" }, TEXT.lengthLabel),
          h(
            "select",
            { id: "paper-length", onChange: (e: Event) => p.setBudget(Number(value(e))) },
            BUDGET_CHOICES.map((cm) => h("option", { value: cm, selected: cm === p.budgetCm.value }, fill(TEXT.lengthOption, { cm }))),
          ),
          h("p", { class: "hint" }, TEXT.lengthEstimate),
        ]),
        ]),
      ]);
    };
  },
});
