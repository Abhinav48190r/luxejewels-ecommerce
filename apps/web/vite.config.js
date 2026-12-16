import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

export default defineConfig({
  plugins: [react(), tailwindcss()],

  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
      "@components": path.resolve(import.meta.dirname, "./src/components"),
      "@pages": path.resolve(import.meta.dirname, "./src/pages"),
      "@services": path.resolve(import.meta.dirname, "./src/services"),
      "@context": path.resolve(import.meta.dirname, "./src/context"),
      "@hooks": path.resolve(import.meta.dirname, "./src/hooks"),
      "@utils": path.resolve(import.meta.dirname, "./src/utils"),
      "@constants": path.resolve(import.meta.dirname, "./src/constants"),
      "@layouts": path.resolve(import.meta.dirname, "./src/layouts"),
      "@shared": path.resolve(import.meta.dirname, "../../packages/shared/src"),
    },
  },

  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:5000",
        changeOrigin: true,
      },
      // the sitemap is built by the API from live products
      "/sitemap.xml": {
        target: "http://localhost:5000",
        changeOrigin: true,
        rewrite: () => "/api/seo/sitemap.xml",
      },
    },
  },

  build: {
    target: "es2020",
    minify: "esbuild",
    sourcemap: false,
    chunkSizeWarningLimit: 800,

    rollupOptions: {
      output: {
        manualChunks: {
          "react-vendor": ["react", "react-dom", "react-router-dom"],
          "ui-vendor": ["lucide-react", "react-hot-toast"],
          "form-vendor": ["react-hook-form", "@hookform/resolvers", "zod"],
          "http-vendor": ["axios"],
        },
      },
    },
  },
});
