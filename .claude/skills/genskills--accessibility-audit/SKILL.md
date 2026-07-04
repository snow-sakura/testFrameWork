---
name: genskills:accessibility-audit
description: >
  Audit components for accessibility issues - missing alt text, ARIA roles,
  keyboard navigation, color contrast, semantic HTML. Triggers on: "accessibility check",
  "a11y audit", "accessibility", "wcag", "screen reader".
user-invocable: true
argument-hint: "[file or directory] [--level A|AA|AAA] [--fix] [--framework react|vue|svelte|angular]"
allowed-tools: "Read, Edit, Grep, Glob, Bash(npx *), Bash(npm run*), Bash(npm test*), Bash(npx playwright*), Bash(git diff*), Bash(git log*)"
genskills-version: "1.5.0"
genskills-category: "code-quality"
genskills-depends: []
---

# Accessibility Audit

A senior accessibility engineer's playbook for finding and fixing WCAG 2.2 violations - from missing alt text to broken focus management - across React, Vue, Svelte, Angular, Astro, and plain HTML.

## Core Principles

Before auditing anything, internalize these:

1. **Semantic HTML first.** A native `<button>`, `<a>`, `<input>`, or `<nav>` ships with keyboard handling, focus, roles, and states for free. Reach for ARIA only when no native element fits. The first rule of ARIA is: don't use ARIA.
2. **Keyboard and screen-reader parity.** Anything achievable with a mouse must be achievable with a keyboard alone, and must be announced correctly to assistive technology. If you cannot Tab to it and operate it with Enter/Space/arrows, it is broken.
3. **Never rely on color alone.** Color is one channel of information, not the only one. Pair every color cue with text, an icon, an underline, or a pattern so colorblind and low-vision users are not excluded (WCAG 1.4.1).
4. **Automated tools catch ~30-40%; the rest is manual.** axe, pa11y, and Lighthouse find missing attributes and contrast failures, but cannot judge whether alt text is meaningful, focus order is logical, or an interaction makes sense. Always pair tooling with manual keyboard and AT testing.
5. **Test with real assistive technology.** Code review approximates; only NVDA, JAWS, VoiceOver, and TalkBack reveal how content is actually announced. Verify critical flows in at least one real screen reader.
6. **Accessibility is a spectrum, not a checkbox.** Target WCAG conformance as a floor, not a ceiling. The goal is a usable experience for people with motor, visual, auditory, and cognitive disabilities - conformance is the measurable proxy.

---

## Process

### Step 0: Load Project Context
- Check for `CLAUDE.md` at the project root - follow any a11y standards documented there
- Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (see Configuration below)
- Identify the UI framework (React, Next.js, Vue, Nuxt, Svelte, SvelteKit, Angular, Astro, plain HTML)
- Note the design system / component library in use (MUI, Chakra, Radix, Headless UI, shadcn/ui, Ant) - these have known a11y characteristics worth accounting for

### Step 1: Parse Arguments
Parse `$ARGUMENTS`:
- First positional: file or directory to audit
- `--level`: WCAG target level - "A" | "AA" | "AAA" (default: "AA")
- `--fix`: automatically apply simple fixes (add alt, labels, ARIA attributes)
- `--framework`: override auto-detected UI framework
- `--changed`: only audit files changed since last commit (`git diff --name-only HEAD~1`)

If no arguments, scan all component/page files (`**/*.tsx`, `**/*.jsx`, `**/*.vue`, `**/*.svelte`, `**/*.astro`).

### Step 2: Check for Existing a11y Tooling
Before manual analysis, check what's already configured and run what's available:
- `eslint-plugin-jsx-a11y` → run `npx eslint --plugin jsx-a11y <path>` if available
- `@axe-core/react`, `@axe-core/playwright`, or `jest-axe` → note runtime/test checks exist
- `pa11y` / `pa11y-ci` → run `npx pa11y <url>` against a running dev server
- `lighthouse` / `@lhci/cli` in CI/CD → note automated checks
- `biome` a11y rules → check `biome.json` for lint/a11y config
- Note which issues are already covered by tooling (skip those in manual analysis)

**Template:** `templates/axe.config.js`
Drop-in axe-core configuration covering ruleset tags, WCAG level mapping, and CI reporter wiring for Playwright/jest-axe/pa11y.

### Step 3: Static Analysis
Check for common a11y issues across categories. Each bullet notes the governing WCAG 2.2 success criterion.

**Images & Media**:
- `<img>` without `alt` attribute (1.1.1)
- Decorative images without `alt=""` (and `role="presentation"` where needed) (1.1.1)
- `<video>` / `<audio>` without captions/transcripts (1.2.2, 1.2.3)
- Icon-only buttons without accessible labels (`aria-label` or visually hidden text) (4.1.2)
- SVG icons without `aria-hidden="true"`, or informative SVGs without `role="img"` + `<title>` (1.1.1)
- `next/image` or framework image components without alt (1.1.1)
- Background images conveying information without text alternative (1.1.1)

**Semantic HTML**:
- `<div>` or `<span>` used as buttons/links (should be `<button>` / `<a>`) (4.1.2)
- Missing heading hierarchy (h1 → h3 without h2) (1.3.1, 2.4.6)
- Multiple `<h1>` elements on a single page/route (1.3.1)
- Missing `<main>`, `<nav>`, `<header>`, `<footer>` landmarks (1.3.1, 2.4.1)
- Tables without `<th>`, `scope`, or `<caption>` (1.3.1)
- Lists not using `<ul>` / `<ol>` / `<li>` (1.3.1)
- Missing `lang` attribute on `<html>` (3.1.1)
- Missing `<title>` in `<head>` or dynamic page titles (2.4.2)
- Using `<br>` for spacing instead of CSS (1.3.1)

**Forms & Labels**:
- `<input>` without associated `<label>` or `aria-label`/`aria-labelledby` (1.3.1, 4.1.2)
- `<label>` not associated via `htmlFor`/`for` matching the input `id` (1.3.1)
- Placeholder used as the only label (placeholder is not a label) (3.3.2)
- Missing form validation error announcements (`aria-describedby` → error, `aria-invalid="true"`) (3.3.1)
- Missing `required` attribute or `aria-required` (3.3.2)
- Missing `autocomplete` attribute on common fields - name, email, address, phone (1.3.5)
- Form errors not programmatically associated with inputs (3.3.1)
- Missing `<fieldset>`/`<legend>` for radio/checkbox groups (1.3.1)
- Submit buttons with no discernible text (2.4.6, 4.1.2)
- Search inputs without `role="search"` on the containing form/landmark (1.3.1)
- Redundant entry: re-asking for info already provided in the same process (3.3.7, WCAG 2.2)

**Keyboard Navigation**:
- Click handlers on non-interactive elements without `tabIndex`, `role`, and `onKeyDown` (2.1.1)
- Missing focus styles (`:focus-visible` or equivalent) (2.4.7)
- Focus traps in modals/dialogs - focus must be trapped inside and restored to the trigger on close (2.1.2, 2.4.3)
- Skip-to-content link presence (2.4.1)
- Custom widgets (dropdowns, tabs, carousels, comboboxes, date pickers) missing keyboard support (2.1.1)
- Positive `tabIndex` values (should be 0 or -1 only) (2.4.3)
- `<dialog>` elements without proper focus management (2.4.3)
- Keyboard traps - focus enters a component and cannot leave via keyboard (2.1.2)
- Single-character key shortcuts without a way to disable/remap them (2.1.4)
- Functionality requiring a specific path/timing (drag-only) without a single-pointer alternative (2.5.7 Dragging Movements, WCAG 2.2)

**ARIA (correct usage and anti-patterns)**:

Correct usage:
- Use `aria-expanded` on toggles/accordions/disclosure buttons; flip it on state change
- Use `aria-controls` to point a trigger at the element it controls
- Use `aria-current="page"` on the active navigation link (2.4.4)
- Use `aria-live="polite"` for non-urgent updates, `aria-live="assertive"` (or `role="alert"`) for errors (4.1.3)
- Use `aria-describedby` to attach hints/errors to a field
- Use `aria-label`/`aria-labelledby` only when a visible `<label>` or text content is not feasible
- Match composite-widget roles to the WAI-ARIA Authoring Practices (e.g. `role="tablist"`/`tab`/`tabpanel`, `role="combobox"`)

Anti-patterns to flag:
- Redundant ARIA: `role="button"` on `<button>`, `role="link"` on `<a>`, `role="list"` on `<ul>`
- `aria-hidden="true"` on a focusable element (creates a "ghost" focus stop - a real accessibility trap)
- ARIA role with missing required states/properties (e.g. `role="checkbox"` without `aria-checked`)
- `aria-label` on a non-interactive, non-landmark element (often ignored by AT)
- Overriding native semantics with a conflicting role (e.g. `role="presentation"` on a focusable control)
- `aria-live` regions added after content already changed (region must exist in the DOM beforehand)
- Using `title` attribute as the accessible name (inconsistent AT/touch support)

**Color & Contrast**:
- Normal text contrast < 4.5:1 (1.4.3); large text (>=18.66px bold or >=24px) < 3:1
- UI components and graphical objects < 3:1 against adjacent colors (1.4.11)
- Information conveyed by color alone without alternative indicator (1.4.1)
- Disabled states too low contrast to read (note: disabled controls are exempt, but ensure intent is clear)
- Focus indicators with insufficient contrast or area (2.4.7, 2.4.11 Focus Appearance, WCAG 2.2)
- CSS-in-JS / Tailwind classes with likely contrast issues (e.g. `text-gray-400` on white)
- Text over images/gradients without a scrim or guaranteed contrast

**Motion, Animation & Timing**:
- Missing `prefers-reduced-motion` media query for animations/transitions (2.3.3)
- Auto-playing content > 5s without pause/stop/hide controls (2.2.2)
- Content that flashes more than 3 times per second (2.3.1 - seizure risk)
- Parallax effects without reduced-motion alternative (2.3.3)
- Time limits without a way to extend/disable them (2.2.1)

**Touch, Pointer & Mobile**:
- Touch/click targets smaller than 24x24px CSS (2.5.8 Target Size (Minimum), WCAG 2.2; prefer 44x44px)
- Hover-only interactions without focus/touch alternative; hover content that can't be dismissed or hovered (1.4.13)
- Swipe/drag-only actions without a button alternative (2.5.7, WCAG 2.2)
- Functions triggered on `down`-event with no abort/undo (2.5.2 Pointer Cancellation)

**Page & Navigation**:
- Inconsistent navigation/component identification across pages (3.2.3, 3.2.4)
- Focus that obscures the focused element behind sticky headers/footers (2.4.11 Focus Not Obscured, WCAG 2.2)
- Authentication requiring a cognitive test (puzzle/memorization) with no accessible alternative (3.3.8 Accessible Authentication, WCAG 2.2)

### Step 4: Classify Findings

| Severity | WCAG Level | Meaning | Example |
|---|---|---|---|
| **Critical** | A violation | Blocks users from accessing content | Missing alt text, no keyboard access, keyboard trap |
| **Serious** | AA violation | Significant barrier to usability | Missing labels, contrast < 4.5:1, no focus indicator |
| **Moderate** | AA best practice | Degraded experience | Heading hierarchy skip, missing landmarks |
| **Minor** | AAA / enhancement | Improvement opportunity | Missing aria-current, target size 24-44px |

Map each finding to its WCAG 2.2 success criterion (use the inline references in Step 3 and the checklist template). This makes the report auditable and lets teams track conformance per criterion.

**Template:** `templates/wcag-checklist.md`
Per-criterion WCAG 2.2 Level A/AA checklist (with key AAA items) for tracking pass/fail/N-A across an audit.

### Step 5: Generate Report

**Template:** `templates/a11y-audit-report.md`
Structured accessibility audit report: scope, findings by severity with WCAG criteria, automated tooling status, manual/screen-reader test results, and remediation plan.

```
## Accessibility Audit Report (WCAG 2.2 Level <target>)

### Critical (Level A violations) - must fix
- [file:line] (1.1.1) <img> missing alt attribute → add descriptive alt text
- [file:line] (4.1.2 / 2.1.1) <div onClick> should be <button> with keyboard handler

### Serious (Level AA violations) - should fix
- [file:line] (1.3.1) Input without associated label → add <label htmlFor>
- [file:line] (2.4.1) Missing skip-to-content link → add as first focusable element
- [file:line] (1.4.3) Text contrast ratio 3.2:1 (requires 4.5:1) → darken text color

### Moderate - recommended
- [file:line] (1.3.1) Heading hierarchy skip (h1 → h3) → add missing h2
- [file:line] (4.1.2) aria-label missing on icon button

### Minor - nice to have
- [file:line] (2.5.8) Touch target 32x32px → increase toward 44x44px

### Automated Tooling Status
- eslint-plugin-jsx-a11y: <installed|not installed>
- axe-core: <installed|not installed>
- CI accessibility checks: <configured|not configured>

### Manual / Screen-Reader Testing
- Keyboard-only pass: <done|not done> - issues: <...>
- Screen reader (NVDA/VoiceOver): <done|not done> - issues: <...>

### Summary
- X critical, Y serious, Z moderate, W minor issues
- WCAG 2.2 Level <target> estimated compliance: X%
- Files scanned: N | Components audited: N

### Follow-up
- Run `/genskills:code-review` to verify a11y fixes don't break functionality
- Run `/genskills:test-generator` to add a11y-specific tests (jest-axe / playwright-axe)
```

### Step 6: Manual Verification (cannot be automated)
Automated tools miss roughly two-thirds of issues. After static analysis, verify the critical user flows:

1. **Keyboard-only walk-through**: Unplug the mouse mentally. Tab through the page. Confirm: every interactive element is reachable, focus order is logical (matches visual order), focus is always visible, no keyboard traps, modals trap and restore focus, Escape closes overlays.
2. **Screen-reader spot-check**: Run NVDA (Windows), VoiceOver (macOS, Cmd+F5), or TalkBack (Android). Confirm: images announce meaningful alt text, form fields announce their label and state, dynamic updates are announced via live regions, headings/landmarks allow quick navigation.
3. **Zoom & reflow**: Zoom to 200% (1.4.4) and 400% (1.4.10 Reflow) - content must not be clipped or require horizontal scroll.
4. **Reduced motion & dark mode**: Toggle `prefers-reduced-motion` and color scheme; confirm graceful behavior.

### Step 7: Auto-fix (if --fix)
If `--fix` flag is set, apply only safe, unambiguous fixes:
- Add empty `alt=""` to clearly decorative images
- Add `aria-hidden="true"` to decorative SVGs
- Convert click-handler `<div>`s to `<button>` (preferred) or add `role="button"` + `tabIndex={0}` + `onKeyDown`
- Add `<label htmlFor>` associations for obvious input/label pairs
- Add `aria-label` to icon-only buttons using the icon's name
- Wrap radio/checkbox groups in `<fieldset>` with `<legend>`
- Remove redundant ARIA roles (`role="button"` on `<button>`, etc.)

**Do NOT auto-fix:**
- Alt text that requires understanding image content (flag for manual entry)
- Color contrast (requires design decisions)
- Complex keyboard navigation / composite widget patterns
- Focus management in modals/dialogs
- Anything where the correct fix depends on intent or visual design

After fixes, re-run analysis (and tooling, if available) to verify improvements and catch regressions.

---

## Configuration
Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (do not create this file; read it if present):
- `wcagLevel`: "A" | "AA" | "AAA" - target compliance level (default: "AA")
- `framework`: string - override auto-detected UI framework
- `ignorePaths`: string[] - paths to skip (e.g. `["**/*.stories.tsx", "dist/**"]`)
- `autoFix`: boolean - automatically apply simple fixes (default: false)
- `includeToolingSetup`: boolean - include setup instructions for a11y tooling (default: true)
- `touchTargetSize`: number - minimum touch target in px (default: 44)
- `runAxe`: boolean - run axe/pa11y against a dev server when available (default: false)
- `reportPath`: string - where to write the audit report (default: inline in response)
