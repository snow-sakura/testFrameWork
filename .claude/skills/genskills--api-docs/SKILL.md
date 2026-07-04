---
name: genskills:api-docs
description: >
  Generate API documentation - OpenAPI/Swagger specs, endpoint references,
  request/response examples. Triggers on: "API docs", "document API",
  "generate API reference", "swagger", "openapi spec".
user-invocable: true
argument-hint: "[api directory or 'all'] [--format openapi|markdown|inline] [--output <path>]"
allowed-tools: "Read, Write, Edit, Grep, Glob, Bash(npm run*), Bash(npx *), Bash(git diff*), Bash(git log*), Bash(buf *), Bash(protoc *)"
genskills-version: "1.5.0"
genskills-category: "documentation"
genskills-depends:
  - genskills:doc-gen
---

# API Documentation Generator

Generate comprehensive, accurate, and maintainable API documentation - OpenAPI/Swagger specs, endpoint references, request/response examples, error catalogs, and schema docs for REST, GraphQL, and gRPC services.

## Core Principles

Before writing a single line of documentation, internalize these:

1. **Docs must match real behavior.** Documentation that disagrees with the running code is worse than none - it actively misleads. When in doubt, read the handler, not the wiki.
2. **Every endpoint needs an example.** A schema tells you the shape; an example tells you what real data looks like. Provide a request and a response example for each operation.
3. **Document errors and auth, not just the happy path.** The 4xx/5xx responses and the authentication contract are what callers get wrong. Treat them as first-class.
4. **The spec is the source of truth.** Prefer a machine-readable spec (OpenAPI/GraphQL SDL/protobuf) that can be linted, diffed, and rendered. Human prose derives from the spec, not the other way around.
5. **Generate from code where possible.** Decorators, type annotations, and schemas already encode the contract. Extracting docs from them keeps the two in lockstep; hand-written docs drift.
6. **Keep docs in sync with code.** Documentation is part of the change, not a follow-up. Wire spec validation and drift detection into CI so stale docs fail the build.

---

## Process

### Step 0: Load Project Context
- Check for `CLAUDE.md` at the project root - follow any API documentation conventions documented there
- Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (see Configuration below)
- Check for existing API docs: `docs/api/`, `openapi.yaml`, `openapi.json`, `swagger.json`, `swagger.yaml`, `*.graphql`, `*.proto`
- Check for existing doc generation tools: `typedoc`, `swagger-jsdoc`, `redoc`, `stoplight`, `tsoa`, `@nestjs/swagger`, `fastapi`, `drf-spectacular`, `graphql-codegen`, `buf`, `protoc-gen-doc`

### Step 1: Parse Arguments
Parse `$ARGUMENTS`:
- First positional: API directory path or "all" for full project scan
- `--format`: output format - "openapi" | "markdown" | "inline" | "redoc" (default: auto-detect)
- `--output`: output file or directory path (default: "docs/api/")
- `--version`: API version string for OpenAPI spec (default: from package.json)
- `--base-url`: API base URL for examples (default: "http://localhost:3000")
- `--changed`: only document endpoints changed since last commit
- `--update`: update existing docs instead of regenerating

If no arguments, scan the full project for API routes.

### Step 2: Discover API Endpoints
Scan for route/endpoint definitions by framework:

| Framework | Route Patterns | Where to Look |
|---|---|---|
| **Express** | `app.get/post()`, `router.*`, `Router()` | `routes/`, `controllers/` |
| **Fastify** | `fastify.get/post()`, route schema objects | `routes/`, `plugins/` |
| **Hono** | `app.get/post()`, `Hono()`, `app.route()` | `routes/`, `src/` |
| **Next.js App** | `app/api/**/route.ts` (GET/POST/PUT/DELETE/PATCH exports) | `app/api/` |
| **Next.js Pages** | `pages/api/**` | `pages/api/` |
| **Remix** | `action`/`loader` exports in route files | `app/routes/` |
| **NestJS** | `@Get()`, `@Post()`, `@Controller()`, `@ApiProperty()` | `src/**/*.controller.ts` |
| **tsoa** | `@Route()`, `@Get()`, `@Post()`, controller classes | `src/controllers/` |
| **FastAPI** | `@app.get/post()`, `@router.*`, `APIRouter()` | `app/`, `routers/` |
| **Django REST** | `urlpatterns`, `@api_view`, `ViewSet`, `ModelSerializer` | `urls.py`, `views.py` |
| **Flask** | `@app.route()`, `Blueprint` | `app.py`, `routes/` |
| **tRPC** | `router()`, `procedure`, `.query()`, `.mutation()` | `server/`, `trpc/` |
| **GraphQL** | `type Query`, `type Mutation`, resolvers, SDL `.graphql` | `schema/`, `graphql/` |
| **gRPC** | `service`, `rpc`, `message` in `.proto` files | `proto/`, `protos/` |
| **Go (Gin/Echo/Chi)** | `r.GET/POST()`, `e.GET/POST()`, handler functions | `handlers/`, `routes/` |

### Step 3: Extract Endpoint Details
For each endpoint, extract:

**Core information:**
- **Method**: GET, POST, PUT, DELETE, PATCH, OPTIONS
- **Path**: URL pattern with parameters (e.g., `/api/users/:id`)
- **operationId**: a stable, unique identifier (used by codegen and client SDKs)
- **Summary**: Brief description of what the endpoint does
- **Description**: Detailed explanation of behavior, side effects, idempotency

**Request details:**
- **Path parameters**: names, types, validation constraints, examples
- **Query parameters**: names, types, required/optional, defaults, examples
- **Request body**: schema from TypeScript types, Zod schemas, Pydantic models, class-validator DTOs
- **Headers**: required headers (Authorization, Content-Type, custom headers)
- **Content-Type**: accepted request content types (JSON, multipart, form-urlencoded)

**Response details:**
- **Success responses**: all success status codes (200, 201, 204) with response body schemas
- **Error responses**: 400 (validation), 401 (unauthorized), 403 (forbidden), 404 (not found), 409 (conflict), 422 (unprocessable), 429 (rate limited), 500 (server error)
- **Response headers**: pagination headers, rate limit headers, cache headers

**Metadata:**
- **Auth**: authentication requirements (Bearer token, API key, session cookie, OAuth scope, public)
- **Rate limiting**: limits if documented or implemented via middleware
- **Middleware**: notable middleware (validation, auth, CORS, caching)
- **Tags/Groups**: resource grouping for organization
- **Deprecation**: deprecated endpoints with migration notes

### Step 4: Generate Documentation
Choose format based on project context or `--format` argument. The OpenAPI spec is the preferred source of truth; Markdown and inline docs derive from it.

**Template:** `templates/openapi.yaml`
OpenAPI 3.1 skeleton with servers, security schemes, reusable parameters/responses/examples, and a worked Users resource - copy and fill in.

**Template:** `templates/endpoint-reference.md`
Per-endpoint Markdown reference (params, headers, request/response examples, error table) for `docs/` or README-based projects.

**Template:** `templates/error-catalog.md`
Project-wide error envelope, HTTP status conventions, stable error-code reference, and rate-limit headers.

#### OpenAPI 3.1 Authoring

OpenAPI 3.1 is a strict superset aligned with JSON Schema 2020-12. Key authoring practices:

- **Structure**: `info`, `servers`, `tags`, `paths`, `components`. Put every reusable shape under `components` and reference it with `$ref` - schemas, parameters, responses, headers, examples, and `securitySchemes`.
- **3.1-specific features**: use the JSON Schema `examples` array (not the singular `example`) inside schemas; `type` can be an array for nullable types (`type: [string, "null"]` instead of `nullable: true`); webhooks are a top-level `webhooks` object; license can use an SPDX `identifier`.
- **operationId**: required for clean client SDK generation - keep it unique and stable.
- **`oneOf`/`anyOf`/`allOf`**: model polymorphic bodies and discriminated unions with a `discriminator`.
- **Servers and variables**: parameterize environments with server variables rather than hardcoding URLs.

```yaml
openapi: 3.1.0
info:
  title: Project API
  version: 1.0.0
  description: API description from project metadata
servers:
  - url: http://localhost:3000
    description: Development
  - url: https://api.example.com
    description: Production
paths:
  /api/users:
    get:
      operationId: listUsers
      summary: List users
      tags: [Users]
      security:
        - bearerAuth: []
      parameters:
        - name: page
          in: query
          schema: { type: integer, default: 1 }
        - name: limit
          in: query
          schema: { type: integer, default: 20, maximum: 100 }
      responses:
        '200':
          description: Success
          content:
            application/json:
              schema: { $ref: '#/components/schemas/UserList' }
              examples:
                default:
                  value:
                    data: [{ id: "usr_123", name: "Jane Doe", email: "jane@example.com" }]
                    pagination: { page: 1, total: 42 }
        '401':
          $ref: '#/components/responses/Unauthorized'
components:
  schemas: {}        # Generated from TypeScript types, Zod schemas, Pydantic models
  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT
```

- Generate schemas from TypeScript types, Zod schemas, or Pydantic models
- Include realistic example values (plausible fake data, never real credentials)
- Add `$ref` for reusable schemas, responses, and parameters

#### Generating Specs From Code

Prefer extracting the contract from what already exists in code - it stays in sync automatically.

**FastAPI (Python)** - the spec is generated from type hints and Pydantic models:
- Response models via `response_model=`, status codes via `status_code=`, error shapes via `responses={...}`
- Export the spec: `python -c "import json, app.main as m; print(json.dumps(m.app.openapi()))" > openapi.json`
- Add field docs with `Field(..., description=..., examples=[...])` and `model_config` with `json_schema_extra`

**NestJS (`@nestjs/swagger`)** - decorators drive the spec:
- `@ApiTags()`, `@ApiOperation()`, `@ApiResponse({ status, type })`, `@ApiProperty()` on DTOs, `@ApiBearerAuth()`
- `SwaggerModule.createDocument()` builds the OpenAPI document at boot; write it to disk in a script for CI

**tsoa (TypeScript)** - generates both routes and OpenAPI from controllers:
- `@Route()`, `@Get()`, `@Security()`, JSDoc comments become descriptions, TS types become schemas
- `tsoa spec` / `tsoa routes` produce `swagger.json` and the route layer

**Django REST Framework** - `drf-spectacular` introspects serializers and viewsets:
- `python manage.py spectacular --file openapi.yaml`; annotate with `@extend_schema` for overrides

**JSDoc / swagger-jsdoc (Express/Fastify)** - annotate handlers with `@openapi` blocks:
```typescript
/**
 * @openapi
 * /api/users:
 *   get:
 *     summary: List users
 *     tags: [Users]
 *     responses:
 *       200: { description: OK }
 */
```
- `swagger-jsdoc` scans these comments and assembles the spec
- Decorator-based stacks (NestJS, tsoa) are preferred over hand-written JSDoc because they cannot drift from the type signatures

**Go** - struct tags + `swaggo/swag` comments (`// @Summary`, `// @Success`) generate `docs/swagger.json` via `swag init`.

#### Request, Response, and Error Schemas

- **Request bodies**: model required vs. optional fields, constraints (`minLength`, `maximum`, `pattern`, `format`), and content types. For file uploads use `multipart/form-data` with `format: binary`.
- **Response bodies**: document every status code separately. Use a shared `Pagination` schema and envelope (`{ data, pagination }`) consistently across list endpoints.
- **Error schemas**: define one canonical `Error` schema and reference it from every error response. Use a stable machine-readable `code` field that clients branch on, plus a human `message`. See `templates/error-catalog.md`.
- **Reuse**: factor `Unauthorized`, `NotFound`, `RateLimited`, etc. into `components/responses` and `$ref` them everywhere.

#### Authentication Schemes

Document the auth contract precisely under `components/securitySchemes` and apply it globally or per-operation:

- **Bearer / JWT**: `type: http, scheme: bearer, bearerFormat: JWT`
- **API key**: `type: apiKey, in: header|query|cookie, name: X-API-Key`
- **OAuth2**: `type: oauth2` with `flows` (authorizationCode, clientCredentials) and named `scopes`; reference required scopes per operation
- **OpenID Connect**: `type: openIdConnect, openIdConnectUrl: ...`
- **Session cookie**: `type: apiKey, in: cookie, name: session`
- Mark public endpoints with `security: []` to override a global requirement. Document scope requirements per operation (`security: [{ oauth2: [write] }]`).

#### Examples

- Provide at least one request and one response example per operation. Use the `examples` map (multiple named examples) over a single `example` when behavior varies (e.g., empty list vs. populated).
- Examples must validate against their schema and use realistic, plausible fake data - never real tokens, emails, or PII.
- Reference shared examples via `components/examples` and `$ref`.

#### Versioning

- **Strategy**: URL path (`/v1/`, `/v2/`), header (`Accept: application/vnd.api+json;version=2`), or query param. Document the chosen scheme up front.
- **Deprecation**: mark operations/parameters with `deprecated: true`; add a `Deprecation` and `Sunset` header note and a migration path in the description.
- **Breaking vs. additive**: adding optional fields is non-breaking; removing fields, renaming, or tightening validation is breaking and warrants a new version.
- Diff specs across versions in CI to catch unintended breaking changes (`oasdiff`, `@redocly/cli` lint rules).

#### Rendering and Publishing

Pick a renderer and wire it into the docs site or CI:

| Tool | Strengths | Command |
|---|---|---|
| **Swagger UI** | Interactive "try it out", ubiquitous | serve `swagger-ui-dist`, point at the spec URL |
| **Redoc** | Clean three-panel reference, great for large specs | `npx @redocly/cli build-docs openapi.yaml -o index.html` |
| **Scalar** | Modern UI, built-in API client, dark mode | `@scalar/cli` or `@scalar/api-reference` component |

- Preview locally: `npx @redocly/cli preview-docs openapi.yaml`
- For static sites, generate HTML at build time and publish the artifact (GitHub Pages, S3, Netlify).

#### GraphQL Schema Docs

- The SDL is the source of truth. Add descriptions with `"""triple-quoted"""` doc strings on types, fields, arguments, enums, and the schema root.
- Document **queries**, **mutations**, and **subscriptions** separately; group by domain.
- Cover **custom scalars** (e.g., `DateTime`, `JSON`), **enums**, **interfaces/unions**, **input types**, and **directives** (including `@deprecated(reason: ...)`).
- Generate reference docs with `spectaql`, `graphdoc`, or `magidoc`. Validate the schema with `graphql-inspector` and diff for breaking changes between versions.
- Show example operations (query + variables + response) for the common flows.

```graphql
"""A registered user account."""
type User {
  id: ID!
  "Primary email; unique."
  email: String!
  status: UserStatus!
}

enum UserStatus { ACTIVE SUSPENDED }

type Query {
  "Fetch a user by ID. Returns null if not found."
  user(id: ID!): User
}
```

#### gRPC / Protobuf Docs

- Document `service`, `rpc`, and `message` definitions in `.proto` files with comments - the comment directly above a definition is treated as its doc string by generators.
- Note RPC style for each method: unary, server-streaming, client-streaming, bidirectional.
- Document field numbers, `reserved` ranges, `oneof` groups, enums, and well-known types (`google.protobuf.Timestamp`, `Empty`).
- Generate reference docs with `protoc-gen-doc` (`protoc --doc_out=...`) or `buf` (`buf generate`, `buf lint`, `buf breaking` for compatibility checks).
- For HTTP/JSON transcoding (grpc-gateway), document the `google.api.http` annotations that map RPCs to REST routes.

```protobuf
// UserService manages user accounts.
service UserService {
  // GetUser returns a single user by ID. Unary RPC.
  rpc GetUser(GetUserRequest) returns (User);
}

// GetUserRequest identifies the user to fetch.
message GetUserRequest {
  string id = 1; // Opaque user identifier, e.g. "usr_123".
}
```

#### Markdown Reference (derived)

For docs/ directories or README-based projects, render per-endpoint Markdown from the spec. Use `templates/endpoint-reference.md` as the per-endpoint shape.

```markdown
# API Reference

## Authentication
All endpoints require a Bearer token unless marked as public.
```http
Authorization: Bearer <token>
```

## Users

### List Users
`GET /api/users`

**Query Parameters:**
| Parameter | Type | Required | Default | Description |
|---|---|---|---|---|
| page | integer | No | 1 | Page number |
| limit | integer | No | 20 | Items per page (max: 100) |

**Response:** `200 OK`
```json
{ "data": [{ "id": "usr_123", "name": "Jane Doe" }], "pagination": { "page": 1, "total": 42 } }
```

**Errors:**
| Status | Description |
|---|---|
| 401 | Missing or invalid auth token |
| 429 | Rate limit exceeded |
```

- Group by resource (Users, Products, Orders, etc.)
- Include curl examples for each endpoint
- Include request/response JSON examples with realistic data

#### Inline (JSDoc/docstring on route handlers)

```typescript
/**
 * List users with pagination.
 *
 * @route GET /api/users
 * @group Users
 * @security bearerAuth
 * @param {number} [page=1] - Page number
 * @param {number} [limit=20] - Items per page (max 100)
 * @returns {UserListResponse} 200 - Paginated user list
 * @returns {ErrorResponse} 401 - Unauthorized
 */
```

### Step 5: Validate
- Verify OpenAPI spec is valid: `npx @redocly/cli lint openapi.yaml` or `npx swagger-cli validate`
- For GraphQL: `npx graphql-inspector validate` / diff schemas; for protobuf: `buf lint` and `buf breaking`
- Check for undocumented endpoints (endpoints found in code but not in docs)
- Verify all `$ref` references resolve correctly
- Check example values match declared schemas
- Ensure all error responses are documented
- **Drift check**: diff the generated spec against the committed one (`git diff --exit-code openapi.yaml`); a non-empty diff means docs are out of sync with code

### Step 6: Report
```
## API Documentation Report

### Endpoints Documented
| Method | Path | Auth | Tags |
|---|---|---|---|
| GET | /api/users | Bearer | Users |
| POST | /api/users | Bearer (admin) | Users |
| GET | /api/users/:id | Bearer | Users |
| PUT | /api/users/:id | Bearer (owner) | Users |
| DELETE | /api/users/:id | Bearer (admin) | Users |

### Summary
| Metric | Count |
|---|---|
| Total endpoints | N |
| Authenticated | N |
| Public | N |
| Deprecated | N |
| Schemas generated | N |

### Format: OpenAPI 3.1 / Markdown / Inline / GraphQL / gRPC
### Output: docs/api/ (or openapi.yaml)

### Coverage
- Endpoints documented: N/N (100%)
- Schemas from types: N
- Examples included: N endpoints
- Error responses: N endpoints

### Undocumented (if any)
- POST /api/internal/webhook - no documentation found

### Follow-up
- Run `/genskills:doc-gen` to add inline documentation to route handlers
- Run `/genskills:test-generator` to add API integration tests
- Run `/genskills:security-audit` to verify auth on all endpoints
- Preview docs: `npx @redocly/cli preview-docs openapi.yaml`
```

## Configuration
Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (do not create this file; read it if present):
- `format`: "openapi" | "markdown" | "inline" | "graphql" - output format
- `outputDir`: string - where to write docs (default: "docs/api")
- `baseUrl`: string - API base URL for examples (default: "http://localhost:3000")
- `includeInternal`: boolean - document internal/admin endpoints (default: false)
- `includeDeprecated`: boolean - include deprecated endpoints (default: true)
- `exampleStyle`: "realistic" | "minimal" - example data verbosity (default: "realistic")
- `groupBy`: "resource" | "tag" | "path" - how to group endpoints (default: "resource")
- `openapiVersion`: "3.1" | "3.0" - OpenAPI version to target (default: "3.1")
- `renderer`: "swagger" | "redoc" | "scalar" | "none" - which renderer to wire up (default: "redoc")
- `generateFromCode`: boolean - prefer extracting the spec from code over hand-authoring (default: true)
- `driftCheck`: boolean - fail if the generated spec differs from the committed one (default: true)
- `versioningStrategy`: "url" | "header" | "query" - how API versions are exposed (default: "url")
