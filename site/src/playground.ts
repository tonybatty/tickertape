import { GENERIC_58MM, type Surface } from "@tickertape/web";
import { browserEnv, canvasSurface, type SurfaceContainer } from "@tickertape/web/dom";
import { ScreenPrinter, usePrinting } from "@tickertape/web/vue";
import type { ReceiptDocument } from "@tickertape/core";
import { createApp, defineComponent, h, nextTick, onMounted } from "vue";
import { checkDocument } from "./playground-core";
import { EXAMPLES } from "./playground-examples";
import { PLAYGROUND_TEXT as T } from "./playground-text";
import "./style.css";

// The browser glue of the playground. It prints on the same screen printer as the home page, with the same hook.
// No storage, no network call. The paper comes out in one go, so the receipt follows the typing.

const DEBOUNCE_MS = 300;

const mount = document.getElementById("hello-paper");
const box = document.querySelector<HTMLTextAreaElement>("[data-box]");
const message = document.querySelector<HTMLElement>("[data-message]");
const examples = document.querySelector<HTMLElement>("[data-examples]");

if (mount !== null && box !== null && message !== null && examples !== null) {
  let current: Surface | undefined;
  const surface: Surface = {
    begin: (info) => current?.begin(info),
    paintTile: (index, tile, visibleRows) => current?.paintTile(index, tile, visibleRows),
    detach: () => current?.detach(),
    clear: () => current?.clear(),
    trim: (tiles) => current?.trim(tiles),
    reveal: (rows) => current?.reveal?.(rows),
  };
  /** The document the next print reads. Only a document that passed `checkDocument` gets here. */
  let toPrint: ReceiptDocument | undefined;
  /** Prints go one after another, so a new print never starts on top of the one before. */
  let queue: Promise<unknown> = Promise.resolve();
  let schedule: (() => void) | undefined;

  const App = defineComponent({
    setup() {
      const printing = usePrinting({
        document: () => toPrint as ReceiptDocument,
        profile: GENERIC_58MM,
        appName: "tickertape-playground",
        env: browserEnv(),
        surface: () => surface,
        clock: { sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)) },
        reducedMotion: () => true,
      });
      schedule = () => {
        queue = queue.then(() => printing.print()).catch(() => undefined);
      };
      onMounted(() => void nextTick().then(() => check()));
      return () =>
        h(ScreenPrinter, {
          plainText: printing.plainText.value,
          onSurface: (element: unknown) => {
            current = canvasSurface(element as SurfaceContainer);
          },
          onSkip: () => printing.finishFeed(),
        });
    },
  });

  /** Checks the box. A valid document is printed. Anything else leaves the screen as it was. */
  function check(): void {
    const result = checkDocument(box!.value, GENERIC_58MM);
    message!.textContent = result.ok ? T.valid : result.message;
    message!.dataset["state"] = result.ok ? "valid" : "invalid";
    if (!result.ok) return;
    toPrint = result.expanded;
    schedule?.();
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  box.addEventListener("input", () => {
    if (timer !== undefined) clearTimeout(timer);
    timer = setTimeout(check, DEBOUNCE_MS);
  });

  for (const example of EXAMPLES) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = `${T.loadPrefix} ${example.name}`;
    button.addEventListener("click", () => {
      if (timer !== undefined) clearTimeout(timer);
      box.value = example.text;
      check();
    });
    examples.append(button);
  }

  box.value = EXAMPLES[0]!.text;
  createApp(App).mount(mount);
}
