import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const rootDir = fileURLToPath(new URL("./", import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@/": rootDir,
      // "server-only" throws outside React server builds. Tests run server
      // code directly, so point it at the package's no-op build.
      "server-only": fileURLToPath(
        new URL("./node_modules/server-only/empty.js", import.meta.url),
      ),
    },
  },
  test: {
    setupFiles: ["./vitest.setup.ts"],
    restoreMocks: true,
    unstubEnvs: true,
    projects: [
      {
        extends: true,
        test: {
          name: "node",
          environment: "node",
          include: ["**/*.test.ts"],
          exclude: [
            "**/node_modules/**",
            ".next/**",
            "e2e/**",
            ".claude/**",
            ".worktrees/**",
          ],
        },
      },
      {
        extends: true,
        test: {
          name: "dom",
          environment: "jsdom",
          include: ["**/*.test.tsx"],
          exclude: [
            "**/node_modules/**",
            ".next/**",
            "e2e/**",
            ".claude/**",
            ".worktrees/**",
          ],
        },
      },
    ],
    coverage: {
      provider: "v8",
      include: ["lib/**"],
      exclude: ["lib/**/*.test.{ts,tsx}", "lib/fixtures/**"],
      reporter: ["text", "html"],
    },
  },
});
