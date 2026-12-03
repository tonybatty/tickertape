import { ref, type Ref } from "vue";
import { CUT_SOUND, stepSound } from "../sound-params.js";
import type { StorageLike } from "../settings.js";

// The printer sound (printer-sound spec). WebAudio, no sound file. It lives in vue/ because it reads the page's
// AudioContext and localStorage; the pure numbers are in `sound-params.ts`. Every call is wrapped: no audio is no error.

interface Param {
  value: number;
  setValueAtTime(v: number, t: number): unknown;
  linearRampToValueAtTime(v: number, t: number): unknown;
}
interface NodeLike {
  connect(to: unknown): unknown;
}
/** The small part of an AudioContext that the sound uses. */
export interface AudioLike {
  readonly currentTime: number;
  readonly sampleRate: number;
  readonly state?: string;
  readonly destination: unknown;
  resume?(): unknown;
  createOscillator(): NodeLike & { type: string; frequency: Param; start(t: number): void; stop(t: number): void };
  createBiquadFilter(): NodeLike & { type: string; frequency: { value: number }; Q: { value: number } };
  createGain(): NodeLike & { gain: Param };
  createBuffer(channels: number, length: number, rate: number): { getChannelData(c: number): Float32Array };
  createBufferSource(): NodeLike & { buffer: unknown; start(t: number): void; stop(t: number): void };
}

export interface PrinterSound {
  /** Gives the setting a place to be kept, and reads it from there. Until then it lasts the visit only. */
  useStorage(storage: StorageLike | undefined): void;
  /** True while the visitor has sound on. Reactive, so the plate follows it. */
  readonly enabled: Ref<boolean>;
  /** Switches the setting and keeps it. Switching on creates or resumes the AudioContext, so call it from a press. Returns the new state. */
  toggle(): boolean;
  /** One feed step: its share of black dots and its wait. Silent when off. */
  step(blackShare: number, waitMs: number): void;
  /** The cut. Silent when off. */
  cut(): void;
}

export const SOUND_KEY = "tickertape:printer-sound";

const attempt = (fn: () => void): void => {
  try {
    fn();
  } catch {
    // No audio, or an audio that throws, is not an error for the visitor.
  }
};

export function createPrinterSound(o: { storage?: StorageLike | undefined; audio?: (() => AudioLike) | undefined } = {}): PrinterSound {
  let storage = o.storage;
  const read = (): boolean => {
    try {
      return storage?.getItem(SOUND_KEY) === "on";
    } catch {
      return false;
    }
  };
  const enabled = ref(read());
  let context: AudioLike | undefined;
  let noise: unknown;

  const make =
    o.audio ??
    ((): AudioLike => {
      const g = globalThis as unknown as { AudioContext?: new () => AudioLike; webkitAudioContext?: new () => AudioLike };
      const Ctor = g.AudioContext ?? g.webkitAudioContext;
      if (Ctor === undefined) throw new Error("no audio");
      return new Ctor();
    });

  /** The context, made on first use and woken if the browser put it to sleep. Undefined when there is none. */
  function audio(): AudioLike | undefined {
    if (context === undefined) {
      try {
        context = make();
      } catch {
        return undefined;
      }
    }
    attempt(() => {
      if (context?.state === "suspended") void Promise.resolve(context.resume?.()).catch(() => {});
    });
    return context;
  }

  const noiseOf = (ctx: AudioLike): unknown => {
    if (noise === undefined) {
      const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.5), ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      noise = buffer;
    }
    return noise;
  };

  /** 0 to peak over the fade-in, hold, down to 0 over the fade-out. Times in seconds. */
  function envelope(ctx: AudioLike, peak: number, at: number, seconds: number, fadeIn: number, fadeOut: number): NodeLike {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(peak, at + fadeIn);
    gain.gain.setValueAtTime(peak, at + seconds - fadeOut);
    gain.gain.linearRampToValueAtTime(0, at + seconds);
    gain.connect(ctx.destination);
    return gain;
  }

  function hiss(ctx: AudioLike, type: string, hz: number, peak: number, at: number, seconds: number, fadeIn: number, fadeOut: number): void {
    const source = ctx.createBufferSource();
    source.buffer = noiseOf(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = hz;
    source.connect(filter);
    filter.connect(envelope(ctx, peak, at, seconds, fadeIn, fadeOut));
    source.start(at);
    source.stop(at + seconds);
  }

  return {
    enabled,
    useStorage(next): void {
      if (next === undefined || next === storage) return;
      storage = next;
      enabled.value = read();
    },
    toggle(): boolean {
      enabled.value = !enabled.value;
      attempt(() => storage?.setItem(SOUND_KEY, enabled.value ? "on" : "off"));
      if (enabled.value) attempt(() => void audio());
      return enabled.value;
    },
    step(blackShare, waitMs): void {
      if (!enabled.value) return;
      const s = stepSound(blackShare, waitMs);
      if (s === null) return;
      attempt(() => {
        const ctx = audio();
        if (ctx === undefined) return;
        const at = ctx.currentTime;
        const seconds = s.durationMs / 1000;
        const buzz = ctx.createOscillator();
        buzz.type = "sawtooth";
        buzz.frequency.value = s.freqHz;
        const band = ctx.createBiquadFilter();
        band.type = "bandpass";
        band.frequency.value = s.bandHz;
        buzz.connect(band);
        band.connect(envelope(ctx, s.gain, at, seconds, s.fadeInMs / 1000, s.fadeOutMs / 1000));
        buzz.start(at);
        buzz.stop(at + seconds);
        hiss(ctx, "highpass", s.hissHz, s.hissGain, at, seconds, s.fadeInMs / 1000, s.fadeOutMs / 1000);
      });
    },
    cut(): void {
      if (!enabled.value) return;
      attempt(() => {
        const ctx = audio();
        if (ctx === undefined) return;
        const at = ctx.currentTime;
        const { whirr, clack } = CUT_SOUND;
        const seconds = whirr.durationMs / 1000;
        const osc = ctx.createOscillator();
        osc.type = "square";
        osc.frequency.setValueAtTime(whirr.fromHz, at);
        osc.frequency.linearRampToValueAtTime(whirr.toHz, at + seconds);
        const soft = ctx.createBiquadFilter();
        soft.type = "lowpass";
        soft.frequency.value = whirr.lowPassHz;
        osc.connect(soft);
        soft.connect(envelope(ctx, whirr.gain, at, seconds, 0.004, 0.012));
        osc.start(at);
        osc.stop(at + seconds);
        hiss(ctx, "bandpass", clack.bandHz, clack.gain, at + clack.delayMs / 1000, clack.durationMs / 1000, 0.004, 0.012);
      });
    },
  };
}

let shared: PrinterSound | undefined;

/**
 * The one setting of this page. It is kept in the storage the page gives `usePrinting` (its localStorage), so the kit names
 * no storage itself and a page that keeps none (the site) keeps none.
 */
export function printerSound(): PrinterSound {
  shared ??= createPrinterSound();
  return shared;
}
