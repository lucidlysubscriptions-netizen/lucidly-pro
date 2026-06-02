import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Lucidly Pro — single-page vault dashboard.
// The original was one 340KB index.html; this build splits it into typed modules.
export default defineConfig({
  plugins: [react()],
  server: { port: 8080, host: "127.0.0.1" },
});
