import type { Clock, UsbConfigurationLike, UsbDeviceLike, UsbFilter, UsbLike } from "../src/index.js";

// A pretend `navigator.usb` (browser-printing, Requirement 11). It records every call and every
// byte, and it can fail the way a real device does. It proves nothing about a real printer.

export interface FakeDeviceSpec {
  vendorId: number;
  productId: number;
  /** The class of the one interface. 7 is a printer. */
  interfaceClass: number;
  /** True when the browser already allows this device, so `getDevices()` lists it. */
  known: boolean;
  /** False makes a device whose only endpoint is IN. Default true. */
  outEndpoint?: boolean;
  /** True makes a device with a configuration already selected. Default false. */
  configured?: boolean;
  /** What a real device may report and the page may show (printer-check). Left out when not set. */
  subclass?: number;
  protocol?: number;
  productName?: string;
  manufacturerName?: string;
}

export interface FakeUsbOptions {
  devices: FakeDeviceSpec[];
  chooser: "pick-first" | "cancel";
  claim: "ok" | "refuse";
  /** `refuse` makes `device.open()` reject. Default `ok`. */
  open?: "ok" | "refuse";
  dropAfterBytes?: number;
  slowMs?: number;
  clock: Clock;
}

export interface FakeUsb {
  usb: UsbLike;
  /** Every call, in order, as a short line. */
  log: string[];
  /** Every byte a device accepted, in order. */
  received(): Uint8Array;
  /** Fires the event for the device used last, or the first device when none was used. */
  fire(type: "connect" | "disconnect"): void;
  /** The most `transferOut` calls that were waiting at one time. */
  maxConcurrent(): number;
  /** The device objects, in the order of `devices`. */
  readonly devices: readonly UsbDeviceLike[];
}

type Listener = (e: { device: UsbDeviceLike }) => void;

function namedError(name: string, message: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

export function createFakeUsb(o: FakeUsbOptions): FakeUsb {
  const log: string[] = [];
  const chunks: Uint8Array[] = [];
  const listeners: Record<"connect" | "disconnect", Listener[]> = { connect: [], disconnect: [] };
  let written = 0;
  let dropped = false;
  let dropSpent = false;
  let inFlight = 0;
  let mostInFlight = 0;
  let lastUsed = 0;

  const connected = o.devices.map(() => true);
  const permitted = o.devices.map((d) => d.known);

  const makeConfig = (spec: FakeDeviceSpec): UsbConfigurationLike => ({
    configurationValue: 1,
    interfaces: [
      {
        interfaceNumber: 0,
        alternates: [
          {
            interfaceClass: spec.interfaceClass,
            alternateSetting: 0,
            ...(spec.subclass !== undefined ? { interfaceSubclass: spec.subclass } : {}),
            ...(spec.protocol !== undefined ? { interfaceProtocol: spec.protocol } : {}),
            endpoints:
              spec.outEndpoint === false
                ? [{ endpointNumber: 2, direction: "in", type: "bulk" }]
                : [
                    { endpointNumber: 2, direction: "in", type: "bulk" },
                    { endpointNumber: 1, direction: "out", type: "bulk" },
                  ],
          },
        ],
      },
    ],
  });

  const emit = (type: "connect" | "disconnect", device: UsbDeviceLike): void => {
    for (const listener of [...listeners[type]]) listener({ device });
  };

  const devices: UsbDeviceLike[] = o.devices.map((spec, index) => {
    const config = makeConfig(spec);
    let selected: UsbConfigurationLike | null = spec.configured === true ? config : null;
    const device: UsbDeviceLike = {
      vendorId: spec.vendorId,
      productId: spec.productId,
      ...(spec.productName !== undefined ? { productName: spec.productName } : {}),
      ...(spec.manufacturerName !== undefined ? { manufacturerName: spec.manufacturerName } : {}),
      get configuration() {
        return selected;
      },
      configurations: [config],
      async open() {
        log.push("open");
        lastUsed = index;
        if (o.open === "refuse") throw namedError("SecurityError", "open refused");
      },
      async selectConfiguration(value: number) {
        log.push(`selectConfiguration:${value}`);
        selected = config;
      },
      async claimInterface(n: number) {
        log.push(`claimInterface:${n}`);
        if (o.claim === "refuse") throw namedError("NetworkError", "claim refused");
      },
      async transferOut(endpoint: number, data: Uint8Array) {
        log.push(`transferOut:${endpoint}:${data.length}`);
        inFlight += 1;
        mostInFlight = Math.max(mostInFlight, inFlight);
        try {
          if (o.slowMs !== undefined && o.slowMs > 0) await o.clock.sleep(o.slowMs);
          if (dropped || !connected[index]) throw namedError("NetworkError", "device lost");
          let accepted = data.length;
          if (!dropSpent && o.dropAfterBytes !== undefined && written + data.length > o.dropAfterBytes) {
            accepted = Math.max(0, o.dropAfterBytes - written);
            dropSpent = true;
            dropped = true;
          }
          if (accepted > 0) {
            chunks.push(data.slice(0, accepted));
            written += accepted;
          }
          if (dropped) {
            connected[index] = false;
            emit("disconnect", device);
          }
          return { status: "ok" as const, bytesWritten: accepted };
        } finally {
          inFlight -= 1;
        }
      },
      async close() {
        log.push("close");
      },
    };
    return device;
  });

  const matches = (spec: FakeDeviceSpec, filters: UsbFilter[]): boolean =>
    filters.length === 0 ||
    filters.some(
      (f) =>
        (f.classCode === undefined || f.classCode === spec.interfaceClass) &&
        (f.vendorId === undefined || f.vendorId === spec.vendorId) &&
        (f.classCode !== undefined || f.vendorId !== undefined),
    );

  const usb: UsbLike = {
    async getDevices() {
      log.push("getDevices");
      return devices.filter((_d, i) => permitted[i] === true && connected[i] === true);
    },
    async requestDevice(options) {
      log.push(`requestDevice:${JSON.stringify(options.filters)}`);
      if (o.chooser === "cancel") throw namedError("NotFoundError", "No device selected.");
      const index = o.devices.findIndex((spec, i) => connected[i] === true && matches(spec, options.filters));
      if (index < 0) throw namedError("NotFoundError", "No device selected.");
      permitted[index] = true;
      lastUsed = index;
      return devices[index]!;
    },
    addEventListener(type, listener) {
      log.push(`addEventListener:${type}`);
      listeners[type].push(listener);
    },
    removeEventListener(type, listener) {
      log.push(`removeEventListener:${type}`);
      listeners[type] = listeners[type].filter((l) => l !== listener);
    },
  };

  return {
    usb,
    log,
    devices,
    received() {
      const out = new Uint8Array(written);
      let at = 0;
      for (const chunk of chunks) {
        out.set(chunk, at);
        at += chunk.length;
      }
      return out;
    },
    fire(type) {
      const device = devices[lastUsed];
      if (device === undefined) return;
      if (type === "disconnect") connected[lastUsed] = false;
      else {
        connected[lastUsed] = true;
        dropped = false;
      }
      emit(type, device);
    },
    maxConcurrent: () => mostInFlight,
  };
}
