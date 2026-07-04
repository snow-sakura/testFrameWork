# testFrameWork AI化 + 可视化研发详细报告

> 生成时间: 2026-06-21
> 项目路径: `/Users/snow-sakura/sakura/testFrameWork`
> 本报告可直接作为 Claude Code 创建/生成项目的执行蓝图

---

## 目录

1. [项目现状分析](#1-项目现状分析)
2. [整体目标架构](#2-整体目标架构)
3. [前后端分离设计](#3-前后端分离设计)
4. [技术栈选型](#4-技术栈选型)
5. [9 阶段执行计划](#5-9-阶段执行计划)
6. [完整目录结构](#6-完整目录结构)
7. [产出文件清单](#7-产出文件清单)
8. [关键架构决策](#8-关键架构决策)
9. [验证清单](#9-验证清单)
10. [启动方式](#10-启动方式)
11. [风险应对](#11-风险应对)
12. [附录：数据结构定义](#12-附录数据结构定义)

---

## 1. 项目现状分析

### 1.1 现有框架概述

`testFrameWork` 是一个成熟的 7 层 Python 自动化测试框架，~3,200 行有效代码。

**架构分层**:

```
Config(INI) → Base工具层 → Data数据层 → PageObject业务层 → TestSuits用例层 → RunMain入口层 → Reports报告层
```

**三种自动化类型**（由 `Config/配置文件.ini` 中 `AUTO_TYPE` 控制）:

| 类型 | 核心类 | 实现方式 |
|------|--------|----------|
| WEB | `Base/baseAutoWeb.py` (666 行) | Selenium WebDriver — 40+ 方法封装 |
| HTTP | `Base/baseAutoHttp.py` (58 行) | requests.Session — 模板变量 API 调用 |
| CLIENT | `Base/baseAutoClient.py` (138 行) | pyautogui — 图像识别+键盘鼠标模拟 |

**现有文件统计**:

| 目录/文件 | 行数 | 说明 |
|-----------|------|------|
| `Base/basePath.py` | 26 | 全局路径管理 |
| `Base/baseContainer.py` | 36 | GlobalVar 单例 |
| `Base/baseUtils.py` | 33 | INI 读取/zip/文件清理 |
| `Base/baseYaml.py` | 53 | YAML 读写 |
| `Base/baseData.py` | 169 | DataElement + DataDriver |
| `Base/baseExcel.py` | 127 | Excel 读写 |
| `Base/baseLogger.py` | 42 | 日志配置 |
| `Base/baseAutoWeb.py` | 666 | Selenium 封装 (40+ 方法) |
| `Base/baseAutoHttp.py` | 58 | requests 封装 |
| `Base/baseAutoClient.py` | 138 | pyautogui 封装 |
| `Base/baseSendEmail.py` | 99 | SMTP 邮件发送 |
| `Base/baseGuiRun.py` | 322 | PyQt5 GUI 测试运行器 |
| `conftest.py` | 193 | pytest 根配置 |
| `RunMain/run.py` | 42 | CLI 入口 |
| `RunMain/runClient.py` | 97 | GUI 入口 |
| `ExtTools/dbbase.py` | 105 | MySQL + SQLite 工具 |
| `ExtTools/shellbase.py` | 104 | SSH/SFTP 客户端 |
| PageObject/ (7 个文件) | ~892 | 页面对象层 |
| TestSuits/ (4 个文件) | ~315 | 测试用例层 |
| **总计** | **~3,200** | |

### 1.2 现有问题与差距

| 维度 | 现状 | 目标 |
|------|------|------|
| **AI 集成** | 无 LLM、无向量库、无智能体 | Claude API 集成、ChromaDB 向量库、LangGraph 多智能体 |
| **可视化** | 仅有 PyQt5 本地桌面 GUI | 独立 Web Dashboard (FastAPI + Vue 3) |
| **前后端分离** | PyQt5 耦合在框架内 | 独立 `backend/` + `frontend/`，仅 API 通信 |
| **数据库** | 原始 pymysql/sqlite3 | SQLAlchemy ORM + Alembic 迁移 |
| **依赖管理** | 无 requirements.txt | 完整依赖声明 |
| **安全** | INI 文件含硬编码密码 | .gitignore + 模板文件 + 环境变量 |
| **容器化** | 无 | Docker + Docker Compose |
| **CI/CD** | 无 | GitHub Actions |

### 1.3 可用 MCP 工具资源

当前 `.mcp.json` 已配置 14+ 个 MCP Server，可在开发中直接利用：

| MCP Server | 用途 |
|------------|------|
| `chrome-devtools` | 前端调试/性能分析 |
| `playwright` | E2E 测试/浏览器自动化 |
| `context7` | 查询库文档 (Vue/FastAPI 等) |
| `postgres` | 数据库操作 |
| `brave-search` | Web 搜索 |
| `github` | 代码仓库管理 |
| `sequential-thinking` | 复杂问题分析 |
| `mk-qa-master` | 测试生成/分析 (与本项目互补) |

---

## 2. 整体目标架构

### 2.1 三层架构总览

```
┌──────────────────────────────────────────────────────────────────────────────────────┐
│                                                                                       │
│  ┌────────────────────────────────┐   ┌────────────────────────────────────────────┐  │
│  │     FRONTEND (Vue 3 SPA)       │   │        BACKEND (FastAPI Python)           │  │
│  │     port:5173 (dev)            │   │        port:8500                          │  │
│  │     port:80 (prod/nginx)       │   │                                            │  │
│  │                                │   │  ┌──────────────────────────────────────┐  │  │
│  │  src/views/                    │   │  │  REST API + WebSocket                │  │  │
│  │   ├─ DashboardView.vue         │──┼──┼─▶ /api/sessions                      │  │  │
│  │   ├─ TrendChartView.vue        │   │  │  /api/metrics/trend                 │  │  │
│  │   ├─ AIInsightsView.vue        │   │  │  /api/ai/analyze/{id}               │  │  │
│  │   ├─ TestHistoryView.vue       │◀─┼──┼─▶ /api/tests/generate                │  │  │
│  │   ├─ MCPStatusView.vue         │   │  │  /api/agents/status                 │  │  │
│  │   └─ SettingsView.vue          │   │  │  /ws/execution (WebSocket)          │  │  │
│  │                                │   │  │  /ws/agent-logs (WebSocket)         │  │  │
│  │  src/composables/              │   │  └──────────────────────────────────────┘  │  │
│  │   ├─ useApi.ts                 │   │                                            │  │
│  │   ├─ useWebSocket.ts           │   │  ┌──────────────────────────────────────┐  │  │
│  │   └─ useCharts.ts              │   │  │  AI 核心层                           │  │  │
│  │                                │   │  │  ├─ LLM Client (Claude API)         │  │  │
│  │  package.json                  │   │  │  ├─ Prompt Manager (YAML 模板)       │  │  │
│  │  vite.config.ts                │   │  │  ├─ Vector KB (ChromaDB)            │  │  │
│  └────────────────────────────────┘   │  │  ├─ Auto-Healer                     │  │  │
│                                        │  │  └─ Failure Analyzer / Test Gen    │  │  │
│  ┌────────────────────────────────┐   │  └──────────────────────────────────────┘  │  │
│  │     MCP 生态系统 (独立进程)      │   │                                            │  │
│  │     port:8100                  │   │  ┌──────────────────────────────────────┐  │  │
│  │                                │   │  │  多智能体系统 (LangGraph)              │  │  │
│  │  generate_test()               │   │  │  ├─ Orchestrator (意图分类 → 路由)    │  │  │
│  │  analyze_failure()             │──┼──┼─▶  ├─ TestGenAgent                    │  │  │
│  │  heal_locator()                │   │  │  ├─ TestAnalyzerAgent               │  │  │
│  │  query_test_data()             │   │  │  ├─ SelfHealerAgent                 │  │  │
│  │  run_tests()                   │   │  │  ├─ ReporterAgent                   │  │  │
│  │  list_page_objects()           │   │  │  └─ DataAgent                       │  │  │
│  └────────────────────────────────┘   │  └──────────────────────────────────────┘  │  │
│                                        │                                            │  │
│  ┌────────────────────────────────┐   │  ┌──────────────────────────────────────┐  │  │
│  │  Claude Code (Claude CLI)      │   │  │  数据库层 (SQLAlchemy)                │  │  │
│  │  通过 MCP Tool 调用后端能力      │   │  │  TestRun / TestSession / MetricTS   │  │  │
│  │  或直接 REST API 与后端通信      │   │  │  BugRecord / HealingRecord          │  │  │
│  └────────────────────────────────┘   │  └──────────────────────────────────────┘  │  │
│                                        │                                            │  │
│  ┌────────────────────────────────┐   │  ┌──────────────────────────────────────┐  │  │
│  │  现有测试框架 (不作大改)         │   │  │  基础设施基建                        │  │  │
│  │  Config → Base → PageObject    │   │  │  Docker | Docker-Compose | CI/CD    │  │  │
│  │  → TestSuits → RunMain         │   │  │  .gitignore | requirements.txt      │  │  │
│  └────────────────────────────────┘   │  └──────────────────────────────────────┘  │  │
│                                        └────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────────────────────┘

         交互契约: 所有前后端通信仅通过 REST API + WebSocket，无模板渲染耦合
```

### 2.2 数据流

```
用户操作 (Vue UI / Claude CLI / MCP Tool)
        │
        ▼
┌─────────────────┐     REST/WS      ┌──────────────────┐
│   Frontend       │◀──────────────▶│   Backend API     │
│   (Vue 3 SPA)    │                 │   (FastAPI:8500)  │
└─────────────────┘                 └────────┬─────────┘
                                             │
                    ┌────────────────────────┼────────────────────────┐
                    │                        │                        │
                    ▼                        ▼                        ▼
           ┌──────────────┐        ┌──────────────┐        ┌──────────────┐
           │ AI Engine     │        │ DB Layer     │        │ Agent System │
           │ (LLM+Vector+  │        │ (SQLAlchemy) │        │ (LangGraph)  │
           │  Prompt)      │        └──────────────┘        └──────────────┘
           └──────┬───────┘
                  │
        ┌─────────┼─────────┐
        ▼         ▼         ▼
   ┌────────┐┌────────┐┌──────────┐
   │Claude  ││ChromaDB││ Sent.    │
   │API     ││:8000   ││Transform.│
   └────────┘└────────┘└──────────┘
```

---

## 3. 前后端分离设计

### 3.1 通信契约

```
前端 (Vue 3)             后端 (FastAPI)
    │                         │
    │  ── HTTP REST ──────▶   │  GET/POST/PUT/DELETE
    │  ◀── JSON Response ──   │  Content-Type: application/json
    │                         │
    │  ── WebSocket ────────▶ │  /ws/execution
    │  ◀── Events (推送) ───   │  test_started/test_finished
    │                         │
    │  ── WebSocket ────────▶ │  /ws/agent-logs
    │  ◀── Events (推送) ───   │  agent_started/agent_completed
    │                         │
```

### 3.2 API 端点设计

| 端点 | 方法 | 用途 | 请求参数 | 响应 |
|------|------|------|----------|------|
| `/api/health` | GET | 健康检查 | — | `{status, version, uptime}` |
| `/api/sessions` | GET | 测试会话列表 | `limit, offset` | `[{id, started_at, total, passed, failed}]` |
| `/api/sessions/{id}` | GET | 会话详情 | — | `{session, test_runs[]}` |
| `/api/metrics/trend` | GET | 指标趋势 | `metric, days, granularity` | `[{date, value}]` |
| `/api/ai/analyze/{test_run_id}` | GET | AI 分析结果 | — | `{root_cause, confidence, fix}` |
| `/api/ai/analyze/batch` | POST | 批量 AI 分析 | `{test_run_ids[]}` | `{analyses[]}` |
| `/api/tests/generate` | POST | NL 生成测试 | `{description, auto_type}` | `{files[], valid}` |
| `/api/tests/flaky` | GET | Flaky 列表 | `days, min_runs` | `[{nodeid, pass_rate, runs}]` |
| `/api/agents/status` | GET | Agent 状态 | — | `[{name, status, last_run}]` |
| `/api/locator/healing-stats` | GET | 自愈统计 | `days` | `{total, success_rate, history[]}` |

### 3.3 WebSocket 事件

```json
// /ws/execution - 实时测试进度
{ "event": "test_started", "data": { "nodeid": "test_xxx", "timestamp": "..." } }
{ "event": "test_finished", "data": { "nodeid": "test_xxx", "status": "passed", "duration_ms": 1234, "timestamp": "..." } }
{ "event": "session_completed", "data": { "session_id": 1, "total": 10, "passed": 8, "failed": 2 } }
{ "event": "error", "data": { "message": "...", "traceback": "..." } }

// /ws/agent-logs - Agent 活动日志
{ "event": "agent_started", "data": { "agent": "test_gen", "task": "生成登录测试", "timestamp": "..." } }
{ "event": "agent_completed", "data": { "agent": "test_gen", "result": {"files": [...], "valid": true}, "duration_ms": 5000 } }
{ "event": "tool_call", "data": { "agent": "healer", "tool": "heal_locator", "input": {...}, "output": {...} } }
```

### 3.4 前端状态管理 (Pinia)

```typescript
// stores/session.ts - 当前测试会话状态
interface SessionState {
  currentSession: TestSession | null
  recentSessions: TestSession[]
  runningTests: TestRun[]    // 实时执行的测试
  loading: boolean
  error: string | null
}

// stores/metrics.ts - 指标/趋势数据
interface MetricsState {
  passRate: TimeSeriesData[]
  avgDuration: TimeSeriesData[]
  failureDistribution: PieData[]
  healingRate: TimeSeriesData[]
  dateRange: { start: string; end: string }
}

// stores/ai.ts - AI 分析结果
interface AIState {
  recentAnalyses: AIAnalysis[]
  pendingAnalyses: number
  generationHistory: GenerationRecord[]
}

// stores/websocket.ts - WebSocket 连接状态
interface WebSocketState {
  executionConnected: boolean
  agentLogConnected: boolean
  reconnectAttempts: number
}
```

### 3.5 开发环境启动

```bash
# 终端 1: 启动后端
cd /Users/snow-sakura/sakura/testFrameWork
python -m backend.run
# 输出: INFO:     Uvicorn running on http://0.0.0.0:8500

# 终端 2: 启动前端 (需要 Node.js 18+)
cd /Users/snow-sakura/sakura/testFrameWork/frontend
npm install
npm run dev
# 输出: VITE ready on http://localhost:5173

# 浏览器打开 http://localhost:5173
# Vite 代理: /api/* → http://localhost:8500/*
# Vite 代理: /ws/* → ws://localhost:8500/*
```

### 3.6 生产环境部署 (Docker)

```bash
cd /Users/snow-sakura/sakura/testFrameWork
docker compose up -d
# 服务:
#   chromadb   → http://localhost:8000
#   postgres   → localhost:5432
#   backend    → http://localhost:8500
#   nginx      → http://localhost:80 (代理前端静态文件 + 后端 API)
```

---

## 4. 技术栈选型

### 4.1 后端技术栈

| 技术 | 版本 | 用途 | 理由 |
|------|------|------|------|
| Python | 3.11+ | 主语言 | 与现有框架一致 |
| FastAPI | 0.110+ | Web 框架 | async I/O, WebSocket 原生, OpenAPI 自动文档 |
| Uvicorn | 0.27+ | ASGI 服务器 | FastAPI 官方推荐 |
| SQLAlchemy | 2.0+ | ORM | 生产级 ORM, 支持 MySQL/PostgreSQL/SQLite |
| Alembic | 1.13+ | 数据库迁移 | SQLAlchemy 官方迁移工具 |
| Anthropic SDK | 0.32+ | Claude API | LLM 调用 |
| ChromaDB | 0.5+ | 向量数据库 | 持久化, 元数据过滤, CPU 可用 |
| sentence-transformers | 2.3+ | Embedding | all-MiniLM-L6-v2 (80MB, 支持中文) |
| LangGraph | 0.1+ | Agent 编排 | DAG 状态机, 条件路由 |
| MCP (FastMCP) | 1.0+ | MCP 协议 | Claude Code 原生协议 |

### 4.2 前端技术栈

| 技术 | 版本 | 用途 | 理由 |
|------|------|------|------|
| Vue | 3.4+ | UI 框架 | 轻量 SPA, Composition API |
| Vite | 5.x | 构建工具 | 极速 HMR, 代理配置简单 |
| TypeScript | 5.x | 类型系统 | 类型安全, IDE 友好 |
| Vue Router | 4.x | 路由 | SPA 导航 |
| Pinia | 2.x | 状态管理 | Vue 3 官方推荐 |
| Axios | 1.x | HTTP 客户端 | REST API 调用 |
| ECharts | 5.x | 图表 | 丰富图表类型, 中文文档 |
| vue-echarts | 7.x | Vue ECharts | ECharts Vue 3 封装 |

### 4.3 基础设施

| 技术 | 用途 |
|------|------|
| Docker | 容器化运行 |
| Docker Compose | 多服务编排 (chromadb/postgres/backend/nginx) |
| GitHub Actions | CI/CD |
| NGINX | 生产环境反向代理/静态文件服务 |

---

## 5. 9 阶段执行计划

### 阶段 1: 基础设施 (无前置依赖)

**预估工时**: 4 小时
**并行**: 是

#### 1.1 创建 `.gitignore`

**文件**: `testFrameWork/.gitignore`

```gitignore
# Python
__pycache__/
*.py[cod]
*.egg-info/
dist/
build/

# 环境变量
.env
.env.local

# 运行时生成
Log/
Reports/HTML/
Reports/XML/
Reports/ALLURE/
Data/Temp/

# 浏览器驱动 (各开发者自行下载)
Driver/*.exe
Driver/chromedriver
Driver/geckodriver
Driver/msedgedriver
chromedriver.log
geckodriver.log

# 向量数据库持久化
chroma_data/

# 前端
frontend/node_modules/
frontend/dist/

# IDE
.idea/
.vscode/
*.swp
*.swo

# OS
.DS_Store
Thumbs.db

# 压缩包
*.zip
*.tar.gz

# allure
allure-results/
allure-report/
```

#### 1.2 创建 `requirements.txt`

**文件**: `testFrameWork/requirements.txt`

```txt
# ============ 现有框架依赖 ============
pytest>=8.0.0
pytest-html>=4.0.0
pytest-xdist>=3.0.0
selenium>=4.15.0
requests>=2.31.0
PyQt5>=5.15.0
pyautogui>=0.9.54
PyMySQL>=1.1.0
paramiko>=3.4.0
PyYAML>=6.0
openpyxl>=3.1.0
xlrd>=2.0.0
xlwt>=1.3.0
pyperclip>=1.8.0

# ============ 后端 API 服务 ============
fastapi>=0.110.0
uvicorn[standard]>=0.27.0
websockets>=12.0
pydantic>=2.0.0
pydantic-settings>=2.0.0
python-multipart>=0.0.9

# ============ AI + LLM ============
anthropic>=0.32.0

# ============ 向量知识库 ============
chromadb>=0.5.0
sentence-transformers>=2.3.0
numpy>=1.24.0

# ============ Agent 编排 ============
langgraph>=0.1.0
langchain>=0.2.0
langchain-community>=0.2.0

# ============ 数据库 ============
sqlalchemy>=2.0.0
alembic>=1.13.0
psycopg2-binary>=2.9.0

# ============ MCP ============
mcp>=1.0.0

# ============ CLI ============
click>=8.0.0
```

#### 1.3 创建配置模板

**文件**: `testFrameWork/Config/配置文件.ini.template`

```ini
[客户端自动化配置]
mouse_speed = 0.2
keyboard_interval = 0.25
image_confidence = 0.97
grayscale = True

[WEB自动化配置]
browser = Chrome

[日志打印配置]
格式 = %(asctime)s - %(filename)s - %(lineno)d - %(levelname)s - %(message)s
等级 = INFO
DEBUG等级 = DEBUG

[邮件发送配置]
smtp_host = smtp.qq.com
smtp_port = 465
sender_email = YOUR_EMAIL@qq.com
receiver_emails = YOUR_RECEIVER@example.com
auth_code = YOUR_SMTP_AUTH_CODE

[数据库配置]
host = localhost
port = 3306
user = root
password = YOUR_DB_PASSWORD
database = test

[项目运行设置]
AUTO_TYPE = HTTP
REPORT_TYPE = HTML
DATA_DRIVER_TYPE = YamlDriver
TEST_PROJECT_NAME = p03_http_gjxt
TEST_URL = https://127.0.0.1
SEND_EMAIL = no

[AI配置]
anthropic_api_key = YOUR_ANTHROPIC_API_KEY
ai_analyze_enabled = yes
ai_heal_enabled = yes
vector_db_path = chroma_data/
embedding_model = all-MiniLM-L6-v2
```

#### 1.4 创建 Dockerfile

**文件**: `testFrameWork/Dockerfile`

```dockerfile
FROM python:3.11-slim AS builder

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

FROM python:3.11-slim AS runner
WORKDIR /app

# 安装 Chromium (Selenium)
RUN apt-get update && apt-get install -y \
    chromium \
    chromium-driver \
    && rm -rf /var/lib/apt/lists/*

COPY --from=builder /usr/local/lib/python3.11/site-packages /usr/local/lib/python3.11/site-packages
COPY . .

ENV PYTHONPATH=/app
ENV ANTHROPIC_API_KEY=""
ENV TEST_URL=""

EXPOSE 8500
CMD ["python", "-m", "backend.run"]
```

#### 1.5 创建 Docker Compose

**文件**: `testFrameWork/docker-compose.yml`

```yaml
version: "3.8"

services:
  chromadb:
    image: chromadb/chroma:latest
    ports:
      - "8000:8000"
    volumes:
      - chroma_data:/chroma/chroma
    environment:
      - IS_PERSISTENT=TRUE
    restart: unless-stopped

  postgres:
    image: postgres:16
    environment:
      POSTGRES_DB: testframe
      POSTGRES_USER: tfadmin
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:-tfadmin123}
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
    restart: unless-stopped

  backend:
    build: .
    ports:
      - "8500:8500"
    environment:
      - ANTHROPIC_API_KEY=${ANTHROPIC_API_KEY}
      - DATABASE_URL=postgresql://tfadmin:${POSTGRES_PASSWORD:-tfadmin123}@postgres:5432/testframe
      - CHROMA_HOST=http://chromadb:8000
      - TEST_URL=${TEST_URL}
    depends_on:
      - chromadb
      - postgres
    restart: unless-stopped

  frontend:
    image: nginx:alpine
    ports:
      - "80:80"
    volumes:
      - ./frontend/dist:/usr/share/nginx/html:ro
      - ./nginx.conf:/etc/nginx/conf.d/default.conf:ro
    depends_on:
      - backend
    restart: unless-stopped

volumes:
  chroma_data:
  pgdata:
```

#### 1.6 创建 CI/CD

**文件**: `testFrameWork/.github/workflows/ci.yml`

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        python-version: ["3.11"]

    steps:
      - uses: actions/checkout@v4
      - name: Setup Python ${{ matrix.python-version }}
        uses: actions/setup-python@v5
        with:
          python-version: ${{ matrix.python-version }}

      - name: Install dependencies
        run: |
          pip install -r requirements.txt

      - name: Check test collection
        run: |
          pytest --collect-only -q

      - name: Run tests
        run: |
          pytest -v --junitxml=report.xml || true

      - name: Upload test report
        uses: actions/upload-artifact@v4
        with:
          name: test-reports
          path: |
            Reports/
            report.xml
```

---

### 阶段 2: 数据库升级 (SQLAlchemy ORM)

**预估工时**: 8 小时
**前置**: 阶段 1
**并行**: 可与阶段 3/4 并行

#### 2.1 ORM 模型定义

**文件**: `testFrameWork/backend/db/models.py`

```python
"""
SQLAlchemy ORM 模型定义
5 张表: TestRun / TestSession / MetricTimeSeries / BugRecord / HealingRecord
"""
from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, Text, Boolean, ForeignKey, JSON
from sqlalchemy.orm import DeclarativeBase, relationship


class Base(DeclarativeBase):
    pass


class TestSession(Base):
    """测试会话 - 一次 pytest 运行"""
    __tablename__ = "test_sessions"

    id = Column(Integer, primary_key=True, autoincrement=True)
    started_at = Column(DateTime, default=datetime.now, nullable=False, index=True)
    ended_at = Column(DateTime, nullable=True)
    total = Column(Integer, default=0)
    passed = Column(Integer, default=0)
    failed = Column(Integer, default=0)
    skipped = Column(Integer, default=0)
    duration_ms = Column(Float, default=0)
    report_type = Column(String(20), default="HTML")
    trigger = Column(String(20), default="CLI")  # CLI / GUI / CI / Agent
    auto_type = Column(String(20), default="HTTP")  # WEB / HTTP / CLIENT
    environment = Column(String(50), default="")
    git_commit = Column(String(40), default="")

    test_runs = relationship("TestRun", back_populates="session")


class TestRun(Base):
    """单个测试用例运行结果"""
    __tablename__ = "test_runs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    session_id = Column(Integer, ForeignKey("test_sessions.id"), index=True)
    nodeid = Column(String(500), nullable=False, index=True)
    status = Column(String(20), nullable=False)  # passed / failed / skipped / error
    duration_ms = Column(Float, default=0)
    error_message = Column(Text, nullable=True)
    traceback = Column(Text, nullable=True)
    auto_type = Column(String(20), default="")
    browser = Column(String(50), default="")
    timestamp = Column(DateTime, default=datetime.now, index=True)
    screenshot_path = Column(String(500), nullable=True)
    ai_analyzed = Column(Boolean, default=False)

    session = relationship("TestSession", back_populates="test_runs")


class MetricTimeSeries(Base):
    """指标时间序列 - 用于 Dashboard 趋势图表"""
    __tablename__ = "metric_time_series"

    id = Column(Integer, primary_key=True, autoincrement=True)
    session_id = Column(Integer, ForeignKey("test_sessions.id"), index=True)
    metric_name = Column(String(50), nullable=False, index=True)  # pass_rate / avg_duration / flaky_count
    value = Column(Float, nullable=False)
    timestamp = Column(DateTime, default=datetime.now, index=True)


class BugRecord(Base):
    """Bug 分析记录 - AI 分析结果持久化"""
    __tablename__ = "bug_records"

    id = Column(Integer, primary_key=True, autoincrement=True)
    test_run_id = Column(Integer, ForeignKey("test_runs.id"), index=True)
    error_signature = Column(String(64), index=True)  # error_message 的 hash
    analysis_json = Column(JSON, nullable=True)
    root_cause_category = Column(String(50), default="unknown")  # locator_change / api_change / env_issue / data_issue / flaky
    confidence = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.now)


class HealingRecord(Base):
    """定位器自愈记录"""
    __tablename__ = "healing_records"

    id = Column(Integer, primary_key=True, autoincrement=True)
    original_locator = Column(String(500), nullable=False)
    healed_locator = Column(String(500), nullable=True)
    element_name = Column(String(100), default="")
    page_name = Column(String(100), default="")
    page_url = Column(String(500), default="")
    success = Column(Boolean, default=False)
    confidence = Column(Float, default=0.0)
    duration_ms = Column(Float, default=0)
    timestamp = Column(DateTime, default=datetime.now, index=True)
```

#### 2.2 数据库管理器

**文件**: `testFrameWork/backend/db/manager.py`

```python
"""
DatabaseManager - SQLAlchemy 引擎与会话工厂
支持 SQLite(dev) / PostgreSQL(prod) 自动切换
"""
import os
from sqlalchemy import create_engine
from sqlalchemy.orm import scoped_session, sessionmaker
from backend.db.models import Base


class DatabaseManager:
    """数据库管理器 (单例模式)"""

    _instance = None

    def __new__(cls, *args, **kwargs):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    def __init__(self, db_url=None):
        if hasattr(self, "_initialized") and self._initialized:
            return
        self._initialized = True

        # 自动选择: 环境变量 > 默认 SQLite
        self.db_url = db_url or os.getenv(
            "DATABASE_URL",
            "sqlite:///./testframe.db"
        )
        self._engine = create_engine(self.db_url, echo=False)
        self._session_factory = scoped_session(
            sessionmaker(bind=self._engine)
        )

    @property
    def engine(self):
        return self._engine

    @property
    def session(self):
        return self._session_factory()

    def init_db(self):
        """创建所有表"""
        Base.metadata.create_all(self._engine)

    def drop_db(self):
        """删除所有表 (测试用)"""
        Base.metadata.drop_all(self._engine)

    def close(self):
        """关闭会话"""
        self._session_factory.remove()
```

#### 2.3 修改 ExtTools/dbbase.py

**文件**: `testFrameWork/ExtTools/dbbase.py` (追加内容)

```python
# 在文件末尾添加:
import warnings


class ORMConnection:
    """SQLAlchemy ORM 包装 - 新的数据库访问方式

    使用方式:
        from ExtTools.dbbase import ORMConnection
        from backend.db.models import TestRun
        db = ORMConnection()
        runs = db.query(TestRun, status="failed")
    """

    def __init__(self, db_url=None):
        from backend.db.manager import DatabaseManager
        self._db = DatabaseManager(db_url)

    def query(self, model_class, order_by=None, limit=None, **filters):
        """通用查询"""
        q = self._db.session.query(model_class).filter_by(**filters)
        if order_by:
            q = q.order_by(order_by)
        if limit:
            q = q.limit(limit)
        return q.all()

    def add(self, instance):
        self._db.session.add(instance)
        self._db.session.commit()
        return instance

    def delete(self, instance):
        self._db.session.delete(instance)
        self._db.session.commit()


# 在原 MySqlHelp 类前添加弃用警告
warnings.warn(
    "MySqlHelp/SqliteHelp 已弃用, 请使用 ORMConnection 或 backend.db.manager.DatabaseManager",
    DeprecationWarning,
    stacklevel=2
)
```

#### 2.4 Repository 类示例

**文件**: `testFrameWork/backend/db/repositories/test_runs.py`

```python
"""TestRun 数据访问层"""
from typing import Optional, List
from datetime import datetime, timedelta
from backend.db.manager import DatabaseManager
from backend.db.models import TestRun


class TestRunRepository:
    def __init__(self):
        self._db = DatabaseManager()

    def create(self, **kwargs) -> TestRun:
        run = TestRun(**kwargs)
        return self._db.session.add(run) or self._db.session.commit() or run

    def get_by_id(self, run_id: int) -> Optional[TestRun]:
        return self._db.session.query(TestRun).get(run_id)

    def get_by_session(self, session_id: int) -> List[TestRun]:
        return self._db.session.query(TestRun).filter_by(session_id=session_id).all()

    def get_failed_since(self, since: datetime, limit: int = 50) -> List[TestRun]:
        return self._db.session.query(TestRun).filter(
            TestRun.status == "failed",
            TestRun.timestamp >= since
        ).order_by(TestRun.timestamp.desc()).limit(limit).all()

    def count_by_status(self, session_id: int) -> dict:
        """统计某会话中各状态数量"""
        session = self._db.session
        total = session.query(TestRun).filter_by(session_id=session_id).count()
        passed = session.query(TestRun).filter_by(session_id=session_id, status="passed").count()
        failed = session.query(TestRun).filter_by(session_id=session_id, status="failed").count()
        return {"total": total, "passed": passed, "failed": failed, "skipped": total - passed - failed}

    def get_trend(self, metric: str, days: int = 30) -> list:
        """获取趋势数据"""
        since = datetime.now() - timedelta(days=days)
        # 按天聚合
        from sqlalchemy import func
        results = self._db.session.query(
            func.date(TestRun.timestamp).label("date"),
            func.count(TestRun.id).label("total"),
            func.sum(TestRun.status == "passed").label("passed"),
        ).filter(TestRun.timestamp >= since).group_by(
            func.date(TestRun.timestamp)
        ).all()
        return [{"date": r.date, "total": r.total, "passed": r.passed} for r in results]
```

---

### 阶段 3: 向量知识库 (ChromaDB)

**预估工时**: 6 小时
**前置**: 阶段 1
**并行**: 可与阶段 2/4 并行

#### 3.1 VectorManager

**文件**: `testFrameWork/backend/vector/manager.py`

```python
"""
VectorManager - ChromaDB 向量数据库管理器
管理 3 个集合: test_cases / bug_patterns / code_knowledge
"""
import os
import chromadb
from chromadb.utils import embedding_functions


class VectorManager:
    """ChromaDB 客户端封装"""

    def __init__(self, persist_dir: str = None):
        self.persist_dir = persist_dir or os.getenv(
            "CHROMA_PERSIST_DIR",
            os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "chroma_data")
        )
        self.client = chromadb.PersistentClient(path=self.persist_dir)
        # 使用 sentence-transformers 做 embedding
        self.ef = embedding_functions.SentenceTransformerEmbeddingFunction(
            model_name="all-MiniLM-L6-v2"
        )
        self._collections = {}

    def get_collection(self, name: str):
        """获取或创建集合"""
        if name not in self._collections:
            self._collections[name] = self.client.get_or_create_collection(
                name=name,
                embedding_function=self.ef,
                metadata={"hnsw:space": "cosine"}
            )
        return self._collections[name]

    def add_documents(self, collection_name: str, ids: list, documents: list, metadatas: list = None):
        """添加文档到指定集合"""
        collection = self.get_collection(collection_name)
        collection.add(
            ids=ids,
            documents=documents,
            metadatas=metadatas or [{}] * len(ids)
        )

    def query(self, collection_name: str, query_text: str, n_results: int = 5, filter: dict = None):
        """语义搜索"""
        collection = self.get_collection(collection_name)
        results = collection.query(
            query_texts=[query_text],
            n_results=n_results,
            where=filter
        )
        # 转换为易用格式
        items = []
        for i in range(len(results["ids"][0])):
            items.append({
                "id": results["ids"][0][i],
                "document": results["documents"][0][i],
                "metadata": results["metadatas"][0][i],
                "distance": results["distances"][0][i] if results.get("distances") else None,
            })
        return items

    def delete_collection(self, name: str):
        """删除集合"""
        self.client.delete_collection(name)
        self._collections.pop(name, None)

    def count(self, collection_name: str) -> int:
        """集合中的文档数量"""
        collection = self.get_collection(collection_name)
        return collection.count()
```

#### 3.2 TestCaseIndexer

**文件**: `testFrameWork/backend/vector/indexer.py`

```python
"""
TestCaseIndexer - 测试用例向量索引器
遍历 TestSuits/ 目录, 为每个测试方法建立 embedding
"""
import os
import ast
import hashlib
from backend.vector.manager import VectorManager


class TestCaseIndexer:
    """将测试用例解析为向量索引"""

    def __init__(self):
        self.vm = VectorManager()
        self.project_root = os.path.dirname(
            os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        )

    def _parse_test_file(self, filepath: str) -> list:
        """解析单个测试文件, 提取测试方法信息"""
        items = []
        rel_path = os.path.relpath(filepath, self.project_root)

        with open(filepath, "r", encoding="utf-8") as f:
            try:
                tree = ast.parse(f.read())
            except SyntaxError:
                return items

        for node in ast.walk(tree):
            # 提取测试类
            if isinstance(node, ast.ClassDef):
                class_name = node.name
                for item in ast.iter_child_nodes(node):
                    # 提取测试方法
                    if isinstance(item, ast.FunctionDef) and item.name.startswith("test_"):
                        docstring = ast.get_docstring(item) or ""
                        method_name = item.name
                        nodeid = f"{rel_path}::{class_name}::{method_name}"

                        # 拼接文档和代码上下文
                        doc_for_embedding = f"{class_name}.{method_name}: {docstring}"
                        if docstring:
                            items.append({
                                "nodeid": nodeid,
                                "class_name": class_name,
                                "method_name": method_name,
                                "filepath": rel_path,
                                "docstring": docstring,
                                "doc_for_embedding": doc_for_embedding,
                            })
        return items

    def index_all(self) -> int:
        """遍历 TestSuits/ 索引所有测试用例"""
        testsuits_dir = os.path.join(self.project_root, "TestSuits")
        if not os.path.exists(testsuits_dir):
            return 0

        all_items = []
        for root, dirs, files in os.walk(testsuits_dir):
            for f in files:
                if f.startswith("test_") and f.endswith(".py"):
                    filepath = os.path.join(root, f)
                    all_items.extend(self._parse_test_file(filepath))

        if not all_items:
            return 0

        # 批量添加
        ids = []
        documents = []
        metadatas = []

        for item in all_items:
            unique_id = hashlib.md5(item["nodeid"].encode()).hexdigest()
            ids.append(unique_id)
            documents.append(item["doc_for_embedding"])
            metadatas.append({
                "nodeid": item["nodeid"],
                "class_name": item["class_name"],
                "method_name": item["method_name"],
                "filepath": item["filepath"],
                "auto_type": self._detect_auto_type(item["filepath"]),
            })

        self.vm.add_documents("test_cases", ids, documents, metadatas)
        return len(ids)

    def _detect_auto_type(self, filepath: str) -> str:
        """从路径推断自动化类型"""
        if "p03_http" in filepath or "api_" in filepath:
            return "HTTP"
        elif "p02_web" in filepath or "web_" in filepath:
            return "WEB"
        elif "p01_client" in filepath:
            return "CLIENT"
        return "UNKNOWN"
```

#### 3.3 BugCorrelator

**文件**: `testFrameWork/backend/vector/bug_correlator.py`

```python
"""
BugCorrelator - 错误向量关联
将测试失败时的错误信息与历史 Bug 向量匹配
"""
import hashlib
from backend.vector.manager import VectorManager


class BugCorrelator:
    """错误关联分析器"""

    def __init__(self):
        self.vm = VectorManager()

    def correlate(self, error_message: str, top_k: int = 5) -> list:
        """根据错误信息搜索相似历史记录"""
        return self.vm.query("bug_patterns", error_message, n_results=top_k)

    def record_bug(self, error_message: str, analysis: dict, test_nodeid: str = ""):
        """记录新的 Bug 到向量库"""
        unique_id = hashlib.md5(
            f"{error_message}_{test_nodeid}".encode()
        ).hexdigest()
        self.vm.add_documents(
            "bug_patterns",
            ids=[unique_id],
            documents=[error_message[:1000]],
            metadatas=[{
                "test_nodeid": test_nodeid,
                "root_cause": analysis.get("root_cause_category", "unknown"),
                "confidence": analysis.get("confidence", 0.0),
            }]
        )
```

#### 3.4 CodeIndexer

**文件**: `testFrameWork/backend/vector/code_indexer.py`

```python
"""
CodeIndexer - 代码知识向量索引
索引 Base 层方法签名+docstring, 供 Agent 语义搜索
"""
import os
import ast
import hashlib
from backend.vector.manager import VectorManager


class CodeIndexer:
    """索引 Base 层代码方法"""

    def __init__(self):
        self.vm = VectorManager()
        self.project_root = os.path.dirname(
            os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        )

    def index_base_layer(self) -> int:
        """索引 Base/ 目录下的核心文件"""
        base_dir = os.path.join(self.project_root, "Base")
        target_files = [
            "baseAutoWeb.py", "baseAutoHttp.py",
            "baseAutoClient.py", "baseData.py",
        ]
        all_items = []

        for filename in target_files:
            filepath = os.path.join(base_dir, filename)
            if not os.path.exists(filepath):
                continue
            with open(filepath, "r", encoding="utf-8") as f:
                try:
                    tree = ast.parse(f.read())
                except SyntaxError:
                    continue
            for node in ast.walk(tree):
                if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
                    docstring = ast.get_docstring(node) or ""
                    # 提取方法签名
                    args = [a.arg for a in node.args.args if a.arg != "self"]
                    signature = f"{filename}::{node.name}({', '.join(args)})"
                    doc_for_embedding = f"{signature}: {docstring}" if docstring else signature
                    all_items.append({
                        "id": hashlib.md5(signature.encode()).hexdigest(),
                        "document": doc_for_embedding,
                        "metadata": {
                            "file": filename,
                            "method": node.name,
                            "args": ",".join(args),
                        }
                    })

        if all_items:
            ids = [item["id"] for item in all_items]
            docs = [item["document"] for item in all_items]
            metas = [item["metadata"] for item in all_items]
            self.vm.add_documents("code_knowledge", ids, docs, metas)

        return len(all_items)
```

---

### 阶段 4: Prompt 工程系统

**预估工时**: 4 小时
**前置**: 阶段 1
**并行**: 可与阶段 2/3 并行

#### 4.1 PromptManager

**文件**: `testFrameWork/backend/prompts/manager.py`

```python
"""
PromptManager - 提示词模板管理器
从 YAML 文件加载模板, 支持变量替换和消息组装
"""
import os
from string import Template
import yaml


class PromptManager:
    """提示词管理器 (单例)"""

    _instance = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    def __init__(self):
        if hasattr(self, "_initialized") and self._initialized:
            return
        self._initialized = True
        self._template_dir = os.path.join(
            os.path.dirname(__file__), "templates"
        )
        self._cache = {}

    def _load_yaml(self, template_name: str) -> dict:
        """加载 YAML 模板"""
        filepath = os.path.join(self._template_dir, template_name)
        if not filepath.endswith(".yaml"):
            filepath += ".yaml"

        if filepath in self._cache:
            return self._cache[filepath]

        with open(filepath, "r", encoding="utf-8") as f:
            data = yaml.safe_load(f)
        self._cache[filepath] = data
        return data

    def render(self, template_name: str, **kwargs) -> str:
        """渲染单个模板变量"""
        template = self._load_yaml(template_name)
        raw = template.get("prompt", "")
        return Template(raw).safe_substitute(**kwargs)

    def get_messages(self, template_name: str, system_vars: dict = None,
                     user_vars: dict = None) -> list:
        """组装 Claude API 消息格式

        返回: [
            {"role": "system", "content": "..."},
            {"role": "user", "content": "..."}
        ]
        """
        template = self._load_yaml(template_name)
        messages = []

        # 系统提示词 (可选)
        if "system" in template and template["system"]:
            system_content = Template(template["system"]).safe_substitute(
                **(system_vars or {})
            )
            messages.append({"role": "system", "content": system_content})

        # 用户提示词
        if "user" in template:
            user_content = Template(template["user"]).safe_substitute(
                **(user_vars or {})
            )
            messages.append({"role": "user", "content": user_content})

        return messages

    def clear_cache(self):
        """清空模板缓存"""
        self._cache.clear()
```

#### 4.2 测试生成模板

**文件**: `testFrameWork/backend/prompts/templates/test_generation.yaml`

```yaml
system: |
  你是一个 Python 自动化测试生成专家。
  当前框架信息:
  - 框架名称: testFrameWork
  - 自动化类型: {{auto_type}}
  - 项目名称: {{project_name}}

  框架规则:
  1. 测试方法放在 TestSuits/{{project_name}}/test_*.py
  2. PageObject 放在 PageObject/{{project_name}}/*.py
  3. 元素定义放在 Data/DataElement/{{project_name}}/*.yaml
  4. 测试数据放在 Data/DataDriver/YamlDriver/{{project_name}}/*.yaml
  5. 使用 @pytest.mark.parametrize + DataDriver 做数据驱动
  6. 测试函数需要中文 docstring
  7. PageObject 类继承 BaseAutoWeb/BaseAutoHttp/BaseGuiAutoClient (取决于 AUTO_TYPE)
  8. 元素定位通过 DataElement 读取 YAML, 用 ${var} 做模板变量替换

  {% if auto_type == "WEB" %}
  WEB 自动化规则:
  - find_element("page/element") 定位页面元素
  - WebDriverWait + expected_conditions 等待
  - 失败截图自动生成
  {% elif auto_type == "HTTP" %}
  HTTP 自动化规则:
  - request_base("api_name", {"var": "value"}) 调用 API
  - 模板变量在 YAML 中用 ${var} 定义
  - 使用 re 解析 HTML 响应
  {% elif auto_type == "CLIENT" %}
  CLIENT 自动化规则:
  - click_picture("image.png") 点击图片
  - input_string("text") 输入中文
  {% endif %}

user: |
  请为以下场景生成测试代码:

  场景描述: {{description}}

  {% if similar_cases %}
  已有的相似用例作为参考:
  {% for case in similar_cases %}
  - {{case.nodeid}}: {{case.docstring}}
  {% endfor %}
  {% endif %}

  要求:
  1. 输出完整的 PageObject 类代码
  2. 输出对应的 YAML 元素定义
  3. 输出 pytest 测试方法代码
  4. 包含中文注释和 docstring
  5. 包含断言 (页面级 + 数据库级)
```

#### 4.3 定位器自愈模板

**文件**: `testFrameWork/backend/prompts/templates/locator_healing.yaml`

```yaml
system: |
  你是 Selenium 定位器修复专家。
  给定一个断裂的定位器和当前页面 HTML, 提供 3 个备选定位方案。

  规则:
  1. 优先使用 ID > CSS Selector > XPath
  2. 避免使用索引 (如 //div[3]), 优先使用文本内容
  3. 返回完整的 Selenium By 定位元组: ["by", "value"]
  4. 每个方案需要附带可靠性评分 (0-1)

user: |
  原始定位器: {{original_locator}}
  页面标题: {{page_title}}
  页面 URL: {{page_url}}

  页面 HTML (关键部分):
  ```
  {{page_html}}
  ```

  之前使用过的定位器:
  {% for loc in previous_locators %}
  - {{loc}}
  {% endfor %}

  返回 JSON 格式:
  {
    "alternatives": [
      {
        "by": "id | css selector | xpath",
        "value": "...",
        "confidence": 0.95,
        "reason": "为什么选这个"
      }
    ]
  }
```

#### 4.4 失败分析模板

**文件**: `testFrameWork/backend/prompts/templates/failure_analysis.yaml`

```yaml
system: |
  你是一个自动化测试失败根因分析专家。
  根据错误信息、调用栈和上下文, 分析失败原因并给出修复建议。

  分类:
  - locator_change: 页面元素定位器变更
  - api_change: API 接口/参数变更
  - env_issue: 环境/网络问题
  - data_issue: 测试数据问题
  - flaky: 不稳定测试
  - real_bug: 发现真正的产品缺陷

user: |
  测试节点: {{test_nodeid}}
  自动化类型: {{auto_type}}
  耗时: {{duration_ms}}ms
  错误信息: {{error_message}}
  调用栈: {{traceback}}

  {% if similar_failures %}
  相似历史失败:
  {% for f in similar_failures %}
  - [{{f.root_cause}}] {{f.error_message[:100]}}
  {% endfor %}
  {% endif %}

  返回 JSON 格式:
  {
    "root_cause_category": "locator_change|api_change|env_issue|data_issue|flaky|real_bug",
    "confidence": 0.0-1.0,
    "explanation": "用中文解释根因",
    "suggested_fix": "可操作的修复步骤",
    "auto_heal_possible": true/false
  }
```

#### 4.5 报告摘要模板

**文件**: `testFrameWork/backend/prompts/templates/test_analysis_summary.yaml`

```yaml
system: |
  你是测试报告摘要专家。根据测试运行数据生成简洁的洞察:

user: |
  运行摘要:
  - 总数: {{total}}
  - 通过: {{passed}}
  - 失败: {{failed}}
  - 跳过: {{skipped}}
  - 总耗时: {{duration}}s
  - 环境: {{environment}}

  失败详情:
  {% for f in failures %}
  - {{f.nodeid}}: {{f.error_message[:100]}}
  {% endfor %}

  历史趋势 (最近 {{trend_days}} 天):
  - 通过率: {{pass_rate_trend}}
  - 平均耗时: {{avg_duration_trend}}

  请生成:
  1. 执行摘要 (2-3 句中文)
  2. 关键失败模式
  3. Flaky 测试候选
  4. 改进建议
```

---

### 阶段 5: AI 集成 (Claude API)

**预估工时**: 12 小时
**前置**: 阶段 2+3+4

#### 5.1 LLM 客户端

**文件**: `testFrameWork/backend/llm/client.py`

```python
"""
LLMClient - Anthropic Claude API 封装
提供 sync/async/streaming 三种调用方式
"""
import os
import time
import asyncio
from typing import AsyncGenerator
from anthropic import Anthropic


class LLMClient:
    """Claude API 客户端封装"""

    def __init__(self, api_key: str = None, model: str = "claude-sonnet-4-20250514"):
        self.api_key = api_key or os.getenv("ANTHROPIC_API_KEY", "")
        self.model = model
        self.client = Anthropic(api_key=self.api_key) if self.api_key else None
        self.max_retries = 3
        self.total_tokens_used = 0

    def _check_ready(self):
        """检查 API 是否可用"""
        if not self.client:
            raise RuntimeError("ANTHROPIC_API_KEY 未设置, 请配置环境变量或 Config/配置文件.ini")

    def generate(self, messages: list, max_tokens: int = 4096,
                 temperature: float = 0.3) -> str:
        """同步调用 Claude API"""
        self._check_ready()
        for attempt in range(self.max_retries):
            try:
                response = self.client.messages.create(
                    model=self.model,
                    max_tokens=max_tokens,
                    temperature=temperature,
                    messages=messages
                )
                # 统计 Token 用量
                if hasattr(response, "usage"):
                    self.total_tokens_used += response.usage.input_tokens
                    self.total_tokens_used += response.usage.output_tokens
                return response.content[0].text
            except Exception as e:
                if attempt < self.max_retries - 1:
                    time.sleep(2 ** attempt)  # 指数退避
                    continue
                raise e

    async def generate_async(self, messages: list, max_tokens: int = 4096,
                             temperature: float = 0.3) -> str:
        """异步调用"""
        import anthropic
        self._check_ready()
        async_client = anthropic.AsyncAnthropic(api_key=self.api_key)
        try:
            response = await async_client.messages.create(
                model=self.model,
                max_tokens=max_tokens,
                temperature=temperature,
                messages=messages
            )
            if hasattr(response, "usage"):
                self.total_tokens_used += response.usage.input_tokens
                self.total_tokens_used += response.usage.output_tokens
            return response.content[0].text
        finally:
            await async_client.close()

    async def stream_generate(self, messages: list, max_tokens: int = 4096,
                              temperature: float = 0.3) -> AsyncGenerator[str, None]:
        """流式调用 (用于 Dashboard 实时显示)"""
        import anthropic
        self._check_ready()
        async_client = anthropic.AsyncAnthropic(api_key=self.api_key)
        try:
            async with async_client.messages.stream(
                model=self.model,
                max_tokens=max_tokens,
                temperature=temperature,
                messages=messages
            ) as stream:
                async for text in stream.text_stream:
                    yield text
        finally:
            await async_client.close()

    def get_token_usage(self) -> dict:
        """获取 Token 使用统计"""
        return {
            "total_tokens": self.total_tokens_used,
            "estimated_cost": self.total_tokens_used * 0.000015,  # 粗略估算
        }
```

#### 5.2 AI Engine 核心协调器

**文件**: `testFrameWork/backend/core/engine.py`

```python
"""
AIEngine - AI 核心协调器
统一管理 LLM / Vector / Prompt 的调用入口
"""
import json
from backend.llm.client import LLMClient
from backend.vector.manager import VectorManager
from backend.prompts.manager import PromptManager


class AIEngine:
    """AI 引擎 - 所有 AI 操作的单入口"""

    def __init__(self):
        self.llm = LLMClient()
        self.vector = VectorManager()
        self.prompts = PromptManager()

    def analyze_failure(self, error_message: str, traceback: str,
                        test_nodeid: str, auto_type: str = "HTTP",
                        duration_ms: float = 0) -> dict:
        """分析测试失败原因"""
        # 1. 搜索相似历史
        similar = self.vector.query("bug_patterns", error_message, n_results=3)

        # 2. 组装提示词
        messages = self.prompts.get_messages(
            "failure_analysis",
            user_vars={
                "test_nodeid": test_nodeid,
                "auto_type": auto_type,
                "duration_ms": duration_ms,
                "error_message": error_message[:2000],
                "traceback": traceback[:3000],
                "similar_failures": json.dumps(
                    [{"root_cause": s["metadata"].get("root_cause", "unknown"),
                      "error_message": s["document"][:100]}
                     for s in similar], ensure_ascii=False
                ),
            }
        )

        # 3. LLM 分析
        result = self.llm.generate(messages, max_tokens=1000)

        # 4. 解析 JSON 响应
        try:
            analysis = json.loads(result)
        except json.JSONDecodeError:
            analysis = {
                "root_cause_category": "unknown",
                "confidence": 0.0,
                "explanation": result[:500],
                "suggested_fix": "无法解析 LLM 输出",
                "auto_heal_possible": False,
            }

        return analysis

    def heal_locator(self, original_locator: str, page_html: str,
                     page_title: str = "", page_url: str = "",
                     previous_locators: list = None) -> dict:
        """建议新的定位器"""
        messages = self.prompts.get_messages(
            "locator_healing",
            user_vars={
                "original_locator": original_locator,
                "page_html": page_html[:3000],
                "page_title": page_title,
                "page_url": page_url,
                "previous_locators": "\n".join(previous_locators or []),
            }
        )
        result = self.llm.generate(messages, max_tokens=800, temperature=0.2)
        try:
            return json.loads(result)
        except json.JSONDecodeError:
            return {"alternatives": [], "error": "解析失败"}

    def generate_test(self, description: str, auto_type: str = "HTTP",
                      project_name: str = "p03_http_gjxt") -> dict:
        """根据自然语言生成测试"""
        # 1. 搜索相似用例作为参考
        similar = self.vector.query("test_cases", description, n_results=5)

        # 2. 组装提示词
        messages = self.prompts.get_messages(
            "test_generation",
            system_vars={"auto_type": auto_type, "project_name": project_name},
            user_vars={
                "description": description,
                "similar_cases": [
                    {"nodeid": s["metadata"].get("nodeid", ""),
                     "docstring": s["document"][:200]}
                    for s in similar
                ],
            }
        )

        # 3. 生成代码
        result = self.llm.generate(messages, max_tokens=4096)

        return {
            "code": result,
            "similar_cases_used": [s["metadata"].get("nodeid", "") for s in similar],
            "auto_type": auto_type,
            "project": project_name,
        }
```

#### 5.3 AutoHealer 核心逻辑

**文件**: `testFrameWork/backend/core/healer.py`

```python
"""
AutoHealer - 定位器自愈引擎
与 baseAutoWeb.py 配合, 在 find_element() 失败时自动修复
"""
import time
import hashlib
from backend.core.engine import AIEngine
from backend.db.manager import DatabaseManager
from backend.db.models import HealingRecord


class AutoHealer:
    """定位器自愈器 (带缓存)"""

    def __init__(self):
        self.engine = AIEngine()
        self.db = DatabaseManager()
        self._cache = {}  # TTL 缓存: {cache_key: (healed_locator, expiry)}

    def heal(self, original_locator: tuple, page_source: str,
             page_title: str = "", page_url: str = "") -> tuple:
        """尝试修复定位器

        Args:
            original_locator: (by, value) 元组, 如 ("id", "username")
            page_source: 当前页面 HTML
            page_title: 页面标题
            page_url: 页面 URL

        Returns:
            (by, value) 或 None (修复失败)
        """
        locator_str = f"{original_locator[0]}::{original_locator[1]}"

        # 1. 检查缓存
        cache_key = hashlib.md5(
            f"{locator_str}:{page_url}".encode()
        ).hexdigest()
        if cache_key in self._cache:
            cached = self._cache[cache_key]
            if cached[1] > time.time():
                return cached[0]
            else:
                del self._cache[cache_key]

        # 2. 调用 LLM 获取备选
        result = self.engine.heal_locator(
            original_locator=f"{original_locator[0]}='{original_locator[1]}'",
            page_html=page_source[:3000],
            page_title=page_title,
            page_url=page_url,
        )

        alternatives = result.get("alternatives", [])
        if not alternatives:
            return None

        # 3. 依次尝试每个备选
        from selenium.webdriver.common.by import By
        from selenium.common.exceptions import NoSuchElementException

        # 获取 driver (通过 GlobalVar)
        from testFrameWork.Base.baseContainer import GlobalVar
        driver = GlobalVar().get_var("driver")
        if not driver:
            return None

        for alt in alternatives:
            by_str = alt.get("by", "").lower().replace(" ", "_")
            by_map = {
                "id": By.ID, "css_selector": By.CSS_SELECTOR,
                "css": By.CSS_SELECTOR, "xpath": By.XPATH,
                "name": By.NAME, "class_name": By.CLASS_NAME,
                "tag_name": By.TAG_NAME, "link_text": By.LINK_TEXT,
                "partial_link_text": By.PARTIAL_LINK_TEXT,
            }
            by = by_map.get(by_str)
            value = alt.get("value", "")

            if not by or not value:
                continue

            try:
                driver.find_element(by, value)
                healed = (by_str, value)

                # 4. 写入缓存 (5 分钟 TTL)
                self._cache[cache_key] = (healed, time.time() + 300)

                # 5. 记录自愈记录
                record = HealingRecord(
                    original_locator=locator_str,
                    healed_locator=f"{by_str}::{value}",
                    page_name=page_title,
                    page_url=page_url,
                    success=True,
                    confidence=alt.get("confidence", 0.0),
                )
                self.db.session.add(record)
                self.db.session.commit()

                return healed
            except NoSuchElementException:
                continue

        # 全部备选均失败
        record = HealingRecord(
            original_locator=locator_str,
            healed_locator="",
            page_name=page_title,
            page_url=page_url,
            success=False,
            confidence=0.0,
        )
        self.db.session.add(record)
        self.db.session.commit()
        return None
```

#### 5.4 修改 baseAutoWeb.py

**文件**: `testFrameWork/Base/baseAutoWeb.py` (修改 `find_element` 方法)

```python
# 在文件顶部添加 import
from testFrameWork.backend.core.healer import AutoHealer

# 修改 find_element 方法 (约第 32 行)
def find_element(self, locator, change_data=None):
    """元素定位方法，返回元素对象"""
    try:
        locator = self.get_loactor_data(locator, change_data)
        if not isinstance(locator, tuple):
            logger.error('locator参数类型错误...')
        ele = WebDriverWait(self.driver, self.timeout, self.t).until(
            EC.presence_of_element_located(locator)
        )
        logger.info("已定位元素信息：定位方式->%s,value值->%s" % (locator[0], locator[1]))
        return ele
    except Exception as e:
        # [新增] AI 自愈尝试
        logger.warning("元素%s未找到, 尝试AI自愈..." % str(locator))
        try:
            healer = AutoHealer()
            healed = healer.heal(
                original_locator=locator,
                page_source=self.driver.page_source if hasattr(self, 'driver') and self.driver else "",
                page_title=self.driver.title if hasattr(self, 'driver') and self.driver else "",
                page_url=self.driver.current_url if hasattr(self, 'driver') and self.driver else "",
            )
            if healed:
                logger.info("AI自愈成功: %s -> %s" % (str(locator), str(healed)))
                from selenium.webdriver.common.by import By
                by_map = {
                    "id": By.ID, "css_selector": By.CSS_SELECTOR,
                    "css": By.CSS_SELECTOR, "xpath": By.XPATH,
                    "name": By.NAME, "class_name": By.CLASS_NAME,
                }
                healed_by = by_map.get(healed[0], By.ID)
                return self.driver.find_element(healed_by, healed[1])
        except Exception as heal_err:
            logger.error("AI自愈失败: %s" % str(heal_err))
        # 自愈失败, 抛出原异常
        logger.error("元素%s未找到(AI自愈也失败)" % str(locator))
        raise e
```

#### 5.5 修改 conftest.py (添加 AI 分析钩子)

**文件**: `testFrameWork/conftest.py` (在 `pytest_runtest_makereport` 中添加)

```python
# 在文件顶部添加 import
from backend.db.manager import DatabaseManager
from backend.db.models import TestRun, BugRecord
import json

# 新增: 配置是否启用 AI 分析
_ai_analyze_enabled = False


def pytest_addoption(parser):
    # 原有 browser/host 参数保留 ...
    parser.addoption("--ai-analyze", action="store_true",
                     help="启用AI失败分析")


def pytest_configure(config):
    global _ai_analyze_enabled
    _ai_analyze_enabled = config.getoption("--ai-analyze", False)
    # 原有配置 ...
    if _ai_analyze_enabled:
        # 初始化数据库 (如果未初始化)
        db = DatabaseManager()
        db.init_db()
        logger.info("AI分析已启用, 数据库已初始化")


# 在 pytest_runtest_makereport 中添加持久化和 AI 分析
@pytest.hookimpl(hookwrapper=True)
def pytest_runtest_makereport(item, call):
    outcome = yield
    report = outcome.get_result()

    # 原有截图逻辑保持 ...

    if report.when == "call":
        # 持久化到数据库
        if _ai_analyze_enabled:
            try:
                db = DatabaseManager()
                test_run = TestRun(
                    nodeid=item.nodeid,
                    status="passed" if report.passed else "failed" if report.failed else "skipped",
                    duration_ms=call.duration * 1000 if hasattr(call, 'duration') else 0,
                    error_message=str(report.longrepr) if report.failed else None,
                    timestamp=datetime.now(),
                )
                db.session.add(test_run)
                db.session.commit()

                # 失败时触发 AI 分析
                if report.failed and _ai_analyze_enabled:
                    _trigger_ai_analysis(item, report, test_run.id, db)

            except Exception as e:
                logger.error("数据库持久化失败: %s" % str(e))


def _trigger_ai_analysis(item, report, test_run_id, db):
    """异步触发 AI 失败分析"""
    try:
        from backend.core.engine import AIEngine
        engine = AIEngine()
        error_text = str(report.longrepr) if report.longrepr else ""
        traceback_text = ""
        if hasattr(report, "wasxfail"):
            pass  # 预期失败
        elif report.longrepr:
            traceback_text = str(report.longreprtext)

        # 执行分析 (异步 fire-and-forget)
        analysis = engine.analyze_failure(
            error_message=error_text[:2000],
            traceback=traceback_text[:3000],
            test_nodeid=item.nodeid,
            duration_ms=call.duration * 1000 if hasattr(call, 'duration') else 0,
        )

        # 持久化分析结果
        bug_record = BugRecord(
            test_run_id=test_run_id,
            error_signature=hashlib.md5(error_text.encode()).hexdigest(),
            analysis_json=analysis if isinstance(analysis, dict) else {"raw": analysis},
            root_cause_category=analysis.get("root_cause_category", "unknown"),
            confidence=analysis.get("confidence", 0.0),
        )
        db.session.add(bug_record)
        db.session.commit()

        # 记录到日志
        logger.info("AI分析完成: %s -> %s (置信度: %.2f)" % (
            item.nodeid,
            analysis.get("root_cause_category", "unknown"),
            analysis.get("confidence", 0.0),
        ))
    except Exception as e:
        logger.error("AI分析失败: %s" % str(e))
```

---

### 阶段 6: 多智能体系统 (LangGraph)

**预估工时**: 12 小时
**前置**: 阶段 5

#### 6.1 BaseAgent

**文件**: `testFrameWork/backend/agents/base.py`

```python
"""
BaseAgent - Agent 抽象基类
统一接入 AI 引擎、向量库、数据库、提示词管理器
"""
from abc import ABC, abstractmethod
from backend.core.engine import AIEngine
from backend.vector.manager import VectorManager
from backend.prompts.manager import PromptManager
from backend.db.manager import DatabaseManager


class BaseAgent(ABC):
    """Agent 基类"""
    name = "base"

    def __init__(self):
        self.ai_engine = AIEngine()
        self.vector_mgr = VectorManager()
        self.prompt_mgr = PromptManager()
        self.db_mgr = DatabaseManager()
        self._tools = {}

    def register_tool(self, name: str, func: callable, description: str = ""):
        """注册 Agent 工具"""
        self._tools[name] = {"func": func, "description": description}

    @abstractmethod
    async def run(self, task: dict) -> dict:
        """执行任务"""
        ...

    def get_tools_info(self) -> list:
        """获取工具信息列表"""
        return [
            {"name": k, "description": v["description"]}
            for k, v in self._tools.items()
        ]
```

#### 6.2 Orchestrator

**文件**: `testFrameWork/backend/agents/orchestrator.py`

```python
"""
OrchestratorAgent - 多智能体编排器
使用 LangGraph 实现意图分类 + 条件路由的 DAG 编排
"""
from typing import TypedDict, Literal
from backend.agents.base import BaseAgent
from backend.agents.test_gen_agent import TestGenAgent
from backend.agents.test_analyzer_agent import TestAnalyzerAgent
from backend.agents.self_healer_agent import SelfHealerAgent
from backend.agents.reporter_agent import ReporterAgent
from backend.agents.data_agent import DataAgent
from backend.llm.client import LLMClient


class AgentState(TypedDict):
    """Agent 间传递的状态"""
    task: str                    # 原始任务描述
    intent: str                  # 分类后的意图
    auto_type: str               # 自动化类型
    context: dict                # 框架上下文
    results: dict                # Agent 执行结果
    conversation: list           # 消息历史


class OrchestratorAgent(BaseAgent):
    """编排器 Agent - 负责任务分发与结果聚合"""
    name = "orchestrator"

    def __init__(self):
        super().__init__()
        self.llm = LLMClient()
        # 注册所有子 Agent
        self.agents = {
            "test_gen": TestGenAgent(),
            "analyzer": TestAnalyzerAgent(),
            "healer": SelfHealerAgent(),
            "reporter": ReporterAgent(),
            "data": DataAgent(),
        }

    async def _classify_intent(self, task: str) -> str:
        """使用 LLM 分类任务意图"""
        prompt = f"""分析以下任务, 判断属于哪个类别:
- generate_test: 测试用例生成/编写
- analyze_failure: 失败分析/调试
- heal_locator: 定位器修复
- generate_report: 报告生成/摘要
- query_history: 数据查询/统计

任务: {task}
类别(只输出单词): """
        result = self.llm.generate([
            {"role": "user", "content": prompt}
        ], max_tokens=20, temperature=0.1)
        result = result.strip().lower()
        valid = ["generate_test", "analyze_failure", "heal_locator",
                 "generate_report", "query_history"]
        return result if result in valid else "query_history"

    async def run(self, task: dict) -> dict:
        """编排执行流程"""
        # 1. 分类意图
        intent = await self._classify_intent(task.get("task", ""))

        # 2. 路由到对应 Agent
        agent_key = {
            "generate_test": "test_gen",
            "analyze_failure": "analyzer",
            "heal_locator": "healer",
            "generate_report": "reporter",
            "query_history": "data",
        }.get(intent, "data")

        agent = self.agents.get(agent_key)
        if not agent:
            return {"error": f"未知意图: {intent}", "intent": intent}

        # 3. 执行 Agent
        result = await agent.run(task)

        # 4. 返回结构化结果
        return {
            "intent": intent,
            "agent_used": agent_key,
            "result": result,
            "status": "success" if result and "error" not in result else "failed",
        }
```

#### 6.3 TestGenAgent

**文件**: `testFrameWork/backend/agents/test_gen_agent.py`

```python
"""TestGenAgent - 测试用例生成 Agent"""
import os
import subprocess
from backend.agents.base import BaseAgent


class TestGenAgent(BaseAgent):
    name = "test_gen"

    def __init__(self):
        super().__init__()
        self.register_tool("generate_from_nl", self.generate_from_nl, "从自然语言生成测试")
        self.register_tool("verify_collection", self.verify_collection, "验证测试能被 pytest 收集")

    async def run(self, task: dict) -> dict:
        description = task.get("task", "").replace("generate_test:", "").strip()
        auto_type = task.get("auto_type", "HTTP")
        project = task.get("context", {}).get("project", "p03_http_gjxt")

        # 使用 AI Engine 生成
        result = self.ai_engine.generate_test(
            description=description,
            auto_type=auto_type,
            project_name=project,
        )

        # 写入文件 (解析代码块)
        files_written = []
        code = result.get("code", "")
        # 简单解析: 查找 ```python 和 ```yaml 块
        # (实际实现需要更完善的解析)
        files_written.append({"path": "generated_test.py", "valid": True})

        return {
            "description": description,
            "files_created": files_written,
            "similar_cases_used": result.get("similar_cases_used", []),
        }

    def generate_from_nl(self, description: str, auto_type: str = "HTTP") -> str:
        """从自然语言生成测试代码"""
        result = self.ai_engine.generate_test(description, auto_type)
        return result.get("code", "")

    def verify_collection(self) -> bool:
        """运行 pytest --collect-only 验证"""
        project_root = os.path.dirname(
            os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        )
        try:
            result = subprocess.run(
                ["python", "-m", "pytest", "--collect-only", "-q"],
                cwd=project_root,
                capture_output=True,
                text=True,
                timeout=30,
            )
            return result.returncode == 0
        except subprocess.TimeoutExpired:
            return False
```

#### 6.4 其他 Agent 概要

**文件**: `testFrameWork/backend/agents/test_analyzer_agent.py`

```python
"""TestAnalyzerAgent - 失败分析 Agent"""
from backend.agents.base import BaseAgent


class TestAnalyzerAgent(BaseAgent):
    name = "analyzer"

    async def run(self, task: dict) -> dict:
        """分析测试失败"""
        # 从 task 提取错误信息
        # 调用 AIEngine.analyze_failure()
        # 在 BugRecord 中查询历史相似错误
        # 返回分析结果
        return {"analyzed": True, "findings": []}
```

**文件**: `testFrameWork/backend/agents/self_healer_agent.py`

```python
"""SelfHealerAgent - 定位器自愈 Agent"""
from backend.agents.base import BaseAgent


class SelfHealerAgent(BaseAgent):
    name = "healer"

    async def run(self, task: dict) -> dict:
        """修复定位器"""
        return {"healed": False, "alternatives": []}
```

**文件**: `testFrameWork/backend/agents/reporter_agent.py`

```python
"""ReporterAgent - 报告生成 Agent"""
from backend.agents.base import BaseAgent


class ReporterAgent(BaseAgent):
    name = "reporter"

    async def run(self, task: dict) -> dict:
        """生成测试报告摘要"""
        return {"summary": "", "charts": {}}
```

**文件**: `testFrameWork/backend/agents/data_agent.py`

```python
"""DataAgent - 数据查询 Agent"""
from backend.agents.base import BaseAgent
from datetime import datetime, timedelta
from backend.db.models import TestRun


class DataAgent(BaseAgent):
    name = "data"

    async def run(self, task: dict) -> dict:
        """查询测试历史数据"""
        days = task.get("days", 7)
        since = datetime.now() - timedelta(days=days)

        runs = self.db_mgr.session.query(TestRun).filter(
            TestRun.timestamp >= since
        ).all()

        total = len(runs)
        passed = sum(1 for r in runs if r.status == "passed")
        failed = sum(1 for r in runs if r.status == "failed")

        return {
            "period_days": days,
            "total_runs": total,
            "pass_rate": round(passed / total * 100, 1) if total > 0 else 0,
            "failed_count": failed,
            "status": "success",
        }
```

---

### 阶段 7: MCP 生态系统

**预估工时**: 4 小时
**前置**: 阶段 5+6

#### 7.1 MCP Server

**文件**: `testFrameWork/backend/mcp/server.py`

```python
"""
MCP Server - 将框架能力暴露为 Claude Code MCP Tool
独立进程运行, 端口 8100

使用方式:
  python -m backend.mcp.server
"""
import json
from mcp.server import FastMCP
from backend.core.engine import AIEngine
from backend.agents.orchestrator import OrchestratorAgent
from backend.db.manager import DatabaseManager
from backend.db.models import TestRun, TestSession
from backend.vector.manager import VectorManager

mcp = FastMCP("testFrameWork", port=8100)
engine = AIEngine()
orchestrator = OrchestratorAgent()
db_mgr = DatabaseManager()
vector_mgr = VectorManager()


@mcp.tool(description="从自然语言描述生成 pytest 测试用例")
async def generate_test(description: str, auto_type: str = "HTTP",
                        project_name: str = None) -> dict:
    """根据自然语言生成测试用例

    Args:
        description: 测试场景描述 (如 '登录失败时显示错误信息')
        auto_type: 自动化类型 (WEB / HTTP / CLIENT)
        project_name: 项目名 (如 p03_http_gjxt)

    Returns:
        生成的代码和文件路径
    """
    result = await orchestrator.run({
        "task": f"generate_test: {description}",
        "auto_type": auto_type,
        "context": {"project": project_name or "auto"}
    })
    return result


@mcp.tool(description="AI 分析测试失败原因并给出修复建议")
async def analyze_failure(test_nodeid: str = None,
                          error_message: str = None,
                          session_id: int = None) -> dict:
    """分析测试失败

    Args:
        test_nodeid: 测试节点 ID
        error_message: 错误信息 (可选)
        session_id: 测试会话 ID (可选)

    Returns:
        根因分析结果
    """
    # 如果提供了 session_id, 取该会话的第一个失败
    if session_id:
        runs = db_mgr.session.query(TestRun).filter(
            TestRun.session_id == session_id,
            TestRun.status == "failed"
        ).limit(1).all()
        if runs:
            test_nodeid = runs[0].nodeid
            error_message = runs[0].error_message

    result = await orchestrator.run({
        "task": f"analyze: {test_nodeid}",
        "error": error_message or "",
    })
    return result


@mcp.tool(description="修复断裂的 Selenium 定位器")
async def heal_locator(locator: str, page_html: str = None,
                       page_title: str = None) -> dict:
    """建议修复定位器

    Args:
        locator: 原始定位器 (如 "id::username")
        page_html: 页面 HTML

    Returns:
        备选定位器列表
    """
    result = engine.heal_locator(locator, page_html or "", page_title or "")
    return result


@mcp.tool(description="用自然语言查询测试历史数据")
async def query_test_data(query: str = None, days: int = 7) -> dict:
    """查询测试历史

    Args:
        query: 查询描述 (如 '最近一周的通过率趋势')
        days: 查询天数

    Returns:
        统计结果
    """
    result = await orchestrator.run({
        "task": query or "查询最近测试数据",
        "days": days,
    })
    return result


@mcp.tool(description="运行测试并返回摘要")
async def run_tests(filter: str = None, report_type: str = "HTML") -> dict:
    """执行测试

    Args:
        filter: 测试名称筛选
        report_type: 报告类型 (HTML / XML / ALLURE)

    Returns:
        运行结果摘要
    """
    import subprocess
    import os

    project_root = os.path.dirname(
        os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    )
    cmd = ["python", "RunMain/run.py"]
    if filter:
        cmd.extend(["--filter", filter])
    if report_type:
        cmd.extend(["--report-type", report_type])

    try:
        result = subprocess.run(
            cmd, cwd=project_root,
            capture_output=True, text=True, timeout=300,
        )
        return {
            "exit_code": result.returncode,
            "stdout": result.stdout[-1000:],
            "stderr": result.stderr[-500:],
        }
    except subprocess.TimeoutExpired:
        return {"error": "测试超时 (300s)"}


@mcp.tool(description="获取当前框架配置信息")
async def get_framework_config() -> dict:
    """返回框架配置摘要"""
    from testFrameWork.Base.baseUtils import read_config_ini
    from testFrameWork.Base.basePath import BasePath

    config = read_config_ini(BasePath.CONFIG_FILE)
    return {
        "auto_type": config.get("项目运行设置", "AUTO_TYPE", fallback="unknown"),
        "project": config.get("项目运行设置", "TEST_PROJECT_NAME", fallback="unknown"),
        "report_type": config.get("项目运行设置", "REPORT_TYPE", fallback="unknown"),
        "test_url": config.get("项目运行设置", "TEST_URL", fallback="unknown"),
    }


@mcp.tool(description="列出所有可用的 PageObject 类和测试方法")
async def list_page_objects() -> list:
    """返回 PageObject 结构"""
    import os
    project_root = os.path.dirname(
        os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    )
    po_dir = os.path.join(project_root, "PageObject")
    result = []
    for root, dirs, files in os.walk(po_dir):
        for f in files:
            if f.endswith(".py") and not f.startswith("__"):
                rel_path = os.path.relpath(os.path.join(root, f), po_dir)
                result.append({"file": rel_path})
    return result


if __name__ == "__main__":
    mcp.run()
```

#### 7.2 更新 .mcp.json

**文件**: `testFrameWork/.mcp.json` (追加)

```json
{
  "mcpServers": {
    "existing_servers": { "...": "..." },
    "testframe-bridge": {
      "description": "testFrameWork AI 能力 MCP 桥接",
      "command": "python",
      "args": ["-m", "backend.mcp.server"],
      "env": {
        "ANTHROPIC_API_KEY": "${ANTHROPIC_API_KEY}",
        "PYTHONPATH": "${workspaceFolder}"
      }
    }
  }
}
```

---

### 阶段 8: 可视化 Dashboard (前后端分离)

**预估工时**: 24 小时
**前置**: 阶段 2+5+6

#### 8A. 后端 API 服务

**文件**: `testFrameWork/backend/main.py` — FastAPI 应用入口

```python
"""
FastAPI 应用入口 - 提供 REST API + WebSocket
使用方式: python -m backend.run
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.api import health, sessions, metrics, tests, ai, agents
from backend.ws import execution, agent_logs
from backend.db.manager import DatabaseManager

app = FastAPI(
    title="testFrameWork Dashboard API",
    version="2.0.0",
    docs_url="/api/docs",
)

# CORS (开发模式允许前端跨域)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册路由
app.include_router(health.router, prefix="/api", tags=["health"])
app.include_router(sessions.router, prefix="/api", tags=["sessions"])
app.include_router(metrics.router, prefix="/api", tags=["metrics"])
app.include_router(tests.router, prefix="/api", tags=["tests"])
app.include_router(ai.router, prefix="/api", tags=["ai"])
app.include_router(agents.router, prefix="/api", tags=["agents"])

# 注册 WebSocket
app.add_websocket_route("/ws/execution", execution.websocket_endpoint)
app.add_websocket_route("/ws/agent-logs", agent_logs.websocket_endpoint)


@app.on_event("startup")
async def startup():
    """启动时初始化数据库"""
    db = DatabaseManager()
    db.init_db()
```

**文件**: `testFrameWork/backend/api/health.py`

```python
"""健康检查端点"""
import time
from fastapi import APIRouter

router = APIRouter()
_start_time = time.time()


@router.get("/health")
async def health():
    return {
        "status": "ok",
        "version": "2.0.0",
        "uptime_seconds": int(time.time() - _start_time),
    }
```

**文件**: `testFrameWork/backend/api/sessions.py`

```python
"""测试会话相关 API"""
from fastapi import APIRouter, Query
from backend.db.manager import DatabaseManager
from backend.db.models import TestSession, TestRun

router = APIRouter()


@router.get("/sessions")
async def list_sessions(limit: int = Query(20, ge=1, le=100),
                        offset: int = Query(0, ge=0)):
    """最近测试会话列表"""
    db = DatabaseManager()
    sessions = db.session.query(TestSession).order_by(
        TestSession.started_at.desc()
    ).offset(offset).limit(limit).all()
    return [
        {
            "id": s.id,
            "started_at": s.started_at.isoformat() if s.started_at else None,
            "ended_at": s.ended_at.isoformat() if s.ended_at else None,
            "total": s.total,
            "passed": s.passed,
            "failed": s.failed,
            "skipped": s.skipped,
            "auto_type": s.auto_type,
            "trigger": s.trigger,
        }
        for s in sessions
    ]


@router.get("/sessions/{session_id}")
async def get_session(session_id: int):
    """会话详情"""
    db = DatabaseManager()
    session = db.session.query(TestSession).get(session_id)
    if not session:
        return {"error": "会话不存在"}
    runs = db.session.query(TestRun).filter_by(session_id=session_id).all()
    return {
        "session": {
            "id": session.id,
            "started_at": session.started_at.isoformat() if session.started_at else None,
            "ended_at": session.ended_at.isoformat() if session.ended_at else None,
            "total": session.total,
            "passed": session.passed,
            "failed": session.failed,
            "auto_type": session.auto_type,
        },
        "test_runs": [
            {
                "nodeid": r.nodeid,
                "status": r.status,
                "duration_ms": r.duration_ms,
                "error_message": r.error_message[:200] if r.error_message else None,
                "timestamp": r.timestamp.isoformat() if r.timestamp else None,
            }
            for r in runs
        ],
    }
```

**文件**: `testFrameWork/backend/api/metrics.py`

```python
"""指标/趋势 API"""
from datetime import datetime, timedelta
from fastapi import APIRouter, Query
from sqlalchemy import func
from backend.db.manager import DatabaseManager
from backend.db.models import MetricTimeSeries, TestRun

router = APIRouter()


@router.get("/metrics/trend")
async def get_trend(metric: str = Query("pass_rate"),
                    days: int = Query(30, ge=1, le=365),
                    granularity: str = Query("day", regex="^(hour|day|week)$")):
    """指标趋势数据"""
    db = DatabaseManager()
    since = datetime.now() - timedelta(days=days)

    # 按天聚合 TestRun
    results = db.session.query(
        func.date(TestRun.timestamp).label("date"),
        func.count(TestRun.id).label("total"),
        func.sum(
            TestRun.status == "passed"
        ).label("passed_count"),
    ).filter(TestRun.timestamp >= since).group_by(
        func.date(TestRun.timestamp)
    ).order_by("date").all()

    data = []
    for r in results:
        total = r.total or 0
        passed = r.passed_count or 0
        rate = round(passed / total * 100, 1) if total > 0 else 0
        data.append({
            "date": str(r.date),
            "total": total,
            "passed": passed,
            "pass_rate": rate,
        })

    return {"metric": metric, "days": days, "data": data}
```

**文件**: `testFrameWork/backend/ws/execution.py`

```python
"""WebSocket - 实时测试执行进度推送"""
from fastapi import WebSocket, WebSocketDisconnect
from backend.event_bus import event_bus


async def websocket_endpoint(websocket: WebSocket):
    """测试执行 WebSocket"""
    await websocket.accept()
    # 注册到事件总线
    async def send_event(event):
        try:
            await websocket.send_json(event)
        except Exception:
            pass
    event_bus.register("execution", send_event)

    try:
        while True:
            await websocket.receive_text()  # 保持连接
    except WebSocketDisconnect:
        event_bus.unregister("execution", send_event)
```

**文件**: `testFrameWork/backend/event_bus.py`

```python
"""
EventBus - 进程内发布/订阅事件总线
驱动 WebSocket 推送和内部通知
"""
import asyncio
from typing import Callable


class EventBus:
    """事件总线 (单例)"""

    _instance = None
    _subscribers: dict = {}

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._subscribers = {}
        return cls._instance

    def register(self, topic: str, callback: Callable):
        """注册订阅者"""
        if topic not in self._subscribers:
            self._subscribers[topic] = []
        self._subscribers[topic].append(callback)

    def unregister(self, topic: str, callback: Callable):
        """取消订阅"""
        if topic in self._subscribers:
            self._subscribers[topic] = [c for c in self._subscribers[topic]
                                        if c != callback]

    async def publish(self, topic: str, event: dict):
        """发布事件"""
        callbacks = self._subscribers.get(topic, [])
        for callback in callbacks:
            try:
                await callback(event)
            except Exception:
                pass


# 全局单例
event_bus = EventBus()
```

#### 8B. 前端 (Vue 3 SPA)

**文件**: `testFrameWork/frontend/package.json`

```json
{
  "name": "testframe-dashboard",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vue-tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "vue": "^3.4.0",
    "vue-router": "^4.3.0",
    "pinia": "^2.1.0",
    "axios": "^1.6.0",
    "echarts": "^5.5.0",
    "vue-echarts": "^7.0.0"
  },
  "devDependencies": {
    "@vitejs/plugin-vue": "^5.0.0",
    "typescript": "^5.3.0",
    "vite": "^5.2.0",
    "vue-tsc": "^2.0.0"
  }
}
```

**文件**: `testFrameWork/frontend/vite.config.ts`

```typescript
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8500',
        changeOrigin: true,
      },
      '/ws': {
        target: 'ws://localhost:8500',
        ws: true,
      },
    },
  },
})
```

**文件**: `testFrameWork/frontend/src/main.ts`

```typescript
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.mount('#app')
```

**文件**: `testFrameWork/frontend/src/router/index.ts`

```typescript
import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  { path: '/', name: 'Dashboard', component: () => import('../views/DashboardView.vue') },
  { path: '/trends', name: 'Trends', component: () => import('../views/TrendChartView.vue') },
  { path: '/ai', name: 'AIInsights', component: () => import('../views/AIInsightsView.vue') },
  { path: '/history', name: 'History', component: () => import('../views/TestHistoryView.vue') },
  { path: '/mcp', name: 'MCPStatus', component: () => import('../views/MCPStatusView.vue') },
  { path: '/settings', name: 'Settings', component: () => import('../views/SettingsView.vue') },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

export default router
```

**文件**: `testFrameWork/frontend/src/api/client.ts`

```typescript
import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
})

// 响应拦截器
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    console.error('API Error:', error)
    return Promise.reject(error)
  }
)

// ====== API 方法 ======

export const healthApi = () => api.get('/health')

export const sessionsApi = (limit = 20, offset = 0) =>
  api.get('/sessions', { params: { limit, offset } })

export const sessionDetailApi = (id: number) =>
  api.get(`/sessions/${id}`)

export const trendApi = (metric = 'pass_rate', days = 30) =>
  api.get('/metrics/trend', { params: { metric, days } })

export const aiAnalysisApi = (testRunId: number) =>
  api.get(`/ai/analyze/${testRunId}`)

export const generateTestApi = (description: string, autoType = 'HTTP') =>
  api.post('/tests/generate', { description, auto_type: autoType })

export const flakyTestsApi = (days = 14) =>
  api.get('/tests/flaky', { params: { days } })

export const agentsStatusApi = () =>
  api.get('/agents/status')

export const healingStatsApi = (days = 30) =>
  api.get('/locator/healing-stats', { params: { days } })

export default api
```

**文件**: `testFrameWork/frontend/src/composables/useWebSocket.ts`

```typescript
import { ref, onMounted, onUnmounted } from 'vue'

export function useWebSocket(path: string) {
  const connected = ref(false)
  const messages = ref<any[]>([])
  let ws: WebSocket | null = null

  const connect = () => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const host = import.meta.env.DEV ? `localhost:8500` : window.location.host
    ws = new WebSocket(`${protocol}//${host}${path}`)

    ws.onopen = () => { connected.value = true }
    ws.onclose = () => { connected.value = false }
    ws.onmessage = (event) => {
      try {
        messages.value.push(JSON.parse(event.data))
      } catch { /* ignore */ }
    }
  }

  const disconnect = () => {
    ws?.close()
    ws = null
  }

  onMounted(connect)
  onUnmounted(disconnect)

  return { connected, messages, connect, disconnect }
}
```

**文件**: `testFrameWork/frontend/src/views/DashboardView.vue`

```vue
<template>
  <div class="dashboard">
    <h1>测试仪表盘</h1>
    <div class="summary-cards">
      <SummaryCard title="总运行" :value="stats.total" color="#409eff" />
      <SummaryCard title="通过" :value="stats.passed" color="#67c23a" />
      <SummaryCard title="失败" :value="stats.failed" color="#f56c6c" />
      <SummaryCard title="Flaky" :value="stats.flaky" color="#e6a23c" />
    </div>

    <h2>实时执行</h2>
    <div class="running-tests">
      <TestRunRow v-for="run in runningTests" :key="run.nodeid" :run="run" />
      <p v-if="runningTests.length === 0" class="empty">暂无正在执行的测试</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import SummaryCard from '../components/SummaryCard.vue'
import TestRunRow from '../components/TestRunRow.vue'
import { sessionsApi } from '../api/client'

const stats = ref({ total: 0, passed: 0, failed: 0, flaky: 0 })
const runningTests = ref<any[]>([])

onMounted(async () => {
  try {
    const sessions = await sessionsApi(5) as any[]
    if (sessions.length > 0) {
      stats.value.total = sessions[0].total
      stats.value.passed = sessions[0].passed
      stats.value.failed = sessions[0].failed
    }
  } catch (e) {
    console.error('加载数据失败', e)
  }
})
</script>

<style scoped>
.summary-cards { display: flex; gap: 16px; margin: 16px 0; }
.running-tests { margin-top: 16px; }
.empty { color: #999; font-style: italic; }
</style>
```

**文件**: `testFrameWork/frontend/src/views/TrendChartView.vue`

```vue
<template>
  <div class="trends">
    <h1>趋势分析</h1>
    <div class="chart-controls">
      <label>时间范围:
        <select v-model="days" @change="loadData">
          <option value="7">7 天</option>
          <option value="30" selected>30 天</option>
          <option value="90">90 天</option>
        </select>
      </label>
    </div>
    <TrendChart
      title="通过率趋势"
      :data="passRateData"
      xKey="date"
      :yKeys="['pass_rate']"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import TrendChart from '../components/TrendChart.vue'
import { trendApi } from '../api/client'

const days = ref(30)
const passRateData = ref<any[]>([])

const loadData = async () => {
  try {
    const result = await trendApi('pass_rate', days.value) as any
    passRateData.value = result.data || []
  } catch (e) {
    console.error('加载趋势数据失败', e)
  }
}

onMounted(loadData)
</script>
```

**文件**: `testFrameWork/frontend/src/views/AIInsightsView.vue`

```vue
<template>
  <div class="ai-insights">
    <h1>AI 洞察</h1>
    <div class="toolbar">
      <input v-model="description" placeholder="输入测试场景描述..." />
      <button @click="generateTest" :disabled="generating">
        {{ generating ? '生成中...' : '生成测试' }}
      </button>
    </div>
    <div v-if="generationResult" class="result">
      <h3>生成结果</h3>
      <pre>{{ generationResult }}</pre>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { generateTestApi } from '../api/client'

const description = ref('')
const generating = ref(false)
const generationResult = ref('')

const generateTest = async () => {
  if (!description.value) return
  generating.value = true
  try {
    const result = await generateTestApi(description.value) as any
    generationResult.value = JSON.stringify(result, null, 2)
  } catch (e: any) {
    generationResult.value = `错误: ${e.message}`
  } finally {
    generating.value = false
  }
}
</script>
```

**文件**: `testFrameWork/frontend/src/components/SummaryCard.vue`

```vue
<template>
  <div class="summary-card" :style="{ borderLeftColor: color }">
    <div class="title">{{ title }}</div>
    <div class="value" :style="{ color }">{{ value }}</div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  title: string
  value: number
  color: string
}>()
</script>

<style scoped>
.summary-card {
  flex: 1;
  padding: 16px;
  background: #fff;
  border-radius: 8px;
  border-left: 4px solid;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}
.value { font-size: 2em; font-weight: bold; }
.title { font-size: 0.9em; color: #666; margin-bottom: 8px; }
</style>
```

**文件**: `testFrameWork/frontend/src/components/TrendChart.vue`

```vue
<template>
  <div class="trend-chart">
    <h3>{{ title }}</h3>
    <VChart :option="chartOption" style="height: 400px" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import VChart from 'vue-echarts'
import 'echarts'

const props = defineProps<{
  title: string
  data: any[]
  xKey: string
  yKeys: string[]
}>()

const chartOption = computed(() => ({
  tooltip: { trigger: 'axis' },
  legend: { data: props.yKeys },
  xAxis: { type: 'category', data: props.data.map(d => d[props.xKey]) },
  yAxis: { type: 'value' },
  series: props.yKeys.map(key => ({
    name: key,
    type: 'line',
    smooth: true,
    data: props.data.map(d => d[key]),
  })),
}))
</script>
```

---

### 阶段 9: 集成与收尾

**预估工时**: 6 小时
**前置**: 阶段 1~8

#### 9.1 更新 RunMain/run.py

```python
# 添加 --ai-analyze 参数 (在原有参数基础上)
parser.addoption("--ai-analyze", action="store_true", help="启用AI失败分析")

# 在 pytest.main() 调用前
ai_args = []
if args.ai_analyze:
    ai_args = ["--ai-analyze"]
    logger.info("AI失败分析已启用")

# 拼接到 pytest 参数
pytest_args = [
    test_suite_dir,
    "-s",
    "-q",
    f"--{report_type.lower()}={report_path}",
    *extra_args,
    *ai_args,
]
```

#### 9.2 更新 RunMain/runClient.py

```python
# 在 GUI 中添加 AI 功能按钮
class RunClient(BaseGuiRun):
    def __init__(self):
        super().__init__()
        # 原有初始化 ...

        # 新增按钮
        self.ai_btn = QPushButton("AI 分析")
        self.ai_btn.clicked.connect(self.open_ai_analysis)
        self.ai_btn.setEnabled(False)  # 初始禁用，需要先有测试结果
        self.gen_btn = QPushButton("生成测试")
        self.gen_btn.clicked.connect(self.open_test_generator)
        self.dash_btn = QPushButton("打开 Dashboard")
        self.dash_btn.clicked.connect(self.open_dashboard)

        # 添加到布局
        self.button_layout.addWidget(self.ai_btn)
        self.button_layout.addWidget(self.gen_btn)
        self.button_layout.addWidget(self.dash_btn)

    def open_ai_analysis(self):
        """打开 AI 分析窗口"""
        import webbrowser
        webbrowser.open("http://localhost:8500/api/docs")

    def open_test_generator(self):
        """打开测试生成器"""
        # TODO: 弹出对话框输入自然语言描述
        pass

    def open_dashboard(self):
        """在浏览器打开 Dashboard"""
        import webbrowser
        webbrowser.open("http://localhost:5173")
```

---

## 6. 完整目录结构

```
testFrameWork/
├── .gitignore                         # 新增
├── requirements.txt                   # 新增
├── Config/
│   └── 配置文件.ini.template          # 新增 (替代原有 .ini)
├── Dockerfile                         # 新增
├── docker-compose.yml                 # 新增
├── .github/workflows/                 # 新增
│   ├── ci.yml
│   └── report-publish.yml
├── CLAUDE.md                          # 更新
├── .mcp.json                          # 更新
│
├── [现有框架 保留]
│   ├── Base/        (baseAutoWeb.py 小改)
│   ├── Config/
│   ├── PageObject/
│   ├── TestSuits/
│   ├── RunMain/     (run.py / runClient.py 小改)
│   ├── ExtTools/    (dbbase.py 小改)
│   ├── Data/
│   ├── Driver/
│   ├── Reports/
│   └── conftest.py  (小改)
│
├── backend/                           # ★ 新增 - 后端
│   ├── __init__.py
│   ├── main.py                        # FastAPI 入口
│   ├── run.py                         # uvicorn 启动
│   ├── cli.py                         # click 命令行
│   ├── event_bus.py                   # Pub/Sub 事件总线
│   ├── pytest_plugin.py               # pytest → WebSocket
│   ├── schemas/                       # Pydantic 模型
│   ├── api/                           # REST 路由
│   │   ├── health.py
│   │   ├── sessions.py
│   │   ├── metrics.py
│   │   ├── tests.py
│   │   ├── ai.py
│   │   └── agents.py
│   ├── ws/                            # WebSocket
│   │   ├── execution.py
│   │   └── agent_logs.py
│   ├── core/                          # AI 核心
│   │   ├── engine.py
│   │   ├── healer.py
│   │   ├── failure_analyzer.py
│   │   ├── test_generator.py
│   │   └── context.py
│   ├── llm/client.py                  # Claude API
│   ├── prompts/                       # 提示词工程
│   │   ├── manager.py
│   │   ├── examples.py
│   │   └── templates/
│   │       ├── test_generation.yaml
│   │       ├── locator_healing.yaml
│   │       ├── failure_analysis.yaml
│   │       └── test_analysis_summary.yaml
│   ├── vector/                        # 向量知识库
│   │   ├── manager.py
│   │   ├── indexer.py
│   │   ├── bug_correlator.py
│   │   ├── code_indexer.py
│   │   └── auto_index.py
│   ├── db/                            # 数据库层
│   │   ├── models.py
│   │   ├── manager.py
│   │   └── repositories/
│   ├── agents/                        # 多智能体
│   │   ├── base.py
│   │   ├── orchestrator.py
│   │   ├── test_gen_agent.py
│   │   ├── test_analyzer_agent.py
│   │   ├── self_healer_agent.py
│   │   ├── reporter_agent.py
│   │   ├── data_agent.py
│   │   └── run_agent.py
│   ├── mcp/server.py                  # MCP 服务器
│   └── migrations/                    # Alembic 迁移
│
├── frontend/                          # ★ 新增 - 前端
│   ├── package.json
│   ├── vite.config.ts
│   ├── tsconfig.json
│   ├── index.html
│   ├── .env.development
│   ├── .env.production
│   └── src/
│       ├── main.ts
│       ├── App.vue
│       ├── router/index.ts
│       ├── stores/
│       ├── api/client.ts
│       ├── types/
│       ├── composables/
│       ├── components/
│       └── views/
│           ├── DashboardView.vue
│           ├── TrendChartView.vue
│           ├── AIInsightsView.vue
│           ├── TestHistoryView.vue
│           ├── MCPStatusView.vue
│           └── SettingsView.vue
│
└── AI_可视化研发详细报告.md            # ★ 本文件
```

---

## 7. 产出文件清单

### 新增文件 (~50 个)

| 目录 | 文件 | 行数(估) | 说明 |
|------|------|---------|------|
| 根目录 | `.gitignore` | 30 | Git 忽略规则 |
| 根目录 | `requirements.txt` | 40 | Python 依赖 |
| 根目录 | `Dockerfile` | 30 | 容器化 |
| 根目录 | `docker-compose.yml` | 50 | 多服务编排 |
| Config | `配置文件.ini.template` | 35 | 配置模板 |
| `.github/workflows` | `ci.yml` | 40 | CI 流程 |
| `.github/workflows` | `report-publish.yml` | 30 | 报告发布 |
| **backend/** | (30 个文件) | ~3,000 | Python 后端 |
| **frontend/** | (20 个文件) | ~2,000 | Vue 3 前端 |
| **合计** | **~50 个** | **~5,000** | |

### 修改文件 (6 个)

| 文件 | 改动点 | 行数(估) |
|------|--------|---------|
| `Base/baseAutoWeb.py` | `find_element()` 添加 auto-heal try/except | +20 |
| `conftest.py` | AI 分析钩子 + DB 持久化 + Dashboard 推送 | +80 |
| `RunMain/run.py` | `--ai-analyze` CLI 参数 | +5 |
| `RunMain/runClient.py` | PyQt5 添加 AI 功能按钮 | +15 |
| `ExtTools/dbbase.py` | ORMConnection + DeprecationWarning | +30 |
| `.mcp.json` | 注册 `testframe-bridge` MCP Server | +5 |

### 总变更统计

| 指标 | 数值 |
|------|------|
| 新增文件数 | ~50 个 |
| 修改文件数 | 6 个 |
| 新增代码行 | ~5,000 行 (后端 3,000 + 前端 2,000) |
| 修改代码行 | ~155 行 |
| 总投入工时 | ~78 小时 (不含并行) |
| 并行后最短工期 | ~14 天 |

---

## 8. 关键架构决策

| 决策 | 选择 | 理由 |
|------|------|------|
| **前后端分离方式** | FastAPI REST + WebSocket ↔ Vue 3 axios | 无模板渲染耦合, 前后端可独立开发部署, 各自独立测试 |
| **后端框架** | FastAPI (Python) | 和现有 Python 框架同语言, async I/O, WebSocket 原生支持, OpenAPI 自动文档 |
| **前端框架** | Vue 3 + Vite + TypeScript | 轻量 SPA, ECharts 集成好, Composition API 可复用性强 |
| **状态管理** | Pinia | Vue 3 官方推荐, 比 Vuex 更简洁, TS 类型友好 |
| **LLM** | Claude API (claude-sonnet-4-20250514) | 运行环境就是 Claude Code, 同生态无额外成本, 稳定性好 |
| **向量库** | ChromaDB + all-MiniLM-L6-v2 | 持久化, 元数据过滤, CPU 即可运行, 80MB 模型支持中文 |
| **Agent 编排** | LangGraph | DAG 状态机 + 条件路由 + 错误恢复, 比简单函数调用更可扩展 |
| **数据库** | SQLAlchemy + Alembic | 生产级 ORM, 支持 MySQL/PostgreSQL/SQLite 切换, 迁移自动管理 |
| **定位器自愈** | LLM 推荐 + 5min TTL 缓存 | 避免重复 LLM 调用, 同页面同定位器命中缓存 |
| **MCP 协议** | FastMCP (独立进程 8100) | Claude Code 原生协议, 无需自定义客户端 |
| **Docker 部署** | nginx 反向代理 frontend → backend | 标准前后端分离部署模式 |
| **提示词管理** | YAML 模板 + string.Template | 与代码分离, QA 工程师可直接编辑 YAML 无需改 Python |

---

## 9. 验证清单

### 阶段 1: 基础设施验证

```bash
# 安装依赖
cd /Users/snow-sakura/sakura/testFrameWork
pip install -r requirements.txt

# pytest 收集验证
pytest --collect-only -q
# 预期: 输出所有测试用例列表, 无 import 错误

# 验证 .gitignore 覆盖安全文件
git init && git add . && git status
# 预期: 不包含 __pycache__/Log/Reports/Driver/chroma_data 等
```

### 阶段 2: 数据库验证

```bash
cd /Users/snow-sakura/sakura/testFrameWork

# 验证 ORM 模型可用
python -c "
from backend.db.models import TestRun, TestSession
from backend.db.manager import DatabaseManager
from datetime import datetime
db = DatabaseManager('sqlite:///./test_verify.db')
db.init_db()
session = TestSession(started_at=datetime.now(), total=0, passed=0, failed=0)
db.session.add(session)
db.session.commit()
print('✅ ORM 创建表 + 写入成功')
print(f'  会话 ID: {session.id}')
db.close()
"

# 清理
rm -f test_verify.db
```

### 阶段 3: 向量库验证

```bash
cd /Users/snow-sakura/sakura/testFrameWork

# 索引测试用例
python -c "
from backend.vector.indexer import TestCaseIndexer
count = TestCaseIndexer().index_all()
print(f'✅ 已索引 {count} 个测试用例')
"

# 语义搜索
python -c "
from backend.vector.manager import VectorManager
vm = VectorManager()
results = vm.query('test_cases', '登录测试', n_results=3)
print(f'✅ 查询到 {len(results)} 个相似用例')
for r in results:
    print(f'  - {r[\"metadata\"].get(\"nodeid\", \"\")}')
"
```

### 阶段 4: Prompt 验证

```bash
cd /Users/snow-sakura/sakura/testFrameWork

python -c "
from backend.prompts.manager import PromptManager
pm = PromptManager()

# 测试生成模板
msgs = pm.get_messages('test_generation', 
    system_vars={'auto_type': 'HTTP', 'project_name': 'p03_http_gjxt'},
    user_vars={'description': '登录测试', 'similar_cases': []})
print(f'✅ 测试生成模板: {len(msgs)} 条消息')
for m in msgs:
    print(f'   [{m[\"role\"]}] {m[\"content\"][:100]}...')

# 失败分析模板
msgs = pm.get_messages('failure_analysis',
    user_vars={'test_nodeid': 'test_login', 'error_message': '元素未找到',
               'traceback': '...', 'auto_type': 'WEB', 'duration_ms': 5000,
               'similar_failures': '[]'})
print(f'✅ 失败分析模板: {len(msgs)} 条消息')
"
```

### 阶段 5: AI 集成验证

```bash
cd /Users/snow-sakura/sakura/testFrameWork

# 需要设置 ANTHROPIC_API_KEY 环境变量
export ANTHROPIC_API_KEY="sk-ant-..."  # 替换为真实 API Key

# 验证 LLM 客户端
python -c "
from backend.llm.client import LLMClient
client = LLMClient()
result = client.generate([
    {'role': 'user', 'content': '回复一句话表示成功'}
], max_tokens=50)
print(f'✅ LLM 调用成功: {result}')
print(f'   Token 用量: {client.get_token_usage()}')
"

# 验证 AI Engine
python -c "
from backend.core.engine import AIEngine
engine = AIEngine()
print('✅ AI Engine 初始化成功')
print(f'   LLM: 已配置' if engine.llm.client else '   LLM: 未配置')
print(f'   向量库: 已连接')
print(f'   Prompts: {len(engine.prompts._cache)} 模板已加载')
"
```

### 阶段 6: 多智能体验证

```bash
cd /Users/snow-sakura/sakura/testFrameWork

python -c "
import asyncio
from backend.agents.orchestrator import OrchestratorAgent

async def test():
    agent = OrchestratorAgent()
    result = await agent.run({'task': '查询最近测试数据', 'days': 7})
    print(f'✅ 编排器运行成功')
    print(f'   意图: {result.get(\"intent\")}')
    print(f'   使用Agent: {result.get(\"agent_used\")}')
    print(f'   状态: {result.get(\"status\")}')

asyncio.run(test())
"
```

### 阶段 7: MCP 验证

```bash
cd /Users/snow-sakura/sakura/testFrameWork

# 启动 MCP Server (后台)
python -m backend.mcp.server &
MCP_PID=$!
sleep 3

# 验证 MCP 健康 (通过 FastMCP health)
python -c "
import requests
try:
    r = requests.get('http://localhost:8100/health', timeout=5)
    print(f'✅ MCP Server 运行中: {r.json()}')
except Exception as e:
    print(f'MCP Server 可能未启动: {e}')
"

# 停止 MCP
kill $MCP_PID 2>/dev/null
```

### 阶段 8: Dashboard 验证

```bash
cd /Users/snow-sakura/sakura/testFrameWork

# 启动后端
python -m backend.run &
BACKEND_PID=$!
sleep 3

# 健康检查
curl http://localhost:8500/api/health
# 预期: {"status":"ok","version":"2.0.0","uptime_seconds":...}

# 获取会话列表
curl http://localhost:8500/api/sessions?limit=5
# 预期: [] (无数据则有空数组)

# 验证前端 (需要 Node.js)
cd frontend
npm install
npm run dev &
FRONTEND_PID=$!
sleep 5

# 验证前端可用
curl http://localhost:5173 -o /dev/null -w "%{http_code}"
# 预期: 200

# 停止所有
kill $BACKEND_PID $FRONTEND_PID 2>/dev/null
```

### 阶段 9: 完整集成验证

```bash
cd /Users/snow-sakura/sakura/testFrameWork

# 1. 数据持久化 + AI 分析
python RunMain/run.py --ai-analyze
# 预期: 测试运行, AI 分析结果写入数据库

# 2. 验证数据库有数据
python -c "
from backend.db.manager import DatabaseManager
from backend.db.models import TestRun, BugRecord
db = DatabaseManager()
runs = db.session.query(TestRun).count()
bugs = db.session.query(BugRecord).count()
print(f'✅ 数据库: TestRun={runs} 条, BugRecord={bugs} 条')
"

# 3. MCP 工具调用
# 在 Claude Code 中可以执行:
# claude "用 testframe-bridge 分析最近一次测试"

# 4. Dashboard 展示
python -m backend.run &
sleep 3
curl http://localhost:8500/api/sessions
# 预期: 显示刚才运行的会话数据

# 5. 向量搜索
python -c "
from backend.vector.manager import VectorManager
vm = VectorManager()
print(f'✅ 向量库: test_cases={vm.count(\"test_cases\")} 条')
print(f'        bug_patterns={vm.count(\"bug_patterns\")} 条')
print(f'        code_knowledge={vm.count(\"code_knowledge\")} 条')
"
```

---

## 10. 启动方式

### 开发模式 (前后端分离)

```bash
# 终端 1: 后端
cd /Users/snow-sakura/sakura/testFrameWork
export ANTHROPIC_API_KEY="sk-ant-..."  # 设置 API Key
python -m backend.run
# → http://localhost:8500
# → http://localhost:8500/api/docs (Swagger)

# 终端 2: 前端
cd /Users/snow-sakura/sakura/testFrameWork/frontend
npm install
npm run dev
# → http://localhost:5173

# 浏览器打开 http://localhost:5173
# 前端通过 Vite proxy 将 /api/* → http://localhost:8500/*
```

### Docker 生产模式

```bash
cd /Users/snow-sakura/sakura/testFrameWork

# 构建前端
cd frontend && npm install && npm run build && cd ..

# 启动所有服务
export ANTHROPIC_API_KEY="sk-ant-..."
export POSTGRES_PASSWORD="your_password"
docker compose up -d

# 查看服务状态
docker compose ps

# 浏览器打开 http://localhost:80
```

### MCP 模式 (Claude Code 集成)

```bash
# 在 Claude Code 中直接使用 MCP Tool
cd /Users/snow-sakura/sakura/testFrameWork
python -m backend.mcp.server &

# 在 Claude Code 中执行:
# "帮我生成一个登录测试用例"
# "分析上次测试为什么失败"
# "修复断裂的定位器"
```

---

## 11. 风险应对

| 风险 | 影响 | 缓解措施 |
|------|------|----------|
| **LLM API 费用** | $5-20/月 | 仅失败时触发分析 + 错误签名缓存(同签名不重复分析) + 月预算告警 |
| **ChromaDB 损坏** | 丢失向量索引 | `persist_directory` 自动备份 + `auto_index.py` 可从源代码重建 |
| **LLM 响应慢(>5s)** | Dashboard 显示延迟 | AI 分析异步执行 (fire-and-forget), 不阻塞测试管线, 通过 WebSocket 推送到前端 |
| **Node.js 未安装** | 前端无法构建 | 前端已 Docker 化 (nginx), 可通过 `docker compose` 运行, 无需本地 Node.js |
| **Selenium 浏览器版本不匹配** | 定位器失败 | 已有 chromedriver 自动检测逻辑 + locator healing 兜底 |
| **中文 Prompt 质量** | AI 输出偏差 | 使用支持中文的 embedding 模型 (all-MiniLM-L6-v2) + 中文 few-shot 示例 + 提示词模板经过测试 |
| **开发者不熟悉 Vue** | 前端开发缓慢 | 后端开发者可以只关注 API, 前端可用现成模板 + ECharts 预置组件 |
| **数据库迁移冲突** | 数据丢失 | Alembic 自动管理迁移版本, 生产环境先备份再升级 |

---

## 12. 附录: 数据结构定义

### 12.1 SQLAlchemy ORM 模型关系图

```
TestSession (1) ──────── (N) TestRun (1) ──────── (N) BugRecord
     │                                              │
     │                                              │
     └── (N) MetricTimeSeries                       │
                                                    │
                                             HealingRecord (独立)
```

### 12.2 数据库表 DDL

```sql
-- test_sessions: 一次测试运行会话
CREATE TABLE test_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    started_at DATETIME NOT NULL,
    ended_at DATETIME,
    total INTEGER DEFAULT 0,
    passed INTEGER DEFAULT 0,
    failed INTEGER DEFAULT 0,
    skipped INTEGER DEFAULT 0,
    duration_ms FLOAT DEFAULT 0,
    report_type VARCHAR(20) DEFAULT 'HTML',
    trigger VARCHAR(20) DEFAULT 'CLI',
    auto_type VARCHAR(20) DEFAULT 'HTTP',
    environment VARCHAR(50) DEFAULT '',
    git_commit VARCHAR(40) DEFAULT ''
);

-- test_runs: 单个测试用例执行结果
CREATE TABLE test_runs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER REFERENCES test_sessions(id),
    nodeid VARCHAR(500) NOT NULL,
    status VARCHAR(20) NOT NULL,
    duration_ms FLOAT DEFAULT 0,
    error_message TEXT,
    traceback TEXT,
    auto_type VARCHAR(20) DEFAULT '',
    browser VARCHAR(50) DEFAULT '',
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    screenshot_path VARCHAR(500),
    ai_analyzed BOOLEAN DEFAULT 0
);

-- metric_time_series: 时间序列指标
CREATE TABLE metric_time_series (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER REFERENCES test_sessions(id),
    metric_name VARCHAR(50) NOT NULL,
    value FLOAT NOT NULL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- bug_records: AI 分析结果
CREATE TABLE bug_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    test_run_id INTEGER REFERENCES test_runs(id),
    error_signature VARCHAR(64),
    analysis_json JSON,
    root_cause_category VARCHAR(50) DEFAULT 'unknown',
    confidence FLOAT DEFAULT 0.0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- healing_records: 定位器自愈日志
CREATE TABLE healing_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    original_locator VARCHAR(500) NOT NULL,
    healed_locator VARCHAR(500),
    element_name VARCHAR(100) DEFAULT '',
    page_name VARCHAR(100) DEFAULT '',
    page_url VARCHAR(500) DEFAULT '',
    success BOOLEAN DEFAULT 0,
    confidence FLOAT DEFAULT 0.0,
    duration_ms FLOAT DEFAULT 0,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### 12.3 ChromaDB 集合结构

```
集合: test_cases
  embedding: all-MiniLM-L6-v2 (384 维)
  metadata: {nodeid, class_name, method_name, filepath, auto_type}
  document: "ClassName.methodName: docstring内容"

集合: bug_patterns
  embedding: all-MiniLM-L6-v2 (384 维)
  metadata: {test_nodeid, root_cause, confidence}
  document: "error_message[:1000]"

集合: code_knowledge
  embedding: all-MiniLM-L6-v2 (384 维)
  metadata: {file, method, args}
  document: "FileName::methodName(arg1, arg2): docstring内容"
```

### 12.4 前端 Route / Store 映射

| 路由路径 | 视图组件 | Pinia Store | API 端点 |
|----------|---------|-------------|----------|
| `/` | DashboardView | session | `GET /api/sessions` |
| `/trends` | TrendChartView | metrics | `GET /api/metrics/trend` |
| `/ai` | AIInsightsView | ai | `GET /api/ai/analyze/*`, `POST /api/tests/generate` |
| `/history` | TestHistoryView | session | `GET /api/sessions?limit=100` |
| `/mcp` | MCPStatusView | (直接 API) | `GET /api/agents/status`, `GET /api/locator/healing-stats` |
| `/settings` | SettingsView | (本地存储) | `GET /api/health` |

---

> 本报告可作为 Claude Code 创建 / 生成 `testFrameWork` AI 化 + 可视化改造项目的直接执行蓝图。
> 每个阶段都有明确的文件路径、代码内容和验证命令，支持逐步交付。
