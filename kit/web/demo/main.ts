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
import { createApp, h } from "vue";
import { startDemo } from "./demo.js";

// The browser glue. It makes the canvas Surface when the paper element appears, and hands the
// demo a Surface that follows it. The decisions are in demo.ts and in the kit.

let current: Surface | undefined;
const surface: Surface = {
  begin: (info) => current?.begin(info),
  paintTile: (index, tile, visibleRows) => current?.paintTile(index, tile, visibleRows),
  detach: () => current?.detach(),
  clear: () => current?.clear(),
  trim: (tiles) => current?.trim(tiles),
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

createApp({
  render() {
    const visible = demo.controlsVisible();
    return h("main", [
      h(ScreenPrinter, {
        surfaceReady: printing.receiptShown.value,
        plainText: printing.plainText.value,
        onSurface: (element: unknown) => {
          current = canvasSurface(element as SurfaceContainer);
        },
        onTear: () => printing.tearOff(),
        onSkip: () => printing.finishFeed(),
      }),
      h(PrintButton, { job: printing.job.value, onPrint: () => void printing.print() }),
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
        onChange: (c: { paperMm: 58 | 80; printWidth: number }) => printing.setPaper(c.paperMm, c.printWidth),
      }),
      h(DevRuler, { developer: visible.DevRuler, reading: printing.reading.value }),
    ]);
  },
}).mount("#app");
