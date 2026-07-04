// ESLint flat config (eslint.config.js) - ESLint v9+
// Starter for a TypeScript project. Order matters: later configs override earlier.
// Run: npx eslint .   |   Auto-fix: npx eslint . --fix
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import prettier from "eslint-config-prettier";

export default tseslint.config(
  // 1. Ignore generated/vendored paths (replaces .eslintignore in flat config)
  {
    ignores: ["dist/**", "build/**", "coverage/**", "node_modules/**", "**/*.min.js"],
  },

  // 2. Base JS recommended rules
  js.configs.recommended,

  // 3. TypeScript recommended rules (type-checked variant is stricter but slower)
  ...tseslint.configs.recommended,

  // 4. Project-specific overrides
  {
    files: ["**/*.{ts,tsx,js,jsx}"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      parserOptions: {
        // Enable for type-aware linting (rules like no-floating-promises):
        // projectService: true,
        // tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "no-unused-vars": "off", // disable base rule in favor of TS-aware version
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/no-explicit-any": "warn",
      "no-console": ["warn", { allow: ["warn", "error"] }],
      eqeqeq: ["error", "smart"],
    },
  },

  // 5. Test files: relax noisy rules
  {
    files: ["**/*.test.{ts,tsx,js,jsx}", "**/*.spec.{ts,tsx,js,jsx}"],
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
    },
  },

  // 6. MUST be last: turns off ESLint rules that conflict with Prettier formatting.
  //    Prevents the lint-vs-format fight described in Core Principles.
  prettier,
);
