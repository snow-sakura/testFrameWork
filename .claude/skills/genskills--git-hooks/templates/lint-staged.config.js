// lint-staged.config.js — run linters/formatters against staged files only
// Install: npm i -D lint-staged
// Invoke from pre-commit hook: npx lint-staged
// Docs: https://github.com/lint-staged/lint-staged
//
// Each key is a glob; each value is a command (or array of commands) that
// receives the list of matching STAGED file paths as arguments. lint-staged
// auto-stages files modified by these commands. Keep commands fast.
//
// Function form lets you control how filenames are passed and cap batch size.
export default {
  // JS/TS: lint then format. --max-warnings=0 fails on any warning.
  '*.{js,jsx,ts,tsx}': [
    'eslint --fix --max-warnings=0',
    'prettier --write',
  ],

  // Data/markup/docs: format only.
  '*.{json,md,mdx,yml,yaml}': ['prettier --write'],

  // Styles: format only.
  '*.{css,scss,less}': ['prettier --write'],

  // Python: Ruff lint + format.
  '*.py': ['ruff check --fix', 'ruff format'],

  // Type-check on the WHOLE project, not per-file (tsc has no per-file mode
  // that respects project references). Ignore the staged-file args.
  '*.{ts,tsx}': () => 'tsc --noEmit',
};
