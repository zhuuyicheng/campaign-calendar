import { defineConfig } from "vitest/config";

// Scripts in package.json set TZ=America/New_York; src/timezone.test.ts fails if they don't.
const timezoneGuard = "src/timezone.test.ts";

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "unit",
          environment: "node",
          include: ["src/**/*.test.ts"],
          exclude: ["src/**/*.int.test.ts"],
        },
      },
      {
        test: {
          name: "api",
          environment: "node",
          include: ["src/server/**/*.int.test.ts", timezoneGuard],
          fileParallelism: false,
          env: {
            DATABASE_URL: "postgres://campaign:campaign@localhost:5433/campaigns_test",
          },
        },
      },
    ],
  },
});
