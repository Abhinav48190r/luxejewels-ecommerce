// One lint config for the whole monorepo.
import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import unusedImports from "eslint-plugin-unused-imports";
import { defineConfig, globalIgnores } from "eslint/config";

const PRISMA_RULE = {
  paths: [{ name: "@prisma/client", message: "Use a repository in src/repositories instead of Prisma directly." }],
  patterns: [{ group: ["**/config/database*", "**/config/prisma*"], message: "Use a repository in src/repositories instead of Prisma directly." }],
};
// Files that still import Prisma directly (shrinks as M1 moves queries into repositories).
const LEGACY_PRISMA = [
  "apps/api/src/controllers/masterController.js",
  "apps/api/src/controllers/paymentController.js",
  "apps/api/src/controllers/pricingEngineController.js",
  "apps/api/src/controllers/productController.js",
  "apps/api/src/controllers/tawkWebhookController.js",
  "apps/api/src/middleware/authMiddleware.js",
  "apps/api/src/pricing/masterStore.js",
  "apps/api/src/pricing/productSpecService.js",
  "apps/api/src/pricing/reprice.js",
  "apps/api/src/pricing/setSpecService.js",
  "apps/api/src/routes/adminChatRoutes.js",
  "apps/api/src/routes/masterRoutes.js",
  "apps/api/src/server.js",
  "apps/api/src/services/activityService.js",
  "apps/api/src/services/aiToolService.js",
  "apps/api/src/services/authService.js",
  "apps/api/src/services/bagReminderService.js",
  "apps/api/src/services/cartService.js",
  "apps/api/src/services/couponService.js",
  "apps/api/src/services/kitService.js",
  "apps/api/src/services/orderService.js",
  "apps/api/src/services/paymentService.js",
  "apps/api/src/services/priceAlertService.js",
  "apps/api/src/services/productService.js",
  "apps/api/src/services/reviewService.js",
  "apps/api/src/services/settingsService.js",
  "apps/api/src/services/stockService.js",
  "apps/api/src/services/wishlistService.js",
  "apps/api/src/utils/mailer.js",
  "apps/api/src/utils/session.js",
];

export default defineConfig([
  globalIgnores(["**/dist/**", "**/node_modules/**", "**/coverage/**", "apps/web/public/sw.js"]),

  // Shared base for every JS/TS file
  {
    files: ["**/*.{js,mjs,jsx,ts,tsx}"],
    extends: [js.configs.recommended, tseslint.configs.recommended],
    plugins: { "unused-imports": unusedImports },
    rules: {
      "no-unused-vars": "off",
      "@typescript-eslint/no-unused-vars": "off",
      "unused-imports/no-unused-imports": "error",
      "unused-imports/no-unused-vars": ["error", { args: "after-used", argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrors: "none", ignoreRestSiblings: true }],
      "@typescript-eslint/no-explicit-any": "warn",
      "no-empty": ["error", { allowEmptyCatch: true }],
      eqeqeq: ["error", "smart"],
      "@typescript-eslint/no-unused-expressions": ["error", { allowTernary: true, allowShortCircuit: true }],
      "no-useless-assignment": "warn",
    },
  },

  // Storefront + admin (browser)
  {
    files: ["apps/web/src/**/*.{js,jsx,ts,tsx}"],
    extends: [reactHooks.configs.flat.recommended, reactRefresh.configs.vite],
    // React Compiler rules flag older patterns across working screens. Warnings for now;
    // each screen is cleaned up when it moves to TypeScript (M2), then these become errors.
    rules: {
      "react-hooks/immutability": "warn",
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/purity": "warn",
      "react-hooks/refs": "warn",
      "react-hooks/preserve-manual-memoization": "warn",
      "react-refresh/only-export-components": "warn",
    },
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
  },

  // API, scripts, tests (Node)
  {
    files: ["apps/api/**/*.{js,ts}", "tests/**/*.{js,mjs}", "packages/**/*.ts", "*.js"],
    languageOptions: { globals: globals.node },
  },

  // Layering rule (FR-P03): only repositories talk to Prisma. An error for new code.
  // LEGACY_PRISMA lists files written before the split; remove a file from it when its
  // queries move to src/repositories. The list must only shrink.
  {
    files: ["apps/api/src/**/*.{js,ts}"],
    ignores: ["apps/api/src/repositories/**", "apps/api/src/config/**", ...LEGACY_PRISMA],
    rules: {
      "no-restricted-imports": ["error", PRISMA_RULE],
    },
  },
  {
    files: LEGACY_PRISMA,
    rules: {
      "no-restricted-imports": ["warn", PRISMA_RULE],
    },
  },
]);
