/**
 * Reusable React error boundary.
 *
 * Two flavors are provided:
 *   1. A hand-rolled class component (zero dependencies) - copy this when you
 *      cannot add a dependency or need full control over lifecycle behavior.
 *   2. A thin wrapper around `react-error-boundary` (recommended) - copy the
 *      bottom section when the package is available; it gives you reset keys,
 *      `useErrorBoundary`, and an imperative reset API for free.
 *
 * Error boundaries ONLY catch errors during render, in lifecycle methods, and
 * in constructors of the tree below them. They DO NOT catch:
 *   - errors in event handlers (use try/catch + setState / showBoundary)
 *   - async errors (rejected promises, setTimeout) - re-throw into render or
 *     call `useErrorBoundary().showBoundary(err)`
 *   - server-side rendering errors (handle in the framework error file)
 *   - errors thrown in the boundary itself
 */

import { Component, type ErrorInfo, type ReactNode } from "react";

// ---------------------------------------------------------------------------
// 1. Zero-dependency class component
// ---------------------------------------------------------------------------

interface FallbackProps {
  error: Error;
  resetErrorBoundary: () => void;
}

interface ErrorBoundaryProps {
  children: ReactNode;
  /** Custom fallback UI. Receives the error and a reset callback. */
  fallback?: (props: FallbackProps) => ReactNode;
  /** Side-effect hook for reporting (Sentry, logging, metrics). */
  onError?: (error: Error, info: ErrorInfo) => void;
  /** Side-effect hook fired when the boundary resets. */
  onReset?: () => void;
  /**
   * When any value in this array changes, the boundary auto-resets.
   * Pass things like the current route key or a query argument so navigating
   * away clears a stale error.
   */
  resetKeys?: unknown[];
}

interface ErrorBoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    // Move to the fallback render path. Keep this pure - no side effects.
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // Report here, NOT in getDerivedStateFromError. Never swallow silently.
    this.props.onError?.(error, info);
    // Fallback so the error is at least visible if no reporter is wired up.
    if (!this.props.onError) {
      console.error("Uncaught render error:", error, info.componentStack);
    }
  }

  componentDidUpdate(prev: ErrorBoundaryProps): void {
    // Auto-reset when resetKeys change (e.g. route navigation).
    if (this.state.error && this.didResetKeysChange(prev.resetKeys)) {
      this.reset();
    }
  }

  private didResetKeysChange(prev?: unknown[]): boolean {
    const next = this.props.resetKeys;
    if (!prev || !next) return false;
    return prev.length !== next.length || prev.some((v, i) => v !== next[i]);
  }

  private reset = (): void => {
    this.props.onReset?.();
    this.setState({ error: null });
  };

  render(): ReactNode {
    const { error } = this.state;
    if (error) {
      const fallback = this.props.fallback;
      if (fallback) {
        return fallback({ error, resetErrorBoundary: this.reset });
      }
      return (
        <div role="alert" style={{ padding: 16 }}>
          <p>Something went wrong.</p>
          <pre style={{ whiteSpace: "pre-wrap" }}>{error.message}</pre>
          <button onClick={this.reset}>Try again</button>
        </div>
      );
    }
    return this.props.children;
  }
}

// ---------------------------------------------------------------------------
// 2. Recommended: react-error-boundary wrapper
// ---------------------------------------------------------------------------
//
// npm i react-error-boundary
//
// import { ErrorBoundary as REB } from "react-error-boundary";
//
// function Fallback({ error, resetErrorBoundary }: FallbackProps) {
//   return (
//     <div role="alert" style={{ padding: 16 }}>
//       <p>Something went wrong.</p>
//       <pre style={{ whiteSpace: "pre-wrap" }}>{error.message}</pre>
//       <button onClick={resetErrorBoundary}>Try again</button>
//     </div>
//   );
// }
//
// export function AppBoundary({ children }: { children: ReactNode }) {
//   return (
//     <REB
//       FallbackComponent={Fallback}
//       onError={(error, info) => reportToSentry(error, info)}
//       onReset={() => {
//         // clear cache / refetch / reset relevant state
//       }}
//     >
//       {children}
//     </REB>
//   );
// }
//
// To surface async / event-handler errors into the nearest boundary:
//
//   import { useErrorBoundary } from "react-error-boundary";
//   const { showBoundary } = useErrorBoundary();
//   try { await save(); } catch (err) { showBoundary(err); }
