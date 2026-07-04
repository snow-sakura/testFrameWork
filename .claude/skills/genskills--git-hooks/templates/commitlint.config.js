// commitlint.config.js — Conventional Commits validation
// Install: npm i -D @commitlint/cli @commitlint/config-conventional
// Wire up via commit-msg hook: npx --no -- commitlint --edit $1
// Docs: https://commitlint.js.org
//
// If your project is ESM ("type": "module"), keep `export default`.
// For CommonJS, rename to commitlint.config.cjs and use `module.exports = { ... }`.
export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    // Allowed commit types. Keep in sync with _config.json `commitTypes`.
    'type-enum': [
      2,
      'always',
      [
        'feat',     // a new feature
        'fix',      // a bug fix
        'docs',     // documentation only
        'style',    // formatting, no code change
        'refactor', // neither fixes a bug nor adds a feature
        'perf',     // performance improvement
        'test',     // adding or fixing tests
        'build',    // build system or dependencies
        'ci',       // CI configuration
        'chore',    // maintenance
        'revert',   // reverts a previous commit
      ],
    ],
    'subject-case': [2, 'never', ['upper-case', 'pascal-case', 'start-case']],
    'subject-empty': [2, 'never'],
    'subject-full-stop': [2, 'never', '.'],
    'header-max-length': [2, 'always', 100],
    'body-leading-blank': [1, 'always'],
    'footer-leading-blank': [1, 'always'],
  },
};
