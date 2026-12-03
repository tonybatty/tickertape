/// <reference types="vite/client" />
import type { PrintWidth, Surface } from "@tickertape/web";
import { browserDownloader, browserEnv, browserStorage, canvasSurface, type SurfaceContainer } from "@tickertape/web/dom";
import {
  BrowserNote,
  DevRuler,
  ErrorNotice,
  PaperPicker,
  PrintButton,
  PrinterConnect,
  PrinterStatus,
  SaveBytes,
  SavePng,
  ScreenPrinter,
} from "@tickertape/web/vue";
import { createApp, h, ref } from "vue";
import { addTodoButton, startDemo, type ButtonDocument } from "./demo.js";

// The browser glue. It makes the canvas Surface when the paper element appears, and hands the
// demo a Surface that follows it. The decisions are in demo.ts and in the kit.

let current: Surface | undefined;
const surface: Surface = {
  begin: (info) => current?.begin(info),
  paintTile: (index, tile, visibleRows) => current?.paintTile(index, tile, visibleRows),
  detach: () => current?.detach(),
  clear: () => current?.clear(),
  trim: (tiles) => current?.trim(tiles),
  reveal: (rows) => current?.reveal?.(rows),
};

const demo = startDemo({
  surface,
  clock: { sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)) },
  env: browserEnv(),
  storage: browserStorage(),
  downloader: browserDownloader(),
  developer: import.meta.env.DEV,
});
const { printing } = demo;
// A torn stub changes nothing reactive, so this count makes the page draw the stub buttons again.
const torn = ref(0);

createApp({
  render() {
    void torn.value;
    const visible = demo.controlsVisible();
    const shown = demo.active();
    const profile = shown.profile.value;
    return h("main", [
      h(ScreenPrinter, {
        surfaceReady: shown.receiptShown.value,
        plainText: shown.plainText.value,
        printer: shown.job.value.kind === "drawing" || shown.job.value.kind === "sending" ? null : shown.stubs,
        paper: { widthDots: profile.printer.printHeadWidth, paperMm: profile.web.paperMm, dotsPerMm: profile.printer.dotsPerMm },
        onSurface: (element: unknown) => {
          current = canvasSurface(element as SurfaceContainer);
        },
        onTear: () => shown.tearOff(),
        onSkip: () => shown.finishFeed(),
        onTearStub: () => void torn.value++,
      }),
      h(PrintButton, { job: printing.job.value, onPrint: () => void demo.print() }),
      h(PrinterConnect, {
        visible: visible.PrinterConnect,
        afterCancel: printing.afterCancel.value,
        onConnect: () => void printing.connect(),
        onConnectAny: () => void printing.connectAny(),
      }),
      h(PrinterStatus, { job: printing.job.value }),
      h(BrowserNote, { visible: visible.BrowserNote }),
      h(ErrorNotice, { job: printing.job.value }),
      h(SavePng, { visible: visible.SavePng, stopped: printing.stopped.value, onSave: () => printing.savePng() }),
      h(SaveBytes, { visible: visible.SaveBytes, onSave: () => printing.saveBytes() }),
      h(PaperPicker, {
        paperMm: printing.profile.value.web.paperMm,
        printWidth: printing.profile.value.printer.printHeadWidth as PrintWidth,
        onChange: (c: { paperMm: 58 | 80; printWidth: number }) => {
          printing.setPaper(c.paperMm, c.printWidth);
          demo.todo.setPaper(c.paperMm, c.printWidth);
        },
      }),
      h(DevRuler, { developer: visible.DevRuler, reading: printing.reading.value }),
    ]);
  },
}).mount("#app");

// The second button: the to-do stubs, where a tap on a stub tears it off.
addTodoButton(document as unknown as ButtonDocument, () => void demo.printTodo());
