import { GENERIC_58MM, type Surface } from "@tickertape/web";
import { applyLook, browserEnv, browserReducedMotion, canvasSurface, type SurfaceContainer } from "@tickertape/web/dom";
import { PrinterRow, ScreenPrinter, usePrinting } from "@tickertape/web/vue";
import { createApp, defineComponent, h, nextTick, onMounted } from "vue";
import { SITE_TEXT } from "./copy";
import { helloProfile, makeHello } from "./hello-receipt";
import "@tickertape/web/press.css";
import "@tickertape/web/newspaper.css";
import "./front.css";

// The browser glue. The receipt is the kit's output for hello-document.ts, drawn on the same screen printer as the apps.
// The page has no storage, no button and no network call. A tap on the paper finishes the feed.

// The look. The site has no Dark tales state (no storage, no network), so it opens in the light look and stays there.
applyLook(document.documentElement, false);

// The date line shows today's date. The page text stands in until this runs, and when scripts are off.
const dateLine = document.querySelector("[data-date-line]");
if (dateLine !== null) {
  const now = new Date();
  dateLine.textContent = now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  dateLine.setAttribute("datetime", now.toISOString().slice(0, 10));
}

const mount = document.getElementById("hello-paper");
const hello = makeHello(GENERIC_58MM);

if (mount !== null) {
  if (!hello.ok) {
    // The rest of the page is plain HTML and stays as it is (Requirement 4.5).
    mount.textContent = SITE_TEXT.drawFailed;
  } else {
    // The Control gives its element when it appears. The surface follows it, as in the kit's demo.
    let current: Surface | undefined;
    const surface: Surface = {
      begin: (info) => current?.begin(info),
      paintTile: (index, tile, visibleRows) => current?.paintTile(index, tile, visibleRows),
      detach: () => current?.detach(),
      clear: () => current?.clear(),
      trim: (tiles) => current?.trim(tiles),
      reveal: (rows) => current?.reveal?.(rows),
    };

    // A few seconds for this receipt, whatever its height, so a visitor sees it feed out.
    const profile = helloProfile(GENERIC_58MM, hello.bitmap.height);
    const App = defineComponent({
      setup() {
        const printing = usePrinting({
          document: hello.expanded,
          profile,
          appName: "tickertape-site",
          env: browserEnv(),
          surface: () => surface,
          clock: { sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)) },
          reducedMotion: browserReducedMotion,
        });
        // After the next render, so the Control has given its element to the surface before the first row is drawn.
        onMounted(() => void nextTick().then(() => printing.print()));
        return () => [
          h(PrinterRow, { printing }),
          h(ScreenPrinter, {
            plainText: printing.plainText.value,
            job: printing.job.value,
            paper: { widthDots: profile.printer.printHeadWidth, paperMm: profile.web.paperMm, dotsPerMm: profile.printer.dotsPerMm },
            feeding: printing.feeding.value,
            cut: printing.cutting.value,
            onSurface: (element: unknown) => {
              current = canvasSurface(element as SurfaceContainer);
            },
            onSkip: () => printing.finishFeed(),
          }),
        ];
      },
    });
    createApp(App).mount(mount);
  }
}
