import type { ReceiptDocument } from "@tickertape/core";
import { MUNBYN_ITPP047, createScreenPrinter, runJob, type Clock, type JobState, type StorageLike, type Surface } from "@tickertape/web";
import { usePrinting, type Printing } from "@tickertape/web/vue";
import { computed, ref, shallowRef, type ComputedRef, type Ref } from "vue";
import { realKit } from "../kit.js";
import { buildPaper } from "../receipt/build.js";
import { detectCapabilities } from "../receipt/capabilities.js";
import { nearestCity } from "../receipt/cities.js";
import { dateInZone } from "../receipt/date.js";
import { EXAMPLE_TODOS, MAX_NOTE_CHARS, hauntOn, loadSettings, saveSetting, savedSections } from "../receipt/store.js";
import { MAX_TODOS, MAX_TODO_CHARS } from "../receipt/todos.js";
import type { Capabilities, ChoosableId, Dated, NewsDay, PaperResult, Place, WeatherDay } from "../receipt/types.js";
import { loadNews, loadWeather, type Fetcher } from "../receipt/data.js";
import { TEXT, fill } from "./text.js";

// The one place with state. It holds the form, saves the settings, builds the paper with buildPaper,
// draws the preview with runJob on a screen printer (no feed, never USB) and prints with usePrinting.

/** The page's own fetch. It is the only place `fetch` is written in the app. */
export const browserFetcher: Fetcher = (url, init) => fetch(url, init);

export interface GeolocationLike {
  getCurrentPosition(
    ok: (position: { coords: { latitude: number; longitude: number } }) => void,
    fail: (error: unknown) => void,
    options: { timeout: number; maximumAge: number },
  ): void;
}

export interface PaperDeps {
  storage: StorageLike;
  surface: () => Surface;
  clock: Clock;
  env: { usb?: unknown; isSecureContext?: boolean };
  nowMs: () => number;
  release: boolean;
  fetcher: Fetcher;
  timeoutMs?: number;
  storiesAddress: string | null;
  reducedMotion: () => boolean;
  geolocation?: GeolocationLike;
  /** The device's own time zone. */
  timeZone?: () => string;
  schedule?: (fn: () => void, ms: number) => unknown;
  cancel?: (handle: unknown) => void;
  debounceMs?: number;
}

export type SlipState = "idle" | "printing" | "done" | "failed";

export interface Message {
  text: string;
  steps: readonly string[];
}

export interface PaperState {
  place: Ref<Place>;
  todos: Ref<string[]>;
  note: Ref<string>;
  haunt: Ref<boolean>;
  partialCut: Ref<boolean>;
  budgetCm: Ref<number>;
  sections: Ref<Record<ChoosableId, boolean>>;
  firstVisit: Ref<boolean>;
  message: Ref<Message | null>;
  paper: Ref<PaperResult | null>;
  buildFailed: Ref<boolean>;
  caps: ComputedRef<Capabilities>;
  printing: Printing;
  slip: ComputedRef<SlipState>;
  previewCount: Ref<number>;
  /** Settles when the fetch on open and its preview are done. */
  opened: Promise<void>;
  /** How many times the feeds were fetched. */
  fetches: Ref<number>;
  setPlace(place: Place): void;
  setTodo(index: number, text: string): void;
  addTodo(): void;
  removeTodo(index: number): void;
  setNote(text: string): void;
  setHaunt(on: boolean): void;
  setPartialCut(on: boolean): void;
  setBudget(cm: number): void;
  setSection(id: ChoosableId, on: boolean): void;
  useLocation(): Promise<void>;
  print(): Promise<JobState>;
  /** Print now (print-now spec): waits until the paper is ready, then prints once with no click and no chooser. */
  printNow(): Promise<JobState>;
  /** Builds now, with no wait. */
  rebuild(): PaperResult;
  /** Builds now and draws the preview, with no feed. */
  preview(): Promise<void>;
}

export function usePaper(deps: PaperDeps): PaperState {
  const saved = loadSettings(deps.storage, deps.release);
  const place = ref<Place>(saved.place);
  const todos = ref<string[]>(saved.todos ?? [...EXAMPLE_TODOS]);
  const firstVisit = ref(saved.todos === null);
  const note = ref(saved.note);
  const haunt = ref(hauntOn(saved, deps.release));
  const partialCut = ref(saved.partialCut);
  const budgetCm = ref(saved.budgetCm);
  const sections = ref(saved.sections);
  const message = ref<Message | null>(null);
  const paper = shallowRef<PaperResult | null>(null);
  const buildFailed = ref(false);
  const previewCount = ref(0);
  const weather = shallowRef<Dated<WeatherDay> | null>(null);
  const fetches = ref(0);
  const news = shallowRef<Dated<NewsDay> | null>(null);

  const today = (): string => dateInZone(deps.nowMs(), place.value.timeZone);

  /** Fetches the feeds once. Called on open, on each Place change and on Print, and at no other time. */
  async function refreshData(): Promise<void> {
    fetches.value += 1;
    const nowMs = deps.nowMs();
    const dataDeps = { fetcher: deps.fetcher, nowMs, storage: deps.storage, ...(deps.timeoutMs !== undefined ? { timeoutMs: deps.timeoutMs } : {}) };
    const date = today();
    const [w, n] = await Promise.all([loadWeather(place.value, date, dataDeps), loadNews(date, dataDeps)]);
    weather.value = w;
    news.value = n;
  }

  // The document Print uses. usePrinting reads `document` at each print, so a getter hands it the latest.
  let current: ReceiptDocument = { version: "1", parts: [] } as unknown as ReceiptDocument;
  const options = {
    get document(): ReceiptDocument {
      return current;
    },
    profile: MUNBYN_ITPP047,
    appName: "paper",
    env: deps.env,
    surface: deps.surface,
    clock: deps.clock,
    storage: deps.storage,
    reducedMotion: deps.reducedMotion,
  };
  const printing = usePrinting(options);

  const capsMemo = new Map<number, Capabilities>();
  const caps = computed<Capabilities>(() => {
    const width = printing.profile.value.printer.paperWidth;
    let found = capsMemo.get(width);
    if (found === undefined) {
      found = detectCapabilities(realKit, printing.profile.value);
      capsMemo.set(width, found);
    }
    return found;
  });

  const slip = computed<SlipState>(() => {
    const kind = printing.job.value.kind;
    if (kind === "done") return "done";
    if (kind === "failed") return "failed";
    if (kind === "drawing" || kind === "sending") return "printing";
    return "idle";
  });

  function rebuild(): PaperResult {
    const nowMs = deps.nowMs();
    const result = buildPaper(
      {
        date: dateInZone(nowMs, place.value.timeZone),
        place: place.value,
        haunt: haunt.value,
        todos: todos.value.map((t) => t.trim()).filter((t) => t.length > 0),
        note: note.value,
        weather: weather.value,
        news: news.value,
        storiesAddress: deps.storiesAddress,
        budgetCm: budgetCm.value,
        sections: sections.value,
        partialCut: partialCut.value,
        nowMs,
      },
      printing.profile.value,
      realKit,
      caps.value,
    );
    if (result.ok) {
      paper.value = result;
      current = result.document;
      buildFailed.value = false;
    } else buildFailed.value = true;
    return result;
  }

  async function preview(): Promise<void> {
    const result = rebuild();
    if (!result.ok) return;
    previewCount.value += 1;
    // The press waits until Print is pressed once. After that, a change redraws the paper at once.
    if (!printing.receiptShown.value) return;
    const screen = createScreenPrinter({ surface: deps.surface(), profile: printing.profile.value, clock: deps.clock, reducedMotion: () => true });
    await runJob({ document: result.document, profile: printing.profile.value, transport: screen, onState: () => {} });
  }

  const schedule = deps.schedule ?? ((fn: () => void, ms: number) => setTimeout(fn, ms));
  const cancel = deps.cancel ?? ((handle: unknown) => clearTimeout(handle as ReturnType<typeof setTimeout>));
  let pending: unknown = null;
  function changed(): void {
    if (pending !== null) cancel(pending);
    pending = schedule(() => {
      pending = null;
      void preview();
    }, deps.debounceMs ?? 300);
  }

  function saveTodos(): void {
    firstVisit.value = false;
    saveSetting(deps.storage, "todos", todos.value.map((t) => t.trim()).filter((t) => t.length > 0));
  }

  // The first paper is drawn at once, so a first visit sees a finished paper, then again with the feeds.
  void preview();
  const opened = refreshData().then(() => preview());

  function placeChanged(): void {
    void refreshData().then(() => preview());
  }

  return {
    place,
    todos,
    note,
    haunt,
    partialCut,
    budgetCm,
    sections,
    firstVisit,
    message,
    paper,
    buildFailed,
    caps,
    printing,
    slip,
    previewCount,
    rebuild,
    preview,
    setPlace(next) {
      place.value = next;
      saveSetting(deps.storage, "place", next);
      placeChanged();
    },
    setTodo(index, text) {
      if (index < 0 || index >= todos.value.length) return;
      const next = [...todos.value];
      next[index] = Array.from(text).slice(0, MAX_TODO_CHARS).join("");
      todos.value = next;
      saveTodos();
      changed();
    },
    addTodo() {
      if (todos.value.length >= MAX_TODOS) {
        message.value = { text: TEXT.tooManyTodos, steps: TEXT.tooManySteps };
        return;
      }
      message.value = null;
      todos.value = [...todos.value, ""];
      saveTodos();
    },
    removeTodo(index) {
      todos.value = todos.value.filter((_, i) => i !== index);
      message.value = null;
      saveTodos();
      changed();
    },
    setNote(text) {
      note.value = text.slice(0, MAX_NOTE_CHARS);
      saveSetting(deps.storage, "note", note.value);
      changed();
    },
    setHaunt(on) {
      haunt.value = on;
      saveSetting(deps.storage, "haunt", on);
      changed();
    },
    setPartialCut(on) {
      partialCut.value = on;
      saveSetting(deps.storage, "partialCut", on);
      changed();
    },
    setBudget(cm) {
      budgetCm.value = cm;
      saveSetting(deps.storage, "budget", cm);
      changed();
    },
    setSection(id, on) {
      sections.value = { ...sections.value, [id]: on };
      saveSetting(deps.storage, "sections", savedSections(sections.value));
      changed();
    },
    useLocation() {
      const geo = deps.geolocation;
      const failed = (): void => {
        message.value = { text: fill(TEXT.locationFailed, { place: place.value.name }), steps: TEXT.locationSteps };
      };
      if (geo === undefined) {
        failed();
        return Promise.resolve();
      }
      return new Promise<void>((resolve) => {
        try {
          geo.getCurrentPosition(
            (position) => {
              const lat = Math.round(position.coords.latitude * 100) / 100;
              const lon = Math.round(position.coords.longitude * 100) / 100;
              const zone = deps.timeZone?.() ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
              message.value = null;
              const near: Place = { id: "device", name: `Near ${nearestCity(lat, lon).name}`, country: "", lat, lon, timeZone: zone };
              place.value = near;
              saveSetting(deps.storage, "place", near);
              placeChanged();
              resolve();
            },
            () => {
              failed();
              resolve();
            },
            { timeout: 10_000, maximumAge: 600_000 },
          );
        } catch {
          failed();
          resolve();
        }
      });
    },
    opened,
    fetches,
    async printNow() {
      // Ready means the feeds are fetched or their fallbacks settled, and the paper is built.
      await opened;
      const result = rebuild();
      if (!result.ok) return printing.job.value;
      return printing.printNow();
    },
    async print() {
      // The last receipt goes the moment Print is pressed, not after the fetch (front-exit-printer, requirement 5.3).
      printing.clearSlip();
      await refreshData();
      const result = rebuild();
      if (!result.ok) return printing.job.value;
      return printing.print();
    },
  };
}
