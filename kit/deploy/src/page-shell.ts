import { formatVersion, type BuildVersion } from "./version.js";

const STYLE = `body{margin:0;padding:2rem 1.25rem;font:1.125rem/1.5 system-ui,sans-serif;background:#fffdf8;color:#1a1a1a}
main{max-width:34rem;margin:0 auto}
h1{font-size:1.75rem;margin:0 0 1rem}
a{color:#0b4f8a}
.build-version{margin-top:2rem;font-size:.875rem;color:#555}
.build-version:empty{display:none}`;

/**
 * One self-contained page: its style is inline, it loads no script, font or file, and it holds the
 * build version element. The 404 page and the placeholder pages share it.
 */
export function pageShell(options: { title: string; body: string; version: BuildVersion; rootAttributes?: string }): string {
  const attrs = options.rootAttributes ? ` ${options.rootAttributes}` : "";
  return `<!doctype html>
<html lang="en-GB"${attrs}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${options.title}</title>
<style>${STYLE}</style>
</head>
<body>
<main>
${options.body}
<p class="build-version" data-build-version>${formatVersion(options.version)}</p>
</main>
</body>
</html>
`;
}
