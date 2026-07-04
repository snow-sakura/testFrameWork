# Accessibility Audit Report

- **Target conformance:** WCAG 2.2 Level `<A | AA | AAA>`
- **Scope:** `<files / routes / components audited>`
- **Framework:** `<React | Vue | Svelte | Angular | Astro | HTML>`
- **Date:** `<YYYY-MM-DD>`  ·  **Auditor:** `<name / agent>`

## Executive Summary
`<2-3 sentences: overall state, biggest risks, whether it meets the target level>`

| Severity | Count |
|----------|-------|
| Critical (Level A) | `<n>` |
| Serious (Level AA) | `<n>` |
| Moderate | `<n>` |
| Minor | `<n>` |

Estimated Level `<target>` conformance: **`<%>`** · Files scanned: `<n>` · Components audited: `<n>`

## Findings

### Critical — Level A violations (blocks access; must fix)
| # | Location | WCAG SC | Issue | Recommended fix |
|---|----------|---------|-------|-----------------|
| 1 | `[file:line]` | 1.1.1 | `<...>` | `<...>` |

### Serious — Level AA violations (significant barrier; should fix)
| # | Location | WCAG SC | Issue | Recommended fix |
|---|----------|---------|-------|-----------------|
| 1 | `[file:line]` | 1.4.3 | `<...>` | `<...>` |

### Moderate — best practice (degraded experience; recommended)
| # | Location | WCAG SC | Issue | Recommended fix |
|---|----------|---------|-------|-----------------|
| 1 | `[file:line]` | 1.3.1 | `<...>` | `<...>` |

### Minor — enhancement (nice to have)
| # | Location | WCAG SC | Issue | Recommended fix |
|---|----------|---------|-------|-----------------|
| 1 | `[file:line]` | 2.5.8 | `<...>` | `<...>` |

## Automated Tooling Status
| Tool | Status | Notes |
|------|--------|-------|
| eslint-plugin-jsx-a11y | `<installed / not installed>` | `<rules enabled?>` |
| axe-core (jest-axe / playwright) | `<installed / not installed>` | `<n violations>` |
| pa11y / pa11y-ci | `<configured / not configured>` | |
| Lighthouse / LHCI | `<configured / not configured>` | `<a11y score>` |
| CI accessibility gate | `<yes / no>` | |

## Manual & Screen-Reader Testing
| Check | Result | Issues found |
|-------|--------|--------------|
| Keyboard-only navigation (Tab/Shift-Tab/Enter/Space/Esc/arrows) | `<pass/fail/partial>` | `<...>` |
| Visible focus indicator throughout | `<pass/fail/partial>` | `<...>` |
| Focus trap + restore in modals | `<pass/fail/partial>` | `<...>` |
| Screen reader announcements (NVDA / VoiceOver / TalkBack) | `<pass/fail/partial>` | `<...>` |
| Zoom 200% (1.4.4) & reflow 400% (1.4.10) | `<pass/fail/partial>` | `<...>` |
| `prefers-reduced-motion` honored | `<pass/fail/partial>` | `<...>` |

## Remediation Plan
1. **Now (blocking):** `<critical items>`
2. **This sprint:** `<serious items>`
3. **Backlog:** `<moderate + minor>`
4. **Prevent regressions:** add jest-axe/playwright-axe tests, enable `eslint-plugin-jsx-a11y`, add a CI a11y gate.

## Follow-up
- `/genskills:code-review` — verify fixes don't break functionality
- `/genskills:test-generator` — add a11y regression tests
