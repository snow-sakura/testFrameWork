---
name: genskills:architecture-diagram
description: >
  Generate architecture diagrams (Mermaid/PlantUML/D2) from codebase analysis.
  Triggers on: "architecture diagram", "generate diagram", "dependency graph",
  "system diagram", "data flow diagram", "codebase map".
user-invocable: true
argument-hint: "[type: system|dependency|data-flow|class|sequence|er|api|c4] [--scope <dir>] [--format mermaid|plantuml|d2]"
allowed-tools: "Read, Write, Grep, Glob, Bash(npx madge*), Bash(npx depcruise*), Bash(npx mmdc*), Bash(git log*), Bash(git diff*)"
genskills-version: "1.5.0"
genskills-category: "documentation"
genskills-depends: []
---

# Architecture Diagram

Generate visual architecture diagrams from codebase analysis - diagrams that are derived from how the code actually works, versionable as text, and pitched at the right level of detail for their audience.

## Core Principles

Before drawing anything, internalize these:

1. **Diagram-as-code.** Always emit text-based diagrams (Mermaid, PlantUML, D2) committed alongside the code - never binary images. Text diagrams diff in PRs, review like code, and render natively in GitHub. A `.png` rots silently; a `.mmd` shows up in `git blame`.
2. **Right altitude per audience.** Match the C4 level to the reader. A CEO wants Context (one box for your system); a new hire wants Containers; an engineer touching one service wants Components. Mixing altitudes in one diagram is the most common failure mode.
3. **Derive from real code structure.** Every node and edge must trace back to something concrete - an import, a route handler, an ORM relation, a service client, a queue topic. Do not draw the architecture you wish existed; draw the one the code describes.
4. **One concern per diagram.** A diagram answering "how does a request flow?" should not also try to show the deployment topology or the class hierarchy. Split into multiple focused diagrams rather than one unreadable everything-map.
5. **Keep in sync.** A diagram is only trustworthy if it tracks the code. Generate it from source, note the commit/date it was generated from, and regenerate on meaningful structural change. A stale diagram is worse than none - it actively misleads.
6. **Readable beats complete.** Past ~20 nodes a diagram stops communicating. Aggregate, group into subsystems, or split. Omitting detail for clarity is a feature, not a compromise.

---

## Process

### Step 0: Load Context
- Check `CLAUDE.md` for architecture documentation conventions
- Check `${CLAUDE_SKILL_DIR}/_config.json` for preferences (see Configuration below)
- Check for existing diagrams in `docs/`, `docs/architecture/`, or `README.md` - update rather than duplicate
- Identify the stack: language(s), framework(s), package manager, ORM, infra files - this drives which analysis strategy applies

### Step 1: Parse Arguments
Parse `$ARGUMENTS`:
- First positional: diagram type (see types below)
- `--scope`: directory or module to focus on (default: entire project)
- `--format`: output format - "mermaid" (default) | "plantuml" | "d2"
- `--output`: output file path (default: `docs/architecture/<type>.md`)
- `--depth`: how many levels deep to analyze (default: auto based on project size)
- `--changed`: highlight recently changed modules (`git diff --name-only HEAD~10`)

**Diagram types and when to use which:**

| Type | Description | Best For | Avoid When |
|---|---|---|---|
| `system` | High-level system overview | Onboarding, architecture reviews | You need per-class detail |
| `dependency` | Module/file dependency graph | Understanding coupling, circular deps | Codebase >200 modules (group first) |
| `data-flow` | Data flow through application | Debugging, feature tracing | Control flow is the real question (use sequence) |
| `class` | Class/type/interface relationships | OOP codebases, domain modeling | Functional/procedural code |
| `sequence` | Request lifecycle over time | API debugging, integration design | Showing static structure (use class/component) |
| `er` | Entity relationship from models | Database design, schema reviews | No relational/document schema exists |
| `api` | API endpoint map with methods | API overview, route planning | Internal-only library |
| `c4` | C4 model (context/container/component) | Architecture documentation | Quick throwaway sketches |
| `deployment` | Infrastructure and deployment | DevOps, cloud architecture | No IaC / single-process app |

**Choosing between diagram types - a quick decision guide:**
- "How does the system fit together?" -> `system` or C4 **Container**
- "Who talks to whom, in what order?" -> `sequence`
- "What does the data look like / how are records related?" -> `er`
- "Which modules import which?" / "Do we have cycles?" -> `dependency`
- "What's the domain model?" -> `class`
- "Where does it run?" -> `deployment`

### Step 2: Analyze Codebase

**For system diagrams:**
- Identify major layers: frontend, backend, database, external services, queues
- Map communication patterns: REST, GraphQL, WebSocket, gRPC, message queues
- Identify infrastructure: cache (Redis), CDN, object storage (S3), auth provider, search (Elasticsearch)
- Detect deployment boundaries: microservices, serverless, monolith
- Read Docker Compose, K8s manifests, or IaC for infrastructure hints

**For dependency diagrams:**
- Use `npx madge --image` or `npx depcruise` if available
- Otherwise, parse imports across all source files
- Build adjacency list of module -> dependencies
- **Detect circular dependencies** and highlight them (they are the headline insight)
- Calculate metrics: fan-in (dependents), fan-out (dependencies)
- Group by directory/feature/domain
- Filter out node_modules, test files, type-only imports

**For data-flow diagrams:**
- Trace data from user input -> API -> validation -> service -> database
- Map transformation points (DTOs, serializers, mappers)
- Identify side effects: emails, webhooks, queue publishing, logging, analytics
- Trace error paths and fallback flows
- Identify caching layers and invalidation points

**For class/type diagrams:**
- Extract classes, interfaces, types, enums, abstract classes
- Map inheritance (`extends`), implementation (`implements`), mixins
- Map composition (class fields referencing other types)
- Include key methods and properties (skip trivial getters/setters)
- Detect patterns: repository, factory, strategy, observer, decorator

**For sequence diagrams:**
- Trace a typical request through middleware -> handler -> service -> database -> response
- Include error/retry paths via `alt`/`opt` blocks
- Show async operations (queue publish, webhook dispatch) - mark them as happening after the response returns
- Include auth flow if applicable
- Show parallel operations (`par`) where they occur

**For ER diagrams:**
- Extract models from Prisma, Drizzle, TypeORM, Sequelize, Django, SQLAlchemy, Mongoose, or raw SQL migrations
- Map relationships: one-to-one, one-to-many, many-to-many (with junction tables)
- Include field names, types, constraints (unique, nullable, default)
- Identify indexes and composite keys
- Show soft deletes, timestamps, audit fields

**For API diagrams:**
- Extract all API endpoints from route definitions
- Group by resource/router/controller
- Show HTTP methods, paths, auth requirements, rate limits
- Indicate public vs. authenticated vs. admin endpoints
- Show request/response flow between services

**For C4 diagrams:** see the dedicated **The C4 Model** section below.

**For deployment diagrams:**
- Parse infrastructure files: Dockerfile, docker-compose.yml, K8s manifests, Terraform, CDK
- Map services to infrastructure (which container runs where)
- Show network boundaries, load balancers, DNS
- Include CI/CD pipeline flow if `.github/workflows/` exists

---

## The C4 Model

C4 is a hierarchy of four nested zoom levels. Pick the level that matches your audience and **draw only that level** - the discipline of C4 is refusing to mix altitudes.

| Level | Name | Question it answers | Audience |
|---|---|---|---|
| 1 | **Context** | How does our system fit into the world? | Everyone, incl. non-technical |
| 2 | **Container** | What are the deployable/runnable pieces? | Technical staff, ops, architects |
| 3 | **Component** | What's inside one container? | Engineers working on that container |
| 4 | **Code** | How is one component implemented? | Rarely drawn - use class diagrams or just read the code |

**Deriving each level from the codebase:**
- **Context (L1):** one box for the whole system, plus the people who use it and the external systems it calls. Find externals via SDK clients (`stripe`, `@sendgrid/mail`, `aws-sdk`), outbound HTTP base URLs, OAuth/OIDC config, and webhook handlers.
  **Template:** `templates/c4-context.mmd`
  C4 Level 1 context diagram with users, the system, and external dependencies - replace placeholders with real integrations.
- **Container (L2):** one box per deployable/runnable thing - web app, API service, worker, database, cache, queue. Find these in `docker-compose.yml`, K8s manifests, `package.json` workspaces, or top-level service directories.
- **Component (L3):** zoom into one container and show its internal building blocks - controllers, services, repositories, gateways. Derive from folder/module structure.
  **Template:** `templates/component-diagram.mmd`
  C4 Level 3 component diagram zooming into a single container's internal modules and their dependencies.
- **Code (L4):** the implementation of a single component. Almost never worth drawing by hand; if needed, use a class diagram (below) generated from the source.

Render C4 with Mermaid's `C4Context` / `C4Container` / `C4Component` blocks, or with C4-PlantUML (`!include <C4/C4_Container>`). Mermaid C4 support is newer and less flexible; PlantUML's C4 macros are more mature for complex diagrams.

---

## Step 3: Generate Diagram

### Mermaid (default - renders in GitHub, VS Code, most markdown viewers)

Mermaid is the safe default: GitHub renders it inline, no toolchain needed. Below are the diagram kinds you will reach for most.

**Flowchart** (`system`, `data-flow`, `dependency`):
```mermaid
graph TB
    subgraph Frontend["Frontend (React)"]
        UI[Web App<br/>React + Next.js]
        Mobile[Mobile App<br/>React Native]
    end

    subgraph Backend["Backend Services"]
        API[API Gateway<br/>Express]
        Auth[Auth Service<br/>JWT + OAuth]
        Core[Core Service<br/>Business Logic]
        Worker[Background Worker<br/>Bull Queue]
    end

    subgraph Data["Data Layer"]
        DB[(PostgreSQL<br/>Primary DB)]
        Cache[(Redis<br/>Cache + Sessions)]
        Search[(Elasticsearch<br/>Full-text Search)]
        S3[S3<br/>File Storage]
    end

    subgraph External["External Services"]
        Stripe[Stripe<br/>Payments]
        SendGrid[SendGrid<br/>Email]
    end

    UI -->|REST/GraphQL| API
    Mobile -->|REST| API
    API --> Auth
    API --> Core
    Core --> DB
    Core --> Cache
    Core --> Search
    Core --> S3
    Core -->|publish| Worker
    Worker -->|consume| Core
    Worker --> SendGrid
    Core --> Stripe
```

**Sequence** (`sequence`, request lifecycles, integration flows):
```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant API as API Gateway
    participant Svc as Service
    participant DB as Database
    Client->>API: POST /orders (JWT)
    API->>Svc: createOrder(dto)
    alt validation fails
        Svc-->>Client: 422 Unprocessable
    else ok
        Svc->>DB: INSERT order
        DB-->>Svc: order id
        Svc-->>Client: 201 Created
    end
```
**Template:** `templates/sequence-diagram.mmd`
Annotated request-lifecycle sequence with auth, happy path, an `alt` error branch, and an async post-response step.

**Entity Relationship** (`er`, schema from ORM/migrations):
```mermaid
erDiagram
    USER ||--o{ ORDER : places
    ORDER ||--|{ ORDER_ITEM : contains
    USER { uuid id PK
           string email UK }
    ORDER { uuid id PK
            uuid user_id FK }
```
**Template:** `templates/er-diagram.mmd`
Full ER diagram with crow's-foot cardinality, PK/FK/UK markers, enums, money-as-integer, and soft-delete columns.

**Class** (`class`, domain models, OOP relationships):
```mermaid
classDiagram
    class Repository~T~ {
        <<interface>>
        +findById(id) T
        +save(entity) void
    }
    class UserRepository {
        +findByEmail(email) User
    }
    Repository <|.. UserRepository
    UserRepository --> User : manages
```

**State** (`state`, lifecycle/status machines):
```mermaid
stateDiagram-v2
    [*] --> Pending
    Pending --> Paid : payment succeeds
    Pending --> Cancelled : timeout
    Paid --> Shipped : fulfilment
    Shipped --> [*]
```

**C4 (Context/Container/Component)** - see The C4 Model section. Example container level:
```mermaid
C4Container
    title Containers for the Platform
    Person(user, "User")
    System_Boundary(c, "Platform") {
        Container(web, "Web App", "Next.js", "UI")
        Container(api, "API", "Express", "REST")
        ContainerDb(db, "Database", "PostgreSQL", "Data")
    }
    Rel(user, web, "Uses", "HTTPS")
    Rel(web, api, "Calls", "JSON/HTTPS")
    Rel(api, db, "Reads/writes", "SQL")
```

### PlantUML

Use PlantUML when you need mature C4 macros, sprites/icons, or complex layouts Mermaid can't express. Requires a PlantUML renderer (server or local jar).
```plantuml
@startuml
!include <C4/C4_Container>
System_Boundary(app, "Application") {
  Container(web, "Web App", "React", "User interface")
  Container(api, "API", "Express", "REST API")
  ContainerDb(db, "Database", "PostgreSQL", "Primary data store")
}
Rel(web, api, "REST/JSON")
Rel(api, db, "SQL/TCP")
@enduml
```

### D2

D2 (Terrastruct) produces clean auto-laid-out diagrams and is great for large systems, but requires the `d2` CLI to render.
```d2
frontend: Frontend {
  web: Web App
  mobile: Mobile App
}
backend: Backend {
  api: API Gateway
  auth: Auth Service
}
data: Data {
  db: PostgreSQL
  cache: Redis
}
frontend.web -> backend.api: REST
backend.api -> data.db: SQL
```

### Guidelines for readable diagrams
- Maximum 15-20 nodes per diagram (split into sub-diagrams if larger)
- Use subgraphs/groups for logical boundaries
- Use meaningful short labels with technology in a secondary line
- Include edge labels for non-obvious connections (protocol, data type)
- Use consistent direction: TB for systems, LR for sequences/flows
- Color-code by concern: blue=frontend, green=backend, orange=data, gray=external
- Add a legend if color-coding or symbols are used
- For large codebases, generate multiple focused diagrams rather than one massive one (one concern per diagram)

### Embedding diagrams in docs
- **GitHub / GitLab:** fenced ` ```mermaid ` blocks render automatically in `.md` files - no setup. Prefer this for repo docs.
- **README:** embed the most important diagram (usually system or C4 Container) near the top.
- **Static docs sites:** Docusaurus, MkDocs (Material), and VitePress all have Mermaid plugins. PlantUML/D2 may need a render step.
- **Pre-rendered images:** when targeting viewers without Mermaid support, render once with `npx mmdc -i diagram.mmd -o diagram.svg` and commit the source `.mmd` next to the `.svg` so it stays editable.
- Keep the diagram source in the doc, not a sidecar binary, so it diffs in review.

### Step 4: Write Output
- Default: create `docs/architecture/<type>.md` with embedded diagram
- Include a brief text description above the diagram explaining what it shows
- Add diagram metadata so readers know how fresh it is:
  ```markdown
  > Generated from codebase analysis on YYYY-MM-DD
  > Scope: <directory or full project>
  > Commit: <short sha> | Nodes: N | Connections: N
  ```
- If updating an existing diagram, show what changed

### Step 5: Report
```
## Architecture Diagram Generated

### Type: <diagram-type>
### Format: <mermaid|plantuml|d2>
### Output: docs/architecture/<type>.md

### Diagram Contents
| Metric | Count |
|---|---|
| Nodes | N |
| Connections | N |
| Subgroups | N |
| Depth | N levels |

### Insights Discovered
- Circular dependency: A -> B -> C -> A (should be broken)
- High fan-in: Module X has N dependents (stable core module)
- High fan-out: Module Y depends on N modules (potential god module)
- Orphan modules: N files with no dependents (possibly dead code)
- Missing error boundary: N routes without error handling layer

### Viewing Options
| Viewer | How |
|---|---|
| GitHub | Renders automatically in .md files |
| VS Code | Markdown Preview or Mermaid extension |
| Online | Paste into mermaid.live / plantuml.com |
| PDF/SVG | Use `npx mmdc -i diagram.mmd -o diagram.svg` |

### Follow-up
- Run `/genskills:dead-code` to investigate orphan modules
- Run `/genskills:refactor` to address high-coupling modules
- Run `/genskills:readme-gen` to embed diagram in project README
```

---

## Configuration
Check `${CLAUDE_SKILL_DIR}/_config.json` for user preferences (this skill reads the file; it does not create it):
- `format`: "mermaid" | "plantuml" | "d2" - diagram format (default: "mermaid")
- `outputDir`: string - output directory (default: "docs/architecture")
- `maxNodes`: number - max nodes before splitting diagram (default: 20)
- `includeTests`: boolean - include test files in dependency graphs (default: false)
- `includeTypes`: boolean - include type-only imports in dependency graphs (default: false)
- `theme`: "default" | "dark" | "forest" | "neutral" - Mermaid theme (default: "default")
- `direction`: "TB" | "LR" | "BT" | "RL" - graph direction (default: auto per type)
- `c4Level`: "context" | "container" | "component" - default C4 zoom level for `c4` type (default: "container")
- `embedInReadme`: boolean - also embed the primary diagram in README.md (default: false)
- `stampMetadata`: boolean - include generated-on date and commit sha above diagrams (default: true)

Example `_config.json`:
```json
{
  "format": "mermaid",
  "outputDir": "docs/architecture",
  "maxNodes": 20,
  "includeTests": false,
  "includeTypes": false,
  "theme": "default",
  "direction": "TB",
  "c4Level": "container",
  "embedInReadme": false,
  "stampMetadata": true
}
```
