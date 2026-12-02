import { findDevice } from "@tickertape/web";
import { browserUsb } from "@tickertape/web/dom";
import { FAILURE_LINES, describeDevice, reportLines, sendCheck, type CheckFailure, type CheckKind } from "./check.js";

// The browser glue of the printer check page. The decisions are in check.ts.

const usb = browserUsb();
const app = document.getElementById("app")!;

let anyDevice = false;
let width = 576;

function element<K extends keyof HTMLElementTagNameMap>(tag: K, text = "", attrs: Record<string, string> = {}): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.textContent = text;
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  return node;
}

const status = element("p", "", { id: "status", role: "status" });
const report = element("pre", "Nothing found yet. Choose Find the printer.", { id: "report" });

function say(lines: readonly string[]): void {
  status.textContent = lines.join("\n");
  status.style.whiteSpace = "pre-line";
}

function sayFailure(reason: CheckFailure): void {
  say(FAILURE_LINES[reason]);
}

async function find(any: boolean): Promise<void> {
  if (usb === undefined) return;
  anyDevice = any;
  const result = await findDevice(usb, { anyDevice: any });
  if (!result.ok) {
    report.textContent = "Nothing found yet. Choose Find the printer.";
    sayFailure(result.reason);
    return;
  }
  report.textContent = reportLines(describeDevice(result.device)).join("\n");
  say(["Found a device. Read the report below, then try a test."]);
}

async function run(kind: CheckKind): Promise<void> {
  if (usb === undefined) return;
  say(["Sending..."]);
  const outcome = await sendCheck({ usb, kind, width, anyDevice });
  if (!outcome.ok) return sayFailure(outcome.reason);
  say([`Sent ${outcome.bytes} bytes. Look at the paper.`]);
}

function button(label: string, onClick: () => void): HTMLButtonElement {
  const b = element("button", label, { type: "button" });
  b.addEventListener("click", onClick);
  return b;
}

app.append(element("h1", "Printer check"));
if (usb === undefined) {
  app.append(element("p", "This browser cannot use USB. Use Chrome or Edge, on this page at 127.0.0.1 or on an https address."));
} else {
  const find1 = element("fieldset");
  find1.append(element("legend", "1. Find the printer"), button("Find the printer", () => void find(false)), button("Show all USB devices", () => void find(true)));

  const widths = element("fieldset");
  widths.append(element("legend", "2. Width to send"));
  for (const dots of [576, 512]) {
    const label = element("label", ` ${dots} dots`);
    const radio = element("input", "", { type: "radio", name: "width", value: String(dots) });
    if (dots === width) radio.setAttribute("checked", "");
    radio.addEventListener("change", () => {
      width = dots;
    });
    label.prepend(radio);
    widths.append(label, document.createTextNode("  "));
  }

  const tests = element("fieldset");
  tests.append(
    element("legend", "3. Tests"),
    button("Print the ruler", () => void run("ruler")),
    button("Test full cut", () => void run("full-cut")),
    button("Test partial cut", () => void run("partial-cut")),
  );

  app.append(find1, widths, tests, status, element("h2", "What the browser found"), report);
}
