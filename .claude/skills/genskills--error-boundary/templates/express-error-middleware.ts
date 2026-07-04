/**
 * Server-side error handling for Express (and notes for Fastify).
 *
 * The pattern: route handlers stay thin and just THROW (or call next(err)).
 * One centralized error middleware decides the status code, logs once, reports
 * once, and returns a safe response body. Never leak stack traces or internal
 * messages to clients in production.
 *
 * Wiring order matters:
 *   1. all routes
 *   2. notFoundHandler          (converts unmatched routes into a 404 error)
 *   3. errorHandler             (MUST be last, MUST have 4 args)
 *   4. process-level handlers   (last line of defense; log then exit)
 */

import type { ErrorRequestHandler, RequestHandler } from "express";

// ---------------------------------------------------------------------------
// A typed application error so handlers can signal status + safe message.
// ---------------------------------------------------------------------------

export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    /** Message safe to show the client. Falls back to a generic string. */
    public publicMessage = "Something went wrong",
    public cause?: unknown,
  ) {
    super(message);
    this.name = "AppError";
  }
}

// ---------------------------------------------------------------------------
// Async wrapper: forwards rejected promises to next() so you don't need a
// try/catch in every handler. (Express 5 forwards automatically; this keeps
// Express 4 safe.)
//
//   app.get("/users/:id", asyncHandler(async (req, res) => {
//     const user = await db.users.find(req.params.id);
//     if (!user) throw new AppError(404, "not found", "User not found");
//     res.json(user);
//   }));
// ---------------------------------------------------------------------------

export const asyncHandler =
  (fn: RequestHandler): RequestHandler =>
  (req, res, next) =>
    Promise.resolve(fn(req, res, next)).catch(next);

// ---------------------------------------------------------------------------
// 404 handler - register after all routes, before the error handler.
// ---------------------------------------------------------------------------

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(new AppError(404, `No route for ${req.method} ${req.path}`, "Not found"));
};

// ---------------------------------------------------------------------------
// Centralized error handler - MUST be the last middleware and have 4 args,
// otherwise Express treats it as a normal middleware and won't route errors.
// ---------------------------------------------------------------------------

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const status = err instanceof AppError ? err.statusCode : 500;
  const isServerError = status >= 500;

  // Log ONCE here (not in every handler). 5xx = error, 4xx = warn/info.
  const logger = isServerError ? console.error : console.warn;
  logger("[request error]", {
    method: req.method,
    path: req.path,
    status,
    message: err?.message,
    stack: isServerError ? err?.stack : undefined,
  });

  // Report server errors to your monitoring service exactly once.
  // if (isServerError) Sentry.captureException(err);

  // If headers are already sent (e.g. error mid-stream), delegate to Express'
  // default handler which will close the connection.
  if (res.headersSent) return _next(err);

  const publicMessage =
    err instanceof AppError && !isServerError
      ? err.publicMessage
      : "Internal server error";

  res.status(status).json({
    error: publicMessage,
    // Never expose stack/internal message in production.
    ...(process.env.NODE_ENV !== "production" && { detail: err?.message }),
  });
};

// ---------------------------------------------------------------------------
// Process-level safety nets - register once in your entry file.
// These are a LAST resort: an unhandled rejection or uncaught exception means
// the process is in an unknown state. Log, flush telemetry, then exit and let
// the supervisor (pm2, k8s, systemd) restart cleanly.
// ---------------------------------------------------------------------------

export function installProcessHandlers(): void {
  process.on("unhandledRejection", (reason) => {
    console.error("[unhandledRejection]", reason);
    // Sentry.captureException(reason); then crash deliberately.
    throw reason instanceof Error ? reason : new Error(String(reason));
  });

  process.on("uncaughtException", (err) => {
    console.error("[uncaughtException]", err);
    // Sentry.captureException(err); flush; then exit.
    process.exitCode = 1;
    // Give async logging a tick to flush before exiting.
    setTimeout(() => process.exit(1), 100).unref();
  });
}

// ---------------------------------------------------------------------------
// Fastify equivalent (for reference):
//
//   fastify.setErrorHandler((err, req, reply) => {
//     const status = err.statusCode ?? 500;
//     req.log.error({ err }, "request error");
//     reply.status(status).send({
//       error: status >= 500 ? "Internal server error" : err.message,
//     });
//   });
//   fastify.setNotFoundHandler((req, reply) =>
//     reply.status(404).send({ error: "Not found" }),
//   );
//
// Fastify wraps async handlers natively, so no asyncHandler wrapper is needed.
// ---------------------------------------------------------------------------
