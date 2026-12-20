import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { nodePolyfills } from "vite-plugin-node-polyfills";

export default defineConfig({
  plugins: [react(), nodePolyfills({ include: ["buffer", "crypto", "stream", "util", "events", "path", "vm"], globals: { Buffer: true, process: true } })],
  resolve: { alias: { "fs/promises": new URL("./src/pool/node-only.ts", import.meta.url).pathname } },
  // The proving SDK ships as one 3.7 MB module. It is loaded only when a wallet
  // connects or a receipt is checked, so the default 500 kB warning is moot.
  build: { chunkSizeWarningLimit: 3800 },
});
