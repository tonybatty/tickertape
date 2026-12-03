import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, sep } from "node:path";

// A static server that answers the way GitHub Pages does under a project base: a folder address gives its
// index.html, a folder address with no slash is sent to the one with a slash, and anything else gives 404.html with
// status 404. It binds 127.0.0.1 only.

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ttf": "font/ttf",
  ".woff2": "font/woff2",
};

export async function servePages(root: string, base: string): Promise<{ origin: string; close(): Promise<void> }> {
  const notFound = (): string => (existsSync(join(root, "404.html")) ? readFileSync(join(root, "404.html"), "utf8") : "Not found");
  const server = createServer((req, res) => {
    const send = (status: number, type: string, body: string | Buffer, extra: Record<string, string> = {}): void => {
      res.writeHead(status, { "content-type": type, ...extra });
      res.end(body);
    };
    const missing = (): void => send(404, TYPES[".html"]!, notFound());

    let path: string;
    try {
      path = decodeURIComponent(new URL(req.url ?? "/", "http://127.0.0.1").pathname);
    } catch {
      return missing();
    }
    // GitHub Pages sends the base without its closing slash to the base.
    if (`${path}/` === base) return send(301, TYPES[".html"]!, "", { location: base });
    if (!path.startsWith(base) || path.split("/").includes("..")) return missing();
    const relative = normalize(path.slice(base.length));
    const full = join(root, relative);
    if (full !== root && !full.startsWith(root + sep)) return missing();
    if (!existsSync(full)) return missing();
    if (statSync(full).isDirectory()) {
      if (!path.endsWith("/")) return send(301, TYPES[".html"]!, "", { location: `${path}/` });
      const index = join(full, "index.html");
      return existsSync(index) ? send(200, TYPES[".html"]!, readFileSync(index)) : missing();
    }
    send(200, TYPES[extname(full)] ?? "application/octet-stream", readFileSync(full));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (address === null || typeof address === "string") throw new Error("The server gave no address.");
  return {
    origin: `http://127.0.0.1:${address.port}`,
    close: () =>
      new Promise<void>((resolve) => {
        server.closeAllConnections();
        server.close(() => resolve());
      }),
  };
}
