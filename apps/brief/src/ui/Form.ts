import { defineComponent, h, type PropType } from "vue";
import { CITIES, cityById } from "../receipt/cities.js";
import { BUDGET_CHOICES } from "../receipt/store.js";
import { CHOOSABLE } from "../receipt/types.js";
import { FitsPanel } from "./FitsPanel.js";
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
      return h("form", { class: "paper-form", onSubmit: (e: Event) => e.preventDefault() }, [
        h("h2", { class: "order-head" }, TEXT.orderHeading),
        h("p", { class: "order-intro" }, TEXT.orderIntro),
        h("div", { class: "form-part field" }, [
          h("label", { for: "paper-place" }, TEXT.placeLabel),
          h("div", { class: "row" }, [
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
            h("button", { type: "button", class: "tt-button tt-button--secondary", onClick: () => void p.useLocation() }, TEXT.useLocation),
          ]),
        ]),
        p.message.value === null
          ? null
          : h("div", { class: "message", role: "alert" }, [h("p", p.message.value.text), h("ol", p.message.value.steps.map((s) => h("li", s)))]),
        h("fieldset", { class: "form-part todos" }, [
          h("legend", TEXT.todosHeading),
          ...p.todos.value.map((todo, i) =>
            h("div", { class: "todo-row", key: i }, [
              h("label", { for: `todo-${i}`, class: "visually-hidden" }, fill(TEXT.todoLabel, { n: i + 1 })),
              h("input", { id: `todo-${i}`, type: "text", maxlength: 60, value: todo, onInput: (e: Event) => p.setTodo(i, value(e)) }),
              h("button", { type: "button", class: "remove", "aria-label": fill(TEXT.removeTodo, { n: i + 1 }), onClick: () => p.removeTodo(i) }, TEXT.remove),
            ]),
          ),
          h("button", { type: "button", class: "add-todo", onClick: () => p.addTodo() }, TEXT.addTodo),
        ]),
        h("div", { class: "form-part field" }, [
          h("label", { for: "paper-note" }, TEXT.noteLabel),
          h("textarea", { id: "paper-note", rows: 3, maxlength: 500, value: p.note.value, onInput: (e: Event) => p.setNote(value(e)) }),
        ]),
        h("label", { class: "form-part haunt-switch" }, [
          h("span", TEXT.hauntLabel),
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
        ]),
        h("fieldset", { class: "form-part sections" }, [
          h("legend", { class: "field-label" }, TEXT.sectionsHeading),
          h("p", { class: "sections-intro" }, TEXT.sectionsIntro),
          ...CHOOSABLE.map((id) =>
            h("label", { class: "haunt-switch section-switch", key: id }, [
              h("span", TEXT.sectionNames[id]),
              h("input", {
                type: "checkbox",
                role: "switch",
                "data-section": id,
                "aria-checked": p.sections.value[id] ? "true" : "false",
                checked: p.sections.value[id],
                onChange: (e: Event) => p.setSection(id, checked(e)),
                onKeydown: (e: KeyboardEvent) => {
                  if (e.key !== "Enter") return;
                  e.preventDefault();
                  p.setSection(id, !p.sections.value[id]);
                },
              }),
            ]),
          ),
        ]),
        p.caps.value.partialCut
          ? h("label", { class: "form-part cut-between" }, [
              h("input", { type: "checkbox", checked: p.partialCut.value, onChange: (e: Event) => p.setPartialCut(checked(e)) }),
              TEXT.cutBetweenStubs,
            ])
          : null,
        h("div", { class: "form-part field" }, [
          h("label", { for: "paper-length" }, TEXT.lengthLabel),
          h(
            "select",
            { id: "paper-length", onChange: (e: Event) => p.setBudget(Number(value(e))) },
            BUDGET_CHOICES.map((cm) => h("option", { value: cm, selected: cm === p.budgetCm.value }, fill(TEXT.lengthOption, { cm }))),
          ),
          // Inside the card, under the picker (paper-page-finish, Requirement 9.4).
          h(FitsPanel, { paper: p.paper.value, budgetCm: p.budgetCm.value }),
        ]),
      ]);
    };
  },
});
