/** A map of file path to its text. */
export type TextFiles = Record<string, string>;

export interface ScanHit {
  file: string;
  line: number;
  match: string;
}

function scanLines(files: TextFiles, test: (line: string, lines: string[], index: number) => string | null): ScanHit[] {
  const hits: ScanHit[] = [];
  for (const [file, text] of Object.entries(files)) {
    const lines = text.split("\n");
    lines.forEach((raw, index) => {
      const match = test(raw, lines, index);
      if (match !== null) hits.push({ file, line: index + 1, match });
    });
  }
  return hits;
}

/** Drop quotes and squeeze spaces, so that a command spelled with odd spacing or quoting is still found. */
function plain(line: string): string {
  return line.replace(/["'`]/g, "").replace(/\s+/g, " ");
}

// The patterns are built from pieces, so that this file does not match its own scan.
const GH_WORKFLOW = ["gh", "workflow", ""].join(" ");
const GH_API = ["gh", "api"].join(" ");
const CURL = ["cu", "rl"].join("");

const PUBLISH_START_PATTERNS: RegExp[] = [
  new RegExp(`\\b${GH_WORKFLOW}(run|dispatch)\\b`),
  new RegExp(`\\b${GH_API}\\b.*(dispatches|workflows)`),
  /actions\/workflows\/.*dispatches/,
  new RegExp(`\\b${CURL}\\b.*dispatches`),
];

/** Find any command that would start a workflow from outside GitHub's own button. */
export function scanForPublishStarts(files: TextFiles): ScanHit[] {
  return scanLines(files, (line) => {
    const text = plain(line);
    for (const pattern of PUBLISH_START_PATTERNS) {
      const m = pattern.exec(text);
      if (m) return m[0];
    }
    return null;
  });
}

/** Find any step that would turn GitHub Pages on, which only Tony does, in the repository settings. */
export function scanForPagesEnable(files: TextFiles): ScanHit[] {
  return scanLines(files, (line) => {
    const m = /actions\/configure-pages|\benablement\b/.exec(line);
    return m ? m[0] : null;
  });
}

const BANNED_STORAGE: RegExp[] = [
  /\b(localStorage|sessionStorage|storage)\.clear\s*\(/,
  /\bindexedDB\.deleteDatabase\s*\(/,
];

/**
 * Find calls that would wipe data the other app owns. A cache delete is allowed only
 * when the same line, or one of the two before it, checks ownsCache first.
 */
export function scanForBannedStorageCalls(files: TextFiles): ScanHit[] {
  return scanLines(files, (line, lines, index) => {
    for (const pattern of BANNED_STORAGE) {
      const m = pattern.exec(line);
      if (m) return m[0];
    }
    const del = /\bcaches\.delete\s*\(/.exec(line);
    if (del) {
      const nearby = lines.slice(Math.max(0, index - 2), index + 1).join("\n");
      if (!nearby.includes("ownsCache(")) return del[0];
    }
    return null;
  });
}

/** Find a use of the network: a network module, or the global fetch outside the worker file. */
export function scanForNetworkUse(files: TextFiles): ScanHit[] {
  return scanLines(files, (line, _lines, _index) => {
    const mod = /(?:from|require\(|import\()\s*["'](?:node:)?(?:http|https|http2|net|tls|dgram)["']/.exec(line);
    if (mod) return mod[0];
    return null;
  }).concat(
    scanLines(
      Object.fromEntries(Object.entries(files).filter(([file]) => !file.endsWith("worker-core.js"))),
      (line) => {
        const m = /(?<![.\w])fetch\s*\(/.exec(line);
        return m ? m[0] : null;
      },
    ),
  );
}
