import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Data, docs and downloads are static files in public/, written by backend/scripts/export_frontend_data.py.
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: "dist",
    sourcemap: false,
    chunkSizeWarningLimit: 450, // recharts is ~390 kB; it loads only on chart pages
    rollupOptions: {
      output: {
        manualChunks: {
          react: ["react", "react-dom", "react-router-dom"],
          charts: ["recharts"],
          markdown: ["react-markdown", "remark-gfm"],
        },
      },
    },
  },
});
