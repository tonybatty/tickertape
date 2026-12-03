import { GENERIC_58MM, type Surface } from "@tickertape/web";
import { browserEnv, browserReducedMotion, canvasSurface, type SurfaceContainer } from "@tickertape/web/dom";
import { ScreenPrinter, usePrinting } from "@tickertape/web/vue";
import { createApp, defineComponent, h, nextTick, onMounted } from "vue";
import { SITE_TEXT } from "./copy";
import { makeHello } from "./hello-receipt";
import "@tickertape/web/press.css";
import "./style.css";

// The browser glue. The receipt is the kit's output for hello-document.ts, drawn on the same screen printer as the apps.
// The page has no storage, no button and no network call. A tap on the paper finishes the feed.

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
    };

    const App = defineComponent({
      setup() {
        const printing = usePrinting({
          document: hello.expanded,
          profile: GENERIC_58MM,
          appName: "tickertape-site",
          env: browserEnv(),
          surface: () => surface,
          clock: { sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)) },
          reducedMotion: browserReducedMotion,
        });
        // After the next render, so the Control has given its element to the surface before the first row is drawn.
        onMounted(() => void nextTick().then(() => printing.print()));
        return () =>
          h(ScreenPrinter, {
            plainText: printing.plainText.value,
            job: printing.job.value,
            onSurface: (element: unknown) => {
              current = canvasSurface(element as SurfaceContainer);
            },
            onSkip: () => printing.finishFeed(),
          });
      },
    });
    createApp(App).mount(mount);
  }
}
