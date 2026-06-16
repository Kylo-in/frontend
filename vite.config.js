import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    // Vendor chunks. Routes are lazy-loaded in src/App.jsx; this further
    // splits the shared vendor pile so the initial chunk stays small.
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return;

          if (id.includes("/lucide-react/"))         return "vendor-icons";
          if (id.includes("/react-phone-input-2/"))  return "vendor-phone";
          if (id.includes("/@react-oauth/"))         return "vendor-oauth";
          if (id.includes("/axios/") || id.includes("/jwt-decode/")) return "vendor-http";
          if (id.includes("/react-router")) return "vendor-router";
          if (
            id.includes("/react/") ||
            id.includes("/react-dom/") ||
            id.includes("/scheduler/")
          ) return "vendor-react";

          return "vendor";
        },
      },
    },
  },
});
