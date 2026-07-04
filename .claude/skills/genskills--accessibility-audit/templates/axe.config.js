/**
 * Shared axe-core configuration for accessibility testing.
 *
 * Maps a WCAG target level to axe ruleset tags and provides ready-to-use
 * wiring for the three most common harnesses: @axe-core/playwright,
 * jest-axe, and pa11y. Import the pieces you need.
 *
 * WCAG 2.2 mapping (axe tags):
 *   Level A   -> wcag2a, wcag21a, wcag22a, best-practice (optional)
 *   Level AA  -> the above + wcag2aa, wcag21aa, wcag22aa
 *   Level AAA -> the above + wcag2aaa  (axe AAA coverage is partial)
 */

const TAGS_BY_LEVEL = {
  A: ['wcag2a', 'wcag21a', 'wcag22a'],
  AA: ['wcag2a', 'wcag21a', 'wcag22a', 'wcag2aa', 'wcag21aa', 'wcag22aa'],
  AAA: [
    'wcag2a', 'wcag21a', 'wcag22a',
    'wcag2aa', 'wcag21aa', 'wcag22aa',
    'wcag2aaa',
  ],
};

// Set via env or edit directly. Defaults to AA.
const LEVEL = process.env.A11Y_LEVEL || 'AA';

/** Tags axe should run for the configured level (+ best practices). */
const runTags = [...TAGS_BY_LEVEL[LEVEL], 'best-practice'];

/**
 * Rule overrides. Disable a rule only with a documented justification,
 * e.g. a known false positive in a third-party widget.
 */
const rules = {
  // 'color-contrast': { enabled: false }, // e.g. handled by design tokens audit
  // 'region': { enabled: false },
};

/** Native axe run options (axe.run(context, options)). */
const axeRunOptions = {
  runOnly: { type: 'tag', values: runTags },
  rules,
  // resultTypes: ['violations'], // omit to also collect incomplete/passes
};

module.exports = { LEVEL, runTags, rules, axeRunOptions };

/* ------------------------------------------------------------------ *
 * @axe-core/playwright
 * ------------------------------------------------------------------ *
import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@playwright/test';
const { runTags } = require('./axe.config');

test('home page has no detectable a11y violations', async ({ page }) => {
  await page.goto('/');
  const results = await new AxeBuilder({ page }).withTags(runTags).analyze();
  expect(results.violations).toEqual([]);
});
*/

/* ------------------------------------------------------------------ *
 * jest-axe (jsdom / RTL)
 * ------------------------------------------------------------------ *
import { configureAxe, toHaveNoViolations } from 'jest-axe';
import { render } from '@testing-library/react';
const { runTags } = require('./axe.config');
expect.extend(toHaveNoViolations);

const axe = configureAxe({ runOnly: { type: 'tag', values: runTags } });

test('Button is accessible', async () => {
  const { container } = render(<Button>Save</Button>);
  expect(await axe(container)).toHaveNoViolations();
});
*/

/* ------------------------------------------------------------------ *
 * pa11y (.pa11yci.json) — uses axe runner under the hood
 * ------------------------------------------------------------------ *
{
  "defaults": {
    "runners": ["axe"],
    "standard": "WCAG2AA",
    "timeout": 30000,
    "ignore": []
  },
  "urls": ["http://localhost:3000/", "http://localhost:3000/login"]
}
*/
