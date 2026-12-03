// Feature: morning-paper, Property 1: The same input gives the same paper
// Feature: morning-paper, Property 2: The Sections come in Tony's order
// Feature: morning-paper, Property 3: Every paper names its place and date
// Feature: morning-paper, Property 10: The QR code appears only when the address is set
// Feature: morning-paper, Property 24: The paper works at every width
import { PROFILE_58MM, PROFILE_80MM } from "@tickertape/core";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { realKit } from "../../src/kit.js";
import { buildPaper } from "../../src/receipt/build.js";
import { CAPS_NONE } from "../fakes/fake-kit.js";
import { addDays, dateInWords } from "../../src/receipt/date.js";
import { drawSolution, drawSudoku, toImageData } from "../../src/receipt/sudoku-image.js";
import { puzzleFor } from "../../src/receipt/sudoku.js";
import { pickStory } from "../../src/receipt/story.js";
import { PROFILES, allParts, inputArb, squash } from "../support.js";

const RUNS = { numRuns: 100 };

describe("Property 1: The same input gives the same paper", () => {
  it("is equal for equal input, and a changed nowMs changes nothing", () => {
    fc.assert(
      fc.property(inputArb, fc.constantFrom(...PROFILES), (input, profile) => {
        const a = buildPaper(input, profile, realKit, CAPS_NONE);
        const b = buildPaper({ ...input, nowMs: input.nowMs + 12345 }, profile, realKit, CAPS_NONE);
        expect(a).toEqual(b);
      }),
      RUNS,
    );
  });
});

describe("Property 2: The Sections come in Tony's order", () => {
  it("has the masthead first and the to-dos last", () => {
    fc.assert(
      fc.property(inputArb, (input) => {
        const r = buildPaper({ ...input, budgetCm: 90 }, PROFILE_58MM, realKit, CAPS_NONE);
        expect(r.ok).toBe(true);
        if (!r.ok) return;
        const text = squash(r.text);
        const title = text.indexOf(squash(input.haunt ? "The Daily Haunt" : "The Morning Paper"));
        expect(title).toBeGreaterThanOrEqual(0);
        const sky = text.indexOf(squash(input.haunt ? "The Dark Hours" : "The Sky"));
        const stub = text.indexOf(squash("Another story?"));
        if (sky >= 0) expect(sky).toBeGreaterThan(title);
        if (stub >= 0 && sky >= 0) expect(stub).toBeGreaterThan(sky);
        if (input.todos.length > 0 && stub >= 0) expect(text.lastIndexOf(squash(input.todos[0]!))).toBeGreaterThan(stub);
      }),
      RUNS,
    );
  });
});

describe("Property 3: Every paper names its place and date", () => {
  it("holds the place and the date in words", () => {
    fc.assert(
      fc.property(inputArb, fc.constantFrom(...PROFILES), (input, profile) => {
        const r = buildPaper(input, profile, realKit, CAPS_NONE);
        expect(r.ok).toBe(true);
        if (!r.ok) return;
        expect(squash(r.text)).toContain(squash(input.place.name));
        expect(squash(r.text)).toContain(squash(dateInWords(input.date)));
      }),
      RUNS,
    );
  });
});

describe("Property 10: The QR code appears only when the address is set", () => {
  it("has a qrCode if and only if the address is set", () => {
    fc.assert(
      fc.property(inputArb, (input) => {
        const r = buildPaper({ ...input, budgetCm: 90 }, PROFILE_58MM, realKit, CAPS_NONE);
        expect(r.ok).toBe(true);
        if (!r.ok) return;
        // The code is drawn as dots beside the imprint line, so it is an image, not a `qr` item. `qr` names the address it holds.
        expect(r.qr).toBe(input.storiesAddress);
        expect(r.page.placedItems.some((i) => i.kind === "qr")).toBe(false);
        expect(squash(r.text)).toContain(squash("Another story?"));
      }),
      RUNS,
    );
  });
});

describe("Property 24: The paper works at every width", () => {
  it("builds at every width, keeps items inside, and the masthead is not taller on wide paper", () => {
    fc.assert(
      fc.property(inputArb, (input) => {
        const heights: number[] = [];
        for (const profile of PROFILES) {
          const r = buildPaper(input, profile, realKit, CAPS_NONE);
          expect(r.ok).toBe(true);
          if (!r.ok) return;
          const contentWidth = profile.printer.contentWidth ?? profile.printer.paperWidth;
          for (const item of r.page.placedItems) expect(item.x + item.width).toBeLessThanOrEqual(contentWidth);
          // CAPS_NONE: the stubs are separated by tear lines of characters, and the last n of them belong to the
          // n to-dos. Each stub's tear line is as wide as every other, and inside the content width.
          const tears = r.page.placedItems.filter((i) => i.kind === "text" && /^(- )+-?\s*$/.test(i.text ?? ""));
          const todoTears = tears.slice(Math.max(0, tears.length - input.todos.length));
          expect(todoTears.length).toBe(input.todos.length);
          for (const t of todoTears) {
            expect(t.width).toBe(todoTears[0]!.width);
            expect(t.x + t.width).toBeLessThanOrEqual(contentWidth);
          }
          const span = r.page.partSpans.find((s) => s.path.length === 2 && s.path[1] === 0);
          heights.push(span?.rowCount ?? 0);
          expect(allParts(r.document).length).toBeGreaterThan(0);
        }
        expect(heights[2]).toBeLessThanOrEqual(heights[0]!);
        void PROFILE_80MM;
      }),
      RUNS,
    );
  });
});

describe("Property 2: The Sections come in Tony's order (weather)", () => {
  it("puts the weather second, names the place, credits it and dates old data", () => {
    fc.assert(
      fc.property(inputArb, (input) => {
        const r = buildPaper({ ...input, budgetCm: 1 }, PROFILE_58MM, realKit, CAPS_NONE);
        expect(r.ok).toBe(true);
        if (!r.ok) return;
        const text = squash(r.text);
        const fit = r.fits.find((f) => f.part === "weather")!;
        if (input.weather === null) {
          expect(text).not.toContain(squash("Weather in"));
          expect(fit).toEqual({ part: "weather", state: "left-out", reason: "No data for today." });
          return;
        }
        expect(fit.state).toBe("full");
        const heading = text.indexOf(squash(`Weather in ${input.place.name}`));
        expect(heading).toBeGreaterThan(text.indexOf(squash(input.haunt ? "The Daily Haunt" : "The Morning Paper")));
        expect(heading).toBeLessThan(text.indexOf(squash("Another story?")));
        expect(text).toContain(squash("Weather data by Open-Meteo.com, CC BY 4.0."));
        expect(text.includes(squash("Weather as it was"))).toBe(input.weather.fetchedAtMs < input.nowMs);
      }),
      RUNS,
    );
  });
});

describe("Property 2: The Sections come in Tony's order (news)", () => {
  it("puts the news after the weather and On this day after the news, and says when there is none", () => {
    fc.assert(
      fc.property(inputArb, (input) => {
        const r = buildPaper({ ...input, budgetCm: 200 }, PROFILE_58MM, realKit, CAPS_NONE);
        expect(r.ok).toBe(true);
        if (!r.ok) return;
        const text = squash(r.text);
        const news = r.fits.find((f) => f.part === "news")!;
        const otd = r.fits.find((f) => f.part === "onThisDay")!;
        if (input.news === null) {
          expect(news).toEqual({ part: "news", state: "left-out", reason: "No data for today." });
          expect(otd).toEqual({ part: "onThisDay", state: "left-out", reason: "No data for today." });
          return;
        }
        const at = text.indexOf(squash("The news"));
        expect(at).toBeGreaterThan(text.indexOf(squash(input.haunt ? "The Daily Haunt" : "The Morning Paper")));
        if (input.weather !== null) expect(at).toBeGreaterThan(text.indexOf(squash("Weather in")));
        expect(text).toContain(squash("News from Wikipedia, CC BY-SA 4.0. Headlines are shortened."));
        if (input.news.data.onThisDay !== null) {
          const o = text.indexOf(squash(`On this day in ${input.news.data.onThisDay.year}`));
          expect(o).toBeGreaterThan(at);
          expect(o).toBeLessThan(text.indexOf(squash(input.haunt ? "The Dark Hours" : "The Sky")));
        }
      }),
      RUNS,
    );
  });
});

describe("Property 2: The Sections come in Tony's order (sudoku)", () => {
  it("puts the sudoku after the sky, with today's grid and yesterday's answer as two pictures", () => {
    fc.assert(
      fc.property(inputArb, fc.constantFrom(...PROFILES), (input, profile) => {
        const r = buildPaper({ ...input, budgetCm: 300 }, profile, realKit, CAPS_NONE);
        expect(r.ok).toBe(true);
        if (!r.ok) return;
        const text = squash(r.text);
        // The back page: the sudoku follows the imprint line and the note, and the to-dos come after it.
        const at = text.indexOf(squash("Sudoku"));
        expect(at).toBeGreaterThan(text.indexOf(squash("Another story?")));
        expect(at).toBeGreaterThan(text.indexOf(squash(input.haunt ? "The Dark Hours" : "The Sky")));
        for (const todo of input.todos) expect(text.lastIndexOf(squash(todo))).toBeGreaterThan(at);
        expect(text).toContain(squash("Yesterday's answer"));
        const images = r.page.placedItems.filter((i) => i.kind === "image");
        const pictures = new Set(images.map((i) => i.image!.data));
        const today = toImageData(drawSudoku(puzzleFor(input.date), profile.printer.paperWidth - 24).bitmap);
        expect(pictures.has(today.data)).toBe(true);
        const answer = toImageData(drawSolution(puzzleFor(addDays(input.date, -1)).solution, profile.printer.paperWidth).bitmap);
        expect(pictures.has(answer.data)).toBe(true);
        expect(r.fits.find((f) => f.part === "sudoku")?.state).toBe("full");
      }),
      { numRuns: 100 },
    );
  });

  it("shortens the sudoku before it removes it, and removes it last of the four", () => {
    fc.assert(
      fc.property(inputArb, fc.integer({ min: 1, max: 120 }), (input, budgetCm) => {
        const r = buildPaper({ ...input, budgetCm }, PROFILE_58MM, realKit, CAPS_NONE);
        expect(r.ok).toBe(true);
        if (!r.ok) return;
        const fit = r.fits.find((f) => f.part === "sudoku")!;
        const otd = r.fits.find((f) => f.part === "onThisDay")!;
        if (fit.state === "shortened") {
          expect(fit.reason).toBe("Yesterday's answer left out to save paper.");
          expect(squash(r.text)).not.toContain(squash("Yesterday's answer"));
        }
        if (fit.state === "left-out" && input.news?.data.onThisDay) expect(otd.state).toBe("left-out");
      }),
      { numRuns: 100 },
    );
  });
});

describe("Property 17: The story is chosen by the date and never trimmed", () => {
  it("prints the story whole after the sudoku, credited, or says why it is not there", () => {
    fc.assert(
      fc.property(inputArb, fc.integer({ min: 1, max: 300 }), (input, budgetCm) => {
        const r = buildPaper({ ...input, budgetCm }, PROFILE_58MM, realKit, CAPS_NONE);
        expect(r.ok).toBe(true);
        if (!r.ok) return;
        const text = squash(r.text);
        const story = pickStory(input.date, input.stories);
        const fit = r.fits.find((f) => f.part === "story")!;
        if (story === null) {
          expect(fit).toEqual({ part: "story", state: "left-out", reason: "No one-minute story in this build." });
          return;
        }
        if (fit.state === "left-out") {
          expect(fit.reason).toBe("Over the length budget.");
          // When it goes, all of it goes, and it goes after On this day.
          for (const p of story.text.split(/\n\s*\n/)) expect(text).not.toContain(squash(p));
          if (input.news?.data.onThisDay) expect(r.fits.find((f) => f.part === "onThisDay")!.state).toBe("left-out");
          return;
        }
        expect(text).toContain(squash(story.text));
        // The story sits on the front page, after the sky and before the imprint line.
        expect(text.indexOf(squash(story.text))).toBeGreaterThan(text.indexOf(squash(input.haunt ? "The Dark Hours" : "The Sky")));
        expect(text.indexOf(squash(story.text))).toBeLessThan(text.indexOf(squash("Another story?")));
        expect(text).toContain(squash(`From an edition of ${story.editionYear}. Public domain.`));
      }),
      { numRuns: 100 },
    );
  });
});
