/** Version identifier written into every new Receipt_Document. */
export const CURRENT_VERSION = "1";

/** Every version the Validator accepts. Add a version here when the format changes. */
export const SUPPORTED_VERSIONS: readonly [string, ...string[]] = [CURRENT_VERSION];
