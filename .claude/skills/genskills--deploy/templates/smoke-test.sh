#!/usr/bin/env bash
# smoke-test.sh - post-deploy health gate.
# Exits 0 if the deployment is healthy, non-zero otherwise so it can gate a
# release pipeline or trigger an automatic rollback.
#
# Usage:
#   ./smoke-test.sh https://app.example.com
#   BASE_URL=https://app.example.com MAX_LATENCY_MS=800 ./smoke-test.sh
#
# Env:
#   BASE_URL        base URL to probe (or pass as $1)
#   HEALTH_PATH     health endpoint path           (default: /healthz)
#   EXPECT_STATUS   expected HTTP status            (default: 200)
#   MAX_LATENCY_MS  fail if slower than this        (default: 1000)
#   RETRIES         attempts before giving up       (default: 5)
#   RETRY_DELAY     seconds between attempts        (default: 3)

set -euo pipefail

BASE_URL="${1:-${BASE_URL:-}}"
HEALTH_PATH="${HEALTH_PATH:-/healthz}"
EXPECT_STATUS="${EXPECT_STATUS:-200}"
MAX_LATENCY_MS="${MAX_LATENCY_MS:-1000}"
RETRIES="${RETRIES:-5}"
RETRY_DELAY="${RETRY_DELAY:-3}"

if [[ -z "$BASE_URL" ]]; then
  echo "ERROR: provide BASE_URL as \$1 or env var." >&2
  exit 2
fi

URL="${BASE_URL%/}${HEALTH_PATH}"
echo "Smoke test -> $URL (expect ${EXPECT_STATUS}, < ${MAX_LATENCY_MS}ms)"

attempt=1
while (( attempt <= RETRIES )); do
  # %{http_code} and %{time_total} (seconds) from curl
  read -r code time_total < <(
    curl -fsS -o /dev/null -w "%{http_code} %{time_total}" "$URL" 2>/dev/null || echo "000 0"
  )
  latency_ms=$(awk "BEGIN { printf \"%d\", $time_total * 1000 }")

  if [[ "$code" == "$EXPECT_STATUS" ]] && (( latency_ms <= MAX_LATENCY_MS )); then
    echo "PASS: $code in ${latency_ms}ms (attempt $attempt)"
    exit 0
  fi

  echo "attempt $attempt/$RETRIES: got status=$code latency=${latency_ms}ms" >&2
  (( attempt++ ))
  sleep "$RETRY_DELAY"
done

echo "FAIL: smoke test did not pass after ${RETRIES} attempts." >&2
exit 1
