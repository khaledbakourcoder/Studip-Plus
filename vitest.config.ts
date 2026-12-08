import { defineConfig } from "vitest/config";
import path from "node:path";

// Feste Zeitzone, damit Kalendertage und Ortszeit in allen Tests gleich gerechnet werden
process.env.TZ = "Europe/Berlin";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
    env: { TZ: "Europe/Berlin" },
    testTimeout: 30000,
    coverage: {
      provider: "v8",
      include: ["src/lib/**/*.ts"],
      reporter: ["text-summary", "text"],
      // Ausgangskriterium aus docs/testing/01-testkonzept.md, Abschnitt 5: C0 ≥ 85 %, C1 ≥ 80 %
      thresholds: { statements: 85, lines: 85, branches: 80 },
    },
  },
});
