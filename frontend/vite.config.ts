import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: process.env.API_TARGET || "http://localhost:5000",
        changeOrigin: true,
      },
    },
  },
  build: {
    // Target browser modern yang support PWA
    target: ["es2020", "chrome80", "safari14", "firefox78"],
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules")) {
            if (id.includes("lucide-react")) return "vendor-icons";
            if (id.includes("recharts")) return "vendor-charts";
            if (id.includes("sonner") || id.includes("@radix-ui")) return "vendor-ui";
            return "vendor";
          }
        },
      },
    },
  },
});
