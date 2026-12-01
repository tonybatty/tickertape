// A test-only reader for ESC/POS output, written from the byte table in design.md and not from
// the encoder. Tests count commands with it, so raster data that happens to look like a command
// (for example the bytes 1B 70) is never counted as one.

export type Command =
  | { type: "init"; offset: number }
  | { type: "drawer"; offset: number; bytes: number[] }
  | { type: "band"; offset: number; m: number; x: number; y: number; dataLength: number; data: Uint8Array }
  | { type: "cut"; offset: number; mode: number }
  | { type: "feed"; offset: number; n: number };

export function parseEscpos(bytes: Uint8Array, drawerOff: readonly number[] = []): Command[] {
  const commands: Command[] = [];
  let at = 0;
  let sawInit = false;
  while (at < bytes.length) {
    const b0 = bytes[at]!;
    const b1 = bytes[at + 1];
    const b2 = bytes[at + 2];
    if (b0 === 0x1b && b1 === 0x40) {
      commands.push({ type: "init", offset: at });
      at += 2;
      if (!sawInit && drawerOff.length > 0 && drawerOff.every((byte, i) => bytes[at + i] === byte)) {
        commands.push({ type: "drawer", offset: at, bytes: [...drawerOff] });
        at += drawerOff.length;
      }
      sawInit = true;
    } else if (b0 === 0x1d && b1 === 0x76 && b2 === 0x30) {
      const m = bytes[at + 3]!;
      const x = bytes[at + 4]! + 256 * bytes[at + 5]!;
      const y = bytes[at + 6]! + 256 * bytes[at + 7]!;
      const dataLength = x * y;
      const start = at + 8;
      if (start + dataLength > bytes.length) throw new Error(`Band at ${at} is cut short.`);
      commands.push({ type: "band", offset: at, m, x, y, dataLength, data: bytes.slice(start, start + dataLength) });
      at = start + dataLength;
    } else if (b0 === 0x1d && b1 === 0x56) {
      commands.push({ type: "cut", offset: at, mode: b2! });
      // GS V 66 n, the Mid_Cut of stub-additions, is four bytes. Every other mode is three, as before.
      at += b2 === 0x42 ? 4 : 3;
    } else if (b0 === 0x1b && b1 === 0x4a) {
      commands.push({ type: "feed", offset: at, n: b2! });
      at += 3;
    } else {
      throw new Error(`Unknown byte ${b0.toString(16)} at offset ${at}.`);
    }
  }
  return commands;
}
