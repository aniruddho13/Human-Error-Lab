import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { config } from "dotenv";
config({ path: ".env", quiet: true });
const host = process.env.IN_COMPOSE ? "backend" : "127.0.0.1";
const url = "http://" + host + ":" + (process.env.API_PORT || 5000);
const server = {
  host: process.env.IN_COMPOSE ? "0.0.0.0" : "127.0.0.1",
  port: Number(process.env.WEB_PORT || 5173),
  strictPort: true,
  allowedHosts: process.env.CODEX_PREVIEW_HOST
    ? [process.env.CODEX_PREVIEW_HOST]
    : [],
  proxy: {
    "/api": { target: url, changeOrigin: true },
    "/socket.io": { target: url, ws: true, changeOrigin: true },
  },
};
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server,
  preview: server,
  build: {
    rollupOptions: {
      output: {
        manualChunks: { charts: ["recharts"], motion: ["framer-motion"] },
      },
    },
  },
});
