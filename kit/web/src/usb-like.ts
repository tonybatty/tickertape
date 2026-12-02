// The only parts of `navigator.usb` that kit/web uses (browser-printing, Requirement 11.1).
// The core takes a `UsbLike` as an argument and never reads `navigator`. The DOM entry passes the
// real one in. Tests pass the Fake_Usb.

export interface UsbEndpointLike {
  endpointNumber: number;
  direction: "in" | "out";
  type: "bulk" | "interrupt" | "isochronous";
  /** Present on a real device. The printer check page shows it when it is there (printer-check, Requirement 1). */
  packetSize?: number;
}

export interface UsbAlternateLike {
  interfaceClass: number;
  /** Optional. Present on a real device (printer-check, Requirement 1.2). */
  alternateSetting?: number;
  interfaceSubclass?: number;
  interfaceProtocol?: number;
  endpoints: readonly UsbEndpointLike[];
}

export interface UsbInterfaceLike {
  interfaceNumber: number;
  alternates: readonly UsbAlternateLike[];
}

export interface UsbConfigurationLike {
  configurationValue: number;
  interfaces: readonly UsbInterfaceLike[];
}

export interface UsbDeviceLike {
  readonly vendorId: number;
  readonly productId: number;
  /** Optional. Present on a real device when the printer reports them (printer-check, Requirement 1.3). */
  readonly productName?: string | undefined;
  readonly manufacturerName?: string | undefined;
  readonly configuration: UsbConfigurationLike | null;
  readonly configurations: readonly UsbConfigurationLike[];
  open(): Promise<void>;
  selectConfiguration(value: number): Promise<void>;
  claimInterface(n: number): Promise<void>;
  transferOut(endpoint: number, data: Uint8Array): Promise<{ status: "ok" | "stall" | "babble"; bytesWritten: number }>;
  close(): Promise<void>;
}

export interface UsbFilter {
  classCode?: number;
  vendorId?: number;
}

export interface UsbLike {
  getDevices(): Promise<UsbDeviceLike[]>;
  requestDevice(options: { filters: UsbFilter[] }): Promise<UsbDeviceLike>;
  addEventListener(type: "connect" | "disconnect", listener: (e: { device: UsbDeviceLike }) => void): void;
  removeEventListener(type: "connect" | "disconnect", listener: (e: { device: UsbDeviceLike }) => void): void;
}
