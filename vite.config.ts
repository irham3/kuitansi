import react from "@vitejs/plugin-react";
import { defineConfig, runnerImport, type Plugin } from "vite";
import { nodePolyfills } from "vite-plugin-node-polyfills";
import vercel from "./vercel.json" with { type: "json" };

/** Puts the front page into the HTML, so it reads without JavaScript. */
const frontPage: Plugin = {
  name: "front-page",
  async transformIndexHtml(html) {
    const { module } = await runnerImport<{ frontPage: () => string }>("./src/ui/prerender.tsx");
    return html.replace("<!--page-->", module.frontPage);
  },
};

export default defineConfig({
  plugins: [frontPage, react(), nodePolyfills({ include: ["buffer", "crypto", "stream", "util", "events", "path"], globals: { Buffer: true, process: true } })],
  resolve: {
    alias: {
      "fs/promises": new URL("./src/pool/node-only.ts", import.meta.url).pathname,
      vm: new URL("./src/pool/no-vm.ts", import.meta.url).pathname,
    },
  },
  // Preview serves the same headers as the deployment, so the policy is testable.
  preview: { headers: Object.fromEntries(vercel.headers[0]!.headers.map((header) => [header.key, header.value])) },
  // The proving SDK ships as one 3.7 MB module. It is loaded only when a wallet
  // connects or a receipt is checked, so the default 500 kB warning is moot.
  build: { chunkSizeWarningLimit: 3800 },
});
