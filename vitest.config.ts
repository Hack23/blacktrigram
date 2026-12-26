import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig } from "vitest/config";
import { glslPlugin } from "./vite-plugins/glsl-plugin.ts";

export default defineConfig({
  plugins: [react(), glslPlugin()],
  environments: {
    ssr: { resolve: { mainFields: ["module"] } },
    client: { resolve: { mainFields: ["module"] } },
  },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
      // Alias for Korean text components
      "@/korean-text": path.resolve(
        import.meta.dirname,
        "./src/components/ui/base/korean-text"
      ),
      // Alias for types
      "@/types": path.resolve(import.meta.dirname, "./src/types"),
      // Alias for systems
      "@/systems": path.resolve(import.meta.dirname, "./src/systems"),
      // Alias for constants
      "@/constants": path.resolve(import.meta.dirname, "./src/types/constants"),
      // Fix react-reconciler constants import for Vitest 4.0+
      "react-reconciler/constants": path.resolve(
        import.meta.dirname,
        "./node_modules/react-reconciler/constants.js"
      ),
    },
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./src/test/test-setup.ts"],
    // Suppress React DOM warnings caused by R3F intrinsic elements
    // (e.g. <meshBasicMaterial transparent>) rendering as DOM nodes under
    // mocked-Canvas tests. These are test-harness artifacts only — the
    // real R3F reconciler handles the props in production. Returning
    // false from onConsoleLog is the supported interception point (the
    // console overrides in test setup cannot intercept worker-forwarded
    // output).
    onConsoleLog: (log) => {
      if (
        log.includes("for a non-boolean attribute") ||
        log.includes("React does not recognize the `")
      ) {
        return false;
      }
    },
    css: true,
    // Korean martial arts specific test configuration
    testTimeout: 10000, // Allow longer tests for complex combat calculations
    // Load ESM entries so the renderer does not pull in Three.js via require().
    server: {
      deps: {
        inline: [/^@react-three\//, /^maath(?:\/|$)/, /^troika-/, "three-stdlib", "stats-gl"],
      },
    },

    // Test result reporters - output to build/test-results
    reporters: [
      "default", // Console output
      ["junit", { outputFile: "./build/test-results/junit.xml" }],
      ["html", { outputDir: "./build/test-results" }],
    ],

    include: [
      "src/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}",
      "src/**/__tests__/**/*.{js,mjs,cjs,ts,mts,cts,jsx,tsx}",
    ],
    exclude: [
      "node_modules",
      "dist",
      ".idea",
      ".git",
      ".cache",
      "**/*.bench.ts", // Exclude benchmark files from regular tests
      "**/*.bench.js",
    ],
    coverage: {
      provider: "v8",
      reporter: [
        ["text", { maxCols: 120 }], // Wider columns for full filenames
        ["html", { }],
        ["lcov", { file: "lcov.info" }],
        ["json", { file: "coverage.json" }],
        ["json-summary", { file: "coverage-summary.json" }],
      ],
      reportsDirectory: "./build/coverage", // Output to build directory (not committed during PR)
      exclude: [
        // top-level helpers
        "cypress.reporter.config.js",
        "**/docs/**",
        "**/dist/**",
        "**/public/**",
        // built bundles
        "*.js",
        "blacktrigram/*.js",
        "blacktrigram/docs/assets/**",
        "blacktrigram/**/*.js",
        // skip other generated files
        "**/webworkerAll-*.js",
        "*config.ts",
        ".*.cjs",
        "**/*.cy.ts",
        "cypress/**",
        "dist/assets/**",
        "scripts/**",
      ],
      // Note: 'all' option removed in Vitest 4.0
      skipFull: false, // Don't skip files with 100% coverage
      // Per Secure Development Policy (ISMS) & Issue #increase-combat-test-coverage:
      // - Long-term target: 80% line coverage, 70% branch coverage overall
      // - Minimum threshold for new/changed files: 75% coverage
      // - Specific files improved in this PR must maintain their new coverage levels
      // Note: Global thresholds commented out to avoid breaking existing code.
      // These should be enforced via CI checks for new/changed files only.
      //
      // Recommended CI approach:
      // 1. Run coverage on base branch and PR branch
      // 2. Compare coverage deltas for changed files
      // 3. Fail PR if any changed file drops below 75% coverage (minimum threshold)
      //
      // thresholds: {
      //   lines: 75,
      //   branches: 70,
      //   functions: 70,
      //   statements: 75,
      // },
    },
  },
  // Optimize deps for Korean martial arts components
  optimizeDeps: {
    include: [
      "react",
      "react-dom",
      "three",
      "@react-three/fiber",
      "@react-three/drei",
    ],
    exclude: ["vitest", "@vitest/ui"],
  },
});
