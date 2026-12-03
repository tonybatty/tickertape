import { describe, expect, test } from "vitest";
import { SOUND_KEY, createPrinterSound, type AudioLike } from "../src/vue/printer-sound.js";

// Feature: printer-sound. Properties 6 to 9.

function memory(initial?: string) {
  const map = new Map<string, string>(initial === undefined ? [] : [[SOUND_KEY, initial]]);
  return { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v), map };
}

/** A recording AudioContext stand-in. */
function fakeAudio(state = "running") {
  const log: string[] = [];
  const param = (name: string) => ({
    set value(v: number) {
      log.push(`${name}=${v}`);
    },
    setValueAtTime: (v: number, t: number) => void log.push(`${name}@${t.toFixed(3)}=${v}`),
    linearRampToValueAtTime: (v: number, t: number) => void log.push(`${name}->${t.toFixed(3)}=${v}`),
  });
  const node = (kind: string) => ({ connect: () => {}, start: (t: number) => void log.push(`${kind} start ${t.toFixed(3)}`), stop: () => {}, buffer: null });
  const ctx = {
    currentTime: 1,
    sampleRate: 8000,
    state,
    destination: {},
    resumed: 0,
    resume() {
      ctx.resumed += 1;
      return Promise.resolve();
    },
    createOscillator() {
      const base = node("osc");
      return {
        ...base,
        set type(t: string) {
          log.push(`osc type ${t}`);
        },
        frequency: param("freq"),
      };
    },
    createBiquadFilter() {
      return {
        connect: () => {},
        set type(t: string) {
          log.push(`filter ${t}`);
        },
        frequency: param("filterHz"),
        Q: { value: 1 },
      };
    },
    createGain: () => ({ connect: () => {}, gain: param("gain") }),
    createBuffer: (_c: number, length: number) => ({ getChannelData: () => new Float32Array(length) }),
    createBufferSource: () => node("noise"),
  };
  return { ctx: ctx as unknown as AudioLike & { resumed: number }, log };
}

describe("the setting", () => {
  test("off with nothing stored, an empty value, another value, or a storage that throws (Requirement 1.5)", () => {
    expect(createPrinterSound({ storage: memory() }).enabled.value).toBe(false);
    expect(createPrinterSound({ storage: memory("") }).enabled.value).toBe(false);
    expect(createPrinterSound({ storage: memory("yes") }).enabled.value).toBe(false);
    expect(createPrinterSound({}).enabled.value).toBe(false);
    const broken = {
      getItem: () => {
        throw new Error("no");
      },
      setItem: () => {
        throw new Error("no");
      },
    };
    const sound = createPrinterSound({ storage: broken, audio: () => fakeAudio().ctx });
    expect(sound.enabled.value).toBe(false);
    expect(sound.toggle()).toBe(true);
  });

  test("toggling on is kept for the next instance, and toggling off is kept too", () => {
    const storage = memory();
    const first = createPrinterSound({ storage, audio: () => fakeAudio().ctx });
    expect(first.toggle()).toBe(true);
    expect(createPrinterSound({ storage }).enabled.value).toBe(true);
    expect(first.toggle()).toBe(false);
    expect(createPrinterSound({ storage }).enabled.value).toBe(false);
  });
});

describe("the page's storage", () => {
  test("useStorage reads the kept choice, and later toggles are kept there; undefined changes nothing", () => {
    const storage = memory("on");
    const sound = createPrinterSound({ audio: () => fakeAudio().ctx });
    expect(sound.enabled.value).toBe(false);
    sound.useStorage(undefined);
    expect(sound.enabled.value).toBe(false);
    sound.useStorage(storage);
    expect(sound.enabled.value).toBe(true);
    sound.toggle();
    expect(storage.map.get(SOUND_KEY)).toBe("off");
  });
});

describe("the first press", () => {
  test("creates the context once and resumes it when it is suspended (Requirement 1.4)", () => {
    const made = fakeAudio("suspended");
    let calls = 0;
    const sound = createPrinterSound({ storage: memory(), audio: () => (calls++, made.ctx) });
    sound.toggle();
    expect(calls).toBe(1);
    expect(made.ctx.resumed).toBe(1);
    sound.toggle();
    sound.toggle();
    expect(calls).toBe(1);
  });
});

describe("quiet when it should be", () => {
  test("off: step and cut never ask for the audio (Requirement 4.1)", () => {
    let calls = 0;
    const sound = createPrinterSound({ storage: memory(), audio: () => (calls++, fakeAudio().ctx) });
    sound.step(0.5, 100);
    sound.cut();
    expect(calls).toBe(0);
  });

  test("on: a step plays a sawtooth with a band-pass and a high-passed hiss; the cut a square whirr and a clack", () => {
    const made = fakeAudio();
    const sound = createPrinterSound({ storage: memory("on"), audio: () => made.ctx });
    sound.step(1, 100);
    expect(made.log).toContain("osc type sawtooth");
    expect(made.log).toContain("freq=570");
    expect(made.log).toContain("filter bandpass");
    expect(made.log).toContain("filter highpass");
    expect(made.log).toContain("gain->1.004=0.05");
    made.log.length = 0;
    sound.cut();
    expect(made.log).toContain("osc type square");
    expect(made.log).toContain("freq@1.000=180");
    expect(made.log).toContain("freq->1.220=240");
    expect(made.log).toContain("filter lowpass");
    expect(made.log).toContain("noise start 1.250");
    expect(made.log).toContain("gain->1.254=0.35");
  });

  test("a step too short for its fades plays nothing", () => {
    const made = fakeAudio();
    createPrinterSound({ storage: memory("on"), audio: () => made.ctx }).step(0, 5);
    expect(made.log).toEqual([]);
  });

  test("no AudioContext, a factory that throws and a context that throws are not errors (Requirement 4.2)", () => {
    const throwing = {
      get currentTime(): number {
        throw new Error("no");
      },
    } as unknown as AudioLike;
    for (const audio of [undefined, () => { throw new Error("no"); }, () => throwing]) {
      const sound = createPrinterSound({ storage: memory("on"), ...(audio === undefined ? {} : { audio }) });
      expect(() => {
        sound.toggle();
        sound.toggle();
        sound.step(0.3, 100);
        sound.cut();
      }).not.toThrow();
    }
  });
});
