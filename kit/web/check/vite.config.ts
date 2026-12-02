import { defineConfig } from "vite";

// A relative base, so the built page works from any folder or from file://. The dev server
// listens on 127.0.0.1 only, which the browser treats as a secure page for WebUSB.
export default defineConfig({ base: "./", server: { host: "127.0.0.1", port: 5199, strictPort: true } });
