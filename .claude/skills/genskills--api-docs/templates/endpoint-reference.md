# <Resource> API

> Base URL: `https://api.example.com/v1` · Auth: Bearer token unless marked **Public**.

## `<METHOD> /path/to/resource`

<One-sentence summary of what the endpoint does and any notable side effects.>

**Auth:** Bearer token (`scope: <scope>`) | API key | Public
**Idempotent:** Yes / No
**Rate limit:** <e.g., 100 req/min per token>

### Path parameters
| Name | Type | Description |
|---|---|---|
| `id` | string | Resource identifier (e.g., `usr_123`). |

### Query parameters
| Name | Type | Required | Default | Description |
|---|---|---|---|---|
| `page` | integer | No | 1 | Page number (1-based). |
| `limit` | integer | No | 20 | Items per page (max 100). |

### Request headers
| Header | Required | Description |
|---|---|---|
| `Authorization` | Yes | `Bearer <token>` |
| `Content-Type` | Yes | `application/json` |

### Request body
```json
{
  "email": "jane@example.com",
  "name": "Jane Doe"
}
```

| Field | Type | Required | Constraints |
|---|---|---|---|
| `email` | string | Yes | Valid email, unique. |
| `name` | string | No | 1-100 chars. |

### Example request
```bash
curl -X <METHOD> https://api.example.com/v1/path/to/resource \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{ "email": "jane@example.com", "name": "Jane Doe" }'
```

### Responses

**`200 OK`** / **`201 Created`**
```json
{
  "id": "usr_123",
  "email": "jane@example.com",
  "name": "Jane Doe",
  "createdAt": "2026-01-15T10:00:00Z"
}
```

| Field | Type | Description |
|---|---|---|
| `id` | string | Generated resource ID. |
| `createdAt` | string (date-time) | ISO 8601 creation timestamp. |

### Errors
| Status | Code | When it happens |
|---|---|---|
| 400 | `validation_error` | Body failed validation. |
| 401 | `unauthorized` | Missing or invalid token. |
| 403 | `forbidden` | Token lacks required scope. |
| 404 | `not_found` | Resource does not exist. |
| 409 | `conflict` | Resource already exists. |
| 429 | `rate_limited` | Rate limit exceeded; see `Retry-After`. |

See the [error catalog](./error-catalog.md) for the full error code reference.

### Notes
- <Pagination, sorting, filtering behavior.>
- <Deprecation notices and migration guidance, if any.>
