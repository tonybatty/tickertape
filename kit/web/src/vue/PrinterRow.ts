import { defineComponent, h, ref, type PropType } from "vue";
import { fillText } from "../text.js";
import type { PrintWidth } from "../profile.js";
import { statusView } from "../views.js";
import { PaperPicker } from "./PaperPicker.js";
import { textProp } from "./shared.js";
import type { Printing } from "./use-printing.js";

/**
 * The status row above the printer on all three pages (print-controls spec, requirement 2; printer-settings spec).
 * The status line is at the left. At the right are Connect a printer, or the printer's name with a green light and
 * "Connected", and the Printer line with Change. It wraps to two lines on a phone (press.css).
 */
export const PrinterRow = defineComponent({
  name: "PrinterRow",
  props: {
    printing: { type: Object as PropType<Printing>, required: true },
    text: textProp,
    /** Called after the visitor changes the paper in the pickers, so a page can rebuild what it shows. */
    onPaper: { type: Function as PropType<() => void>, default: undefined },
  },
  setup(props) {
    const open = ref(false);
    return () => {
      const p = props.printing;
      const t = props.text;
      const view = statusView(p.job.value, t);
      // One status line only (print-controls spec, Requirement 2.2). After a print on the screen it carries the short hint that the
      // receipt can also go to a real printer (printer-settings spec, Requirement 1.4).
      const hint = view.kind === "done" && p.canPrint.value && p.printer.value === null && !p.afterCancel.value;
      const line = hint ? `${view.line} ${t.connectHint}` : view.line;
      const paperMm = p.profile.value.web.paperMm;
      const dots = p.profile.value.printer.printHeadWidth;
      const connected = p.printer.value;
      const right = [];
      if (p.canPrint.value) {
        if (connected === null) {
          right.push(h("button", { type: "button", class: "tt-connect-button", "data-testid": "connect", onClick: () => void p.connect() }, t.connectButton));
          if (p.afterCancel.value) right.push(h("button", { type: "button", class: "tt-connect-button", onClick: () => void p.connectAny() }, t.connectAnyButton));
        } else {
          right.push(
            h("span", { class: "tt-connected", "data-testid": "connected" }, [
              h("span", { class: "tt-light", "aria-hidden": "true" }),
              h("span", { class: "tt-connected__name" }, connected.name),
              h("span", { class: "tt-connected__word" }, t.connectedWord),
            ]),
          );
        }
      }
      right.push(
        h("span", { class: "tt-printer-line", "data-testid": "printer-line" }, [
          h("span", fillText(t.printerLine, { paper: paperMm, dots })),
          h("button", { type: "button", class: "tt-change", "aria-expanded": String(open.value), onClick: () => (open.value = !open.value) }, t.changeButton),
        ]),
      );
      const below = [];
      if (connected !== null && connected.recognised !== "") {
        below.push(h("p", { class: "tt-recognised", "data-testid": "recognised" }, fillText(t.recognisedLine, { name: connected.recognised, paper: paperMm })));
      }
      if (connected !== null && p.needsPaper.value) {
        below.push(
          h("div", { class: "tt-ask", role: "group", "aria-label": t.askPaper, "data-testid": "ask-paper" }, [
            h("p", { class: "tt-ask__title" }, t.askPaper),
            h("button", { type: "button", onClick: () => p.choosePaper(58) }, t.paper58),
            h("button", { type: "button", onClick: () => p.choosePaper(80) }, t.paper80),
            h("button", { type: "button", class: "tt-ask__test", onClick: () => void p.widthTest() }, t.widthTestButton),
            h("p", { class: "tt-ask__hint" }, t.widthTestHint),
          ]),
        );
      }
      if (open.value) {
        below.push(
          h(PaperPicker, {
            text: t,
            paperMm,
            printWidth: dots as PrintWidth,
            onChange: (c: { paperMm: 58 | 80; printWidth: number }) => {
              p.setPaper(c.paperMm, c.printWidth);
              props.onPaper?.();
            },
          }),
        );
      }
      return h("div", { class: "tt-row", "data-testid": "printer-row" }, [
        h("div", { class: "tt-row__main" }, [
          h("p", { class: "tt-status", role: "status", "data-kind": view.kind, title: line }, line),
          h("div", { class: "tt-row__printer" }, right),
        ]),
        ...below,
      ]);
    };
  },
});
