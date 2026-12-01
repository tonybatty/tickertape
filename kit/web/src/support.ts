// The browser check (browser-printing, Requirement 14). Printing over USB needs WebUSB and a secure page.

export function detectSupport(env: { usb?: unknown; isSecureContext?: boolean }): { canPrint: boolean } {
  try {
    return { canPrint: env.usb !== undefined && env.usb !== null && env.isSecureContext === true };
  } catch {
    return { canPrint: false };
  }
}
