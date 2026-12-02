import { defineConfig } from "vite";
import { storiesConfig } from "./vite/plugin.js";

export default defineConfig(() => storiesConfig({ env: process.env as Record<string, string | undefined> }));
