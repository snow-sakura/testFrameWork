# API Error Catalog

All errors share a consistent envelope. Clients should branch on the stable
`code` field, never on the human-readable `message` (which may change).

## Error envelope
```json
{
  "code": "validation_error",
  "message": "email is required",
  "details": [
    { "field": "email", "issue": "required" }
  ],
  "requestId": "req_abc123"
}
```

| Field | Type | Description |
|---|---|---|
| `code` | string | Stable, machine-readable error code. Branch on this. |
| `message` | string | Human-readable explanation. May change between versions. |
| `details` | array | Optional per-field or per-item breakdown. |
| `requestId` | string | Correlation ID; include it in support requests. |

## HTTP status conventions
| Status | Meaning | Retryable |
|---|---|---|
| 400 | Bad request — malformed or invalid input | No (fix the request) |
| 401 | Unauthorized — missing/invalid credentials | No (re-authenticate) |
| 403 | Forbidden — authenticated but not permitted | No |
| 404 | Not found | No |
| 409 | Conflict — state collision (duplicate, version) | Sometimes |
| 422 | Unprocessable — semantically invalid | No |
| 429 | Rate limited | Yes, after `Retry-After` |
| 500 | Internal server error | Yes, with backoff |
| 503 | Service unavailable | Yes, with backoff |

## Error code reference
| Code | HTTP | Description | Client action |
|---|---|---|---|
| `validation_error` | 400 | One or more fields failed validation. | Inspect `details`, fix input. |
| `unauthorized` | 401 | No valid credentials supplied. | Obtain/refresh a token. |
| `token_expired` | 401 | Bearer token has expired. | Refresh the token and retry. |
| `forbidden` | 403 | Caller lacks the required scope/role. | Request elevated access. |
| `not_found` | 404 | Target resource does not exist. | Verify the identifier. |
| `conflict` | 409 | Resource already exists or version mismatch. | Re-fetch and reconcile. |
| `unprocessable` | 422 | Input well-formed but semantically invalid. | Correct the data. |
| `rate_limited` | 429 | Too many requests in the window. | Back off per `Retry-After`. |
| `internal_error` | 500 | Unexpected server fault. | Retry with backoff; report `requestId`. |
| `service_unavailable` | 503 | Dependency down or maintenance. | Retry with backoff. |

## Rate limiting headers
| Header | Description |
|---|---|
| `X-RateLimit-Limit` | Max requests per window. |
| `X-RateLimit-Remaining` | Requests left in the current window. |
| `X-RateLimit-Reset` | Unix epoch when the window resets. |
| `Retry-After` | Seconds to wait before retrying (on 429/503). |
