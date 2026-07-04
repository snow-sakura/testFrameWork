---
name: genskills:error-boundary
description: >
  Analyze codebase for unhandled error surfaces - missing catch blocks,
  unhandled promise rejections, missing React error boundaries, uncaught
  async exceptions. Triggers on: "find unhandled errors", "error coverage",
  "error boundaries", "unhandled exceptions", "missing error handling".
user-invocable: true
argument-hint: "[file or directory] [--fix] [--severity critical|high|medium|low]"
allowed-tools: "Read, Write, Edit, Grep, Glob, Bash(npm test*), Bash(npm run*), Bash(npx *), Bash(yarn *), Bash(pnpm *), Bash(git diff*), Bash(git log*)"
genskills-version: "1.5.0"
genskills-category: "code-quality"
genskills-depends: []
---

# Error Boundary Analysis

A senior engineer's playbook for finding the places where your code fails loudly to the user, silently to nobody, or fatally to the process - and for installing the right boundary, at the right granularity, that logs, reports, and recovers.

## Core Principles

Before you add a single `catch`, internalize these:

1. **Fail gracefully, never silently.** Every error surface needs a defined outcome: a safe response, a fallback UI, a retry, or a deliberate crash-and-restart. The worst outcome is an error that disappears - the user sees a blank screen, the process stays in a corrupt state, and nobody is paged.
2. **Never swallow errors.** An empty `catch {}` or a `catch` that returns a default value (`[]`, `null`, `200 OK`) converts a loud, fixable failure into a silent data bug that surfaces weeks later. If you catch it, you must log it, report it, re-throw it, or convert it into an explicit handled state.
3. **Place boundaries at the right granularity.** Match the boundary to the blast radius. One root boundary means any error blanks the whole app; a boundary per independently-failing region means one widget degrades while the rest of the page keeps working. Too coarse hides failures; too fine is noise.
4. **Log, report, recover - in that order.** When a boundary fires: log it once (not in every layer), report it once to your monitoring service with enough context to correlate (request id, digest, user/tenant), then recover - render a fallback, return a safe response, or restart the process.
5. **The client must never see internals.** Stack traces and raw error messages leak architecture and secrets, and confuse users. In production, return a generic message plus a correlation id; keep the detail in the logs.
6. **Distinguish recoverable from fatal.** A failed fetch is recoverable - retry or show a fallback. A corrupt process state (unhandled rejection, uncaught exception) is fatal - log, flush telemetry, and exit so the supervisor restarts cleanly. Treating fatal as recoverable leaves a zombie process serving wrong answers.

---

## Process

### Step 0: Load Project Context
- Check for `CLAUDE.md` at the project root - follow any error-handling conventions documented there (logging library, error classes, monitoring SDK).
- Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (see [Configuration](#configuration)).
- Identify the framework to know which error patterns to check (React, Next.js, Remix, SvelteKit, Nuxt, Vue, Angular, Astro, Express, Fastify, Hono, NestJS, FastAPI, Django, etc.).
- Detect the monitoring stack (Sentry, Datadog, Rollbar, Bugsnag, OpenTelemetry) - missing integration on a caught error is itself a finding.

### Step 1: Parse Arguments
Parse `$ARGUMENTS`:
- First positional: file or directory to analyze.
- `--fix`: automatically apply fixes for critical and high severity issues.
- `--severity`: minimum severity to report - "critical" | "high" | "medium" | "low" (default: "low").
- `--changed`: only analyze recently changed files (`git diff --name-only HEAD~5`).

If no arguments, scan `src/` or project root.
Prioritize: API routes → data-fetching → UI components → utilities.

### Step 2: Detect Error Surfaces by Category

**Unhandled Promises & Async:**
- `async` functions without try/catch wrapping their await calls.
- `.then()` chains without `.catch()` or a final error handler.
- `await` calls not wrapped in try/catch (especially in route handlers).
- Promise constructors without reject handling.
- `Promise.all` without error handling (one rejection loses all results - suggest `Promise.allSettled` for partial success).
- `Promise.race` without timeout/rejection handling.
- Missing `unhandledRejection` process handler in Node.js entry points.
- Missing `uncaughtException` handler in Node.js entry points.
- Floating promises (async calls without `await` or `.catch()`).
- Async work in non-async contexts: `setTimeout(async () => ...)`, async array callbacks (`forEach`/`map` over async without `Promise.all`), event handlers calling async fns without a catch.
- `async` errors that an error boundary CANNOT catch (event handlers, timers, rejected promises) - these must be caught explicitly and surfaced (e.g. `showBoundary(err)` from `react-error-boundary`).

**Missing React/Framework Error Boundaries:**
- Check if any ErrorBoundary component exists in the project at all.
- Route-level components without error boundary wrapping.
- Boundaries placed too high (single root boundary) vs. per-region boundaries - flag missing granularity around independently-failing widgets.
- `useEffect` with async operations lacking error handling.
- Data-fetching hooks/components without an explicit error state (loading/error/empty/data pattern).
- Suspense boundaries without an error boundary as a sibling (Suspense handles loading, NOT errors).
- React Server Components without error boundaries at the server/client boundary.
- Class boundaries that implement `getDerivedStateFromError` but no `componentDidCatch` reporting (catch without report = silent).
- **Next.js App Router**: missing `error.tsx` and `global-error.tsx` per route segment; `error.tsx` not marked `"use client"`; `global-error.tsx` missing its own `<html>`/`<body>`.
- **Next.js Pages**: missing custom `_error.tsx` and `500.tsx`.
- **Remix**: missing `ErrorBoundary` exports in route modules.
- **SvelteKit**: missing `+error.svelte` files; missing `handleError` hook in `hooks.server.ts`.
- **Nuxt**: missing `error.vue` and `<NuxtErrorBoundary>` usage.
- **Vue**: missing `errorCaptured` hook on container components and missing global `app.config.errorHandler`.
- **Angular**: missing custom `ErrorHandler` provider and missing HTTP error interceptor.
- **Astro**: missing error handling in API routes and middleware.

**API Route Handlers & Server Middleware:**
- Express/Fastify/Hono/NestJS route handlers without try/catch.
- Error responses returning a 200 status for errors (should be 4xx/5xx).
- Unvalidated request body/params/query usage.
- Missing centralized error middleware:
  - Express: `app.use((err, req, res, next) => ...)` (must be last, must have 4 args).
  - Fastify: `setErrorHandler` / `setNotFoundHandler`.
  - Hono: `app.onError` / `app.notFound`.
  - NestJS: `ExceptionFilter`.
- Missing input validation (zod, joi, class-validator, typebox, valibot).
- Missing async error forwarding in Express 4 (no `next(err)` / no `asyncHandler` wrapper).
- Error logging duplicated across every handler instead of centralized once in the error middleware.
- Streaming responses without error handling mid-stream (`res.headersSent` not checked before sending an error body).
- Error responses leaking stack traces / internal messages in production.

**Database Operations:**
- Database calls without try/catch (Prisma, Drizzle, Sequelize, TypeORM, Knex, raw SQL).
- Transaction error handling missing rollback.
- Connection pool exhaustion not handled (missing timeout/retry).
- Missing `.catch()` on query builders.
- Unique constraint violations not caught (duplicate-key errors mapped to a user-facing 409).
- Migration failures without a rollback strategy.

**File System / External Calls:**
- `fs` operations without error handling (especially `fs.readFile`, `fs.writeFile`, `fs.unlink`).
- HTTP client calls (`fetch`, `axios`, `got`, `ky`) without catch.
- Missing timeout / `AbortController` on external HTTP calls.
- `child_process`/`exec`/`spawn` calls without error handling.
- Stream operations without error event listeners (`stream.on('error', ...)`).
- WebSocket connections without error/close handling.
- gRPC calls without deadline/timeout.

**Third-Party Integrations:**
- Payment provider calls (Stripe, PayPal) without error handling.
- Email/SMS service calls without retry/fallback.
- Cloud storage operations (S3, GCS) without error handling.
- Queue/message-broker operations without dead-letter handling.
- Cache operations (Redis) without fallback to source.

**Error Reporting / Observability:**
- Caught errors that are logged but never sent to the monitoring service (Sentry et al.).
- Monitoring SDK initialized but error boundaries / handlers not wired to it.
- Reporting the same error multiple times across nested catches (double-counting).
- No correlation id / digest threaded through so a client-visible reference maps to a server log line.

### Step 3: Classify Severity

| Severity | Meaning | Example |
|---|---|---|
| **Critical** | Process crash, data corruption, broken state | Unhandled DB error in write path; no global error handler; missing `unhandledRejection` handler |
| **High** | User-facing raw errors, degraded UX | Missing error boundary on dashboard; API returns no error response; stack trace shown to user |
| **Medium** | Silent failures, lost data, poor observability | Swallowed fetch errors; empty catch blocks; caught error never reported to monitoring |
| **Low** | Edge cases, unlikely failure modes | `fs.stat` without catch; optional feature without fallback |

### Step 4: Generate Report
```
## Error Boundary Report

### Critical - Process Crash / Data Loss Risk
- [file:line] `await db.query()` in route handler without try/catch
  → Wrap in try/catch, return 500 response with generic message
- [file:line] No global error handler in Express app
  → Add `app.use((err, req, res, next) => ...)` error middleware
- [file:line] No `unhandledRejection` handler in entry point
  → Add process handler: log, report, exit for supervisor restart

### High - User-Facing Error Gaps
- [file:line] No ErrorBoundary around <Dashboard /> route
  → Add ErrorBoundary with fallback UI and onError reporting
- [file:line] Missing error.tsx in app/dashboard/
  → Create error.tsx ("use client") with reset + reporting
- [file:line] API route returns 200 on database error
  → Return appropriate 500 status with generic message + reference id

### Medium - Silent Failures
- [file:line] fetch() in useEffect without .catch()
  → Add error state and catch handler
- [file:line] Empty catch block swallows error
  → Log + report, or re-throw; never silently swallow
- [file:line] Caught error logged but not sent to Sentry
  → Call captureException in the catch
- [file:line] Promise.all with 5 promises - one failure loses all
  → Consider Promise.allSettled for partial success handling

### Low - Edge Cases
- [file:line] fs.readFile on config without error handling
  → Add error handling for missing-file case

### Error Handling Coverage Summary
| Layer | Covered | Missing | Status |
|---|---|---|---|
| Global error handler | ✓ | - | ✅ |
| Process crash handlers | ✓ | - | ✅ |
| Route-level boundaries | 8/12 | 4 routes | ⚠️ |
| API error responses | 15/20 | 5 handlers | ⚠️ |
| Database operations | 10/14 | 4 queries | ❌ |
| External API calls | 3/8 | 5 calls | ❌ |
| Error reporting wired | partial | boundaries | ⚠️ |

### Summary
- X critical, Y high, Z medium, W low issues found
- Error handling coverage: ~N%
- Estimated effort: N critical (quick fix), N high (moderate), N medium (low priority)

### Follow-up
- Run `/genskills:test-generator` to add tests for error paths
- Run `/genskills:security-audit` to check if error messages leak sensitive info
```

### Step 5: Apply Boundaries

When fixing (or when `--fix` is set), reach for the matching template instead of hand-writing each boundary from scratch.

#### React error boundaries (class + react-error-boundary)

Error boundaries catch errors during **render**, in **lifecycle methods**, and in **constructors** of the subtree below them. They do **not** catch errors in event handlers, async callbacks (timers, rejected promises), SSR, or the boundary itself - those must be caught explicitly and surfaced (e.g. `useErrorBoundary().showBoundary(err)`). Implement `getDerivedStateFromError` (to switch to the fallback render path - keep it pure) **and** `componentDidCatch` (to report - never leave this empty). Prefer the `react-error-boundary` package for `resetKeys`, `onReset`, and the `useErrorBoundary` hook.

**Template:** `templates/ErrorBoundary.tsx`
Reusable React boundary in two flavors - a zero-dependency class component with reset/resetKeys, and a recommended `react-error-boundary` wrapper with reporting and async error surfacing.

#### Next.js error.tsx / global-error.tsx

App Router auto-wraps each segment in a boundary that renders the segment's `error.tsx`. It must be a Client Component and receives `{ error, reset }`. It catches errors in its segment and nested segments below, but not in its own `layout.tsx` (those bubble up) nor the root layout - use `global-error.tsx` (which must render its own `<html>`/`<body>`) for those. In production `error.message` is stripped to a generic string plus `error.digest`; report the digest to correlate with server logs. Server-side data errors should still throw (`notFound()` for 404, a thrown Error for 500) so the boundary can catch them.

**Template:** `templates/error.tsx`
Next.js App Router `error.tsx` with reporting + reset, plus a commented `global-error.tsx` for root-layout errors.

#### Vue, Angular

- **Vue**: catch render/child errors with the `errorCaptured(err, instance, info)` lifecycle hook on a container component (return `false` to stop propagation), and register a global `app.config.errorHandler` as the last-resort reporter.
- **Angular**: provide a custom `ErrorHandler` (`{ provide: ErrorHandler, useClass: GlobalErrorHandler }`) for uncaught errors, and add an `HttpInterceptor` to map HTTP failures to user-facing states and reporting.

#### Server-side error middleware (Express / Fastify) & async handling

Keep handlers thin: throw a typed error (or call `next(err)`), and let one centralized error middleware decide the status, log once, report once, and return a safe body. Wrap async handlers so rejections forward to the error middleware (Express 5 forwards automatically; Express 4 needs an `asyncHandler` wrapper). Register the error handler last, with four args, after a 404 handler. Add process-level `unhandledRejection`/`uncaughtException` handlers as the last line of defense: log, flush, then exit for a clean supervisor restart.

**Template:** `templates/express-error-middleware.ts`
Centralized Express error middleware with a typed `AppError`, `asyncHandler` wrapper, 404 handler, safe production responses, process-level crash handlers, and Fastify equivalents.

#### Fallback UI, retry/reset, and reporting integration

Once a boundary catches an error, choose the recovery: retry/reset (clear the error and refetch), auto-reset on navigation (`resetKeys`), degrade-don't-disappear (compact placeholder), show a reference id, branch the fallback by error type (chunk-load → reload, 401/403 → sign-in, 404 → not-found), and always handle the loading/error/empty/data state machine. Wire every boundary's `onError`/`componentDidCatch` to your monitoring SDK (e.g. `Sentry.captureException(error, { extra: info })`) - report once, with a correlation id.

**Template:** `templates/fallback-ui-patterns.md`
Catalog of fallback UI and recovery patterns - boundary granularity table, retry/reset, auto-reset, type-based fallbacks, the loading/error/empty/data state machine, and anti-patterns to flag.

#### What to apply automatically with `--fix`

If `--fix` is set, apply fixes for critical and high severity:
- Wrap unwrapped async route handlers in try/catch with a proper error response (or apply `asyncHandler`).
- Add missing centralized error middleware and process-level crash handlers.
- Create missing `error.tsx`/`error.vue`/`+error.svelte` files with a basic fallback UI and reporting hook.
- Add `.catch()` to unhandled promise chains; convert empty catch blocks to log + report.
- Replace `Promise.all` with `Promise.allSettled` where partial success is appropriate.

**Do NOT auto-fix:**
- Complex error-recovery logic (requires business context).
- Error boundary component design / fallback UX (requires design decisions).
- Transaction rollback strategies (requires domain knowledge).
- Retry / circuit-breaker / backoff policies (requires architecture decisions).

After fixes, re-run the analysis to verify improvements and confirm no error was merely silenced.

---

## Configuration
Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (document only - do not create this file):
- `framework`: string - override auto-detected framework.
- `autoFix`: boolean - automatically apply fixes for critical issues (default: false).
- `ignorePaths`: string[] - paths to skip.
- `minSeverity`: "low" | "medium" | "high" | "critical" - minimum severity to report.
- `checkThirdParty`: boolean - include third-party integration checks (default: true).
- `requireGlobalHandler`: boolean - flag missing global error handler as critical (default: true).
- `requireReporting`: boolean - flag caught-but-unreported errors as findings when a monitoring SDK is present (default: true).
- `reportingSdk`: string - name of the monitoring SDK to wire boundaries to (e.g. "sentry", "datadog", "rollbar").
