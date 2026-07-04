/**
 * Next.js App Router error files.
 *
 * Place these in a route segment directory (e.g. app/dashboard/error.tsx).
 * Next.js automatically wraps the segment's page and children in a React error
 * boundary that renders this file when a render/data-fetch error is thrown.
 *
 * KEY FACTS
 *   - `error.tsx` MUST be a Client Component ("use client") - it receives the
 *     `reset` function which is a client-side callback.
 *   - It catches errors in the segment it lives in and nested segments BELOW it,
 *     but NOT errors in the segment's own `layout.tsx` (those bubble to the
 *     parent segment's error.tsx). Add error.tsx at multiple levels for
 *     granular fallbacks.
 *   - It does NOT catch errors in the root layout or root template - use
 *     `global-error.tsx` (bottom of this file) for those.
 *   - Server-side errors are passed with their `message` stripped in production
 *     and replaced with a generic message + `error.digest` for correlating with
 *     server logs. Never assume `error.message` is meaningful in prod.
 *
 * Server-side data errors should still THROW (e.g. `notFound()` for 404, or a
 * thrown Error for 500) so this boundary can catch them - do not swallow them
 * into a successful response with empty data.
 */

"use client";

import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Report to your monitoring service. `digest` correlates to server logs.
    // Example: Sentry.captureException(error, { tags: { digest: error.digest } });
    console.error("Route error:", error, error.digest);
  }, [error]);

  return (
    <div role="alert" style={{ padding: 24 }}>
      <h2>Something went wrong</h2>
      <p>We could not load this section. Please try again.</p>
      {error.digest ? (
        <p style={{ opacity: 0.6, fontSize: 12 }}>Reference: {error.digest}</p>
      ) : null}
      {/* `reset` re-renders the segment, retrying the render/fetch that failed. */}
      <button onClick={() => reset()}>Try again</button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// app/global-error.tsx  (catches errors in the ROOT layout/template)
// ---------------------------------------------------------------------------
//
// global-error.tsx replaces the entire root layout when it renders, so it MUST
// render its own <html> and <body> tags. It only fires in production builds.
//
// "use client";
//
// export default function GlobalError({
//   error,
//   reset,
// }: {
//   error: Error & { digest?: string };
//   reset: () => void;
// }) {
//   return (
//     <html>
//       <body>
//         <h2>Application error</h2>
//         <button onClick={() => reset()}>Try again</button>
//       </body>
//     </html>
//   );
// }
