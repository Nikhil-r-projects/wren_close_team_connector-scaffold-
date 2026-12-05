import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  build: {
    rollupOptions: {
      output: {
        // Long-lived vendor chunks: app deploys no longer invalidate the React /
        // Supabase / React Query downloads teammates already have cached.
        manualChunks(id: string) {
          if (!id.includes("node_modules")) return undefined;
          if (id.includes("@supabase")) return "vendor-supabase";
          if (id.includes("@tanstack")) return "vendor-query";
          if (id.includes("react-router")) return "vendor-router";
          if (/[\\/]react(-dom)?[\\/]|scheduler/.test(id)) return "vendor-react";
          return "vendor";
        },
      },
    },
  },
});
