# Fallback UI & Recovery Patterns

A catalog of fallback UI and recovery patterns to apply once a boundary catches
an error. The goal: never show a blank screen or a raw stack trace, always give
the user a path forward, and always report the error.

## Granularity: where to put boundaries

Match boundary granularity to the blast radius you want.

| Level | Catches | Fallback shows | Use when |
|---|---|---|---|
| **App root** | Any uncaught render error | Full-page error screen | Last resort - the app is unusable |
| **Route / page** | Errors in one route subtree | Page-level error with retry | A single page failed; nav still works |
| **Section / widget** | Errors in one panel | Inline panel error | One widget failed; rest of page is fine |
| **List item** | Errors rendering one item | Skip / placeholder for that row | One bad record shouldn't break the list |

Rule of thumb: wrap each independently-failing region in its own boundary so one
failure degrades gracefully instead of taking down the whole tree.

## Pattern 1: Retry / reset

Give the user a button that clears the error and re-renders. Pair it with a data
refetch so the retry actually does something new.

```tsx
<button onClick={() => { reset(); refetch(); }}>Try again</button>
```

For transient/network errors, add automatic retry with backoff at the data layer
(React Query `retry`, SWR `errorRetryCount`) and reserve the boundary for the
final give-up state.

## Pattern 2: Auto-reset on navigation

A stale error should clear when the user navigates away. Pass a changing value as
`resetKeys` (route key, query param) so the boundary resets automatically.

```tsx
<ErrorBoundary resetKeys={[pathname]}>{children}</ErrorBoundary>
```

## Pattern 3: Degrade, don't disappear

When a non-critical widget fails, render a compact placeholder rather than
removing it - the layout stays stable and the user understands a part is missing.

```tsx
<ErrorBoundary fallback={() => <WidgetUnavailable name="Recommendations" />}>
  <Recommendations />
</ErrorBoundary>
```

## Pattern 4: Show a reference id

In production you cannot show the real error. Show a correlation id (Next.js
`error.digest`, your own request id) so support can find it in the logs.

```tsx
<p>Something went wrong. Reference: {error.digest ?? requestId}</p>
```

## Pattern 5: Distinguish error TYPES in the fallback

Not every error deserves the same UI. Branch on the error to pick the message.

```tsx
function Fallback({ error, resetErrorBoundary }) {
  if (error.name === "ChunkLoadError")
    return <Reload reason="A new version is available" />; // stale deploy
  if (error.status === 401 || error.status === 403)
    return <SignInPrompt />;
  if (error.status === 404)
    return <NotFound />;
  return <GenericError onRetry={resetErrorBoundary} />;
}
```

## Pattern 6: Loading / error / empty / data state machine

For any data-fetching component, handle all four states explicitly. A missing
`error` branch is the most common silent-failure source.

```tsx
if (isLoading) return <Skeleton />;
if (error)     return <InlineError error={error} onRetry={refetch} />;
if (isEmpty)   return <EmptyState />;
return <Data rows={rows} />;
```

## Anti-patterns to flag

- **Empty catch block** - `catch {}` swallows the error. Always log, report, or
  re-throw.
- **Catch-and-return-default** that hides failures - returning `[]` or `null` on
  error makes a broken backend look like an empty result.
- **Boundary too high** - one root boundary means any error blanks the whole app.
- **Boundary with no reporting** - a fallback that never calls a reporter turns a
  loud crash into a silent one.
- **Raw stack trace in production** - leaks internals and confuses users.
- **Retry with no backoff** - hammering a failing service makes the outage worse.
