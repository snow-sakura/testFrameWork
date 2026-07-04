# testFrameWork AI 对话式测试研发详细报告

> **版本**: v2.0  
> **核心理念**: 让现有框架的「接口/Web/App自动化」能力通过 **AI 对话** 直接可用  
> **底层业务逻辑**: 所有生成的测试代码使用现有框架的 BaseAutoHttp/BaseAutoWeb 等基类，零侵入

---

## 目录

1. [项目现状分析](#1-项目现状分析)
2. [整体架构设计](#2-整体架构设计)
3. [核心流程：对话式测试](#3-核心流程对话式测试)
4. [技术栈选型](#4-技术栈选型)
5. [完整目录结构](#5-完整目录结构)
6. [8阶段执行计划](#6-8阶段执行计划)
7. [文件产出清单](#7-文件产出清单)
8. [启动方式](#8-启动方式)
9. [完整用户旅程](#9-完整用户旅程)
10. [架构决策记录](#10-架构决策记录)
11. [验证清单](#11-验证清单)
12. [MCP 集成说明](#12-mcp-集成说明)
13. [风险与应对](#13-风险与应对)

---

## 1. 项目现状分析

### 现有框架能力

当前 `testFrameWork` 是一个成熟的分层自动化测试框架（约 3,200 行 Python 代码），支持三种自动化类型：

| 能力 | 基类 | 核心方法 | 数据层 |
|------|------|---------|--------|
| **API 测试** | `BaseAutoHttp(DataElement)` | `request_base(apiName, change_data)` | YAML 接口定义 |
| **Web 测试** | `BaseAutoWeb(DataElement)` | `find_element()`, `click()`, `send_keys()` | YAML 元素定位 |
| **Client 测试** | `BaseGuiAutoClient` | 图像识别 + pyautogui | 图片文件 |
| **数据驱动** | `DataDriver` | `get_case_data(文件名)` | YAML/Excel 数据 |
| **数据库** | `MySqlHelp` / `SqliteHelp` | `mysql_db_select(sql)` | 配置 INI |
| **配置** | `Config/配置文件.ini` | `AUTO_TYPE`, `TEST_PROJECT_NAME` | INI |
| **报告** | pytest-html / Allure | pytest hooks | HTML/XML |

### 差距分析

| 维度 | 现状 | 目标 |
|------|------|------|
| AI 集成 | 无 | Claude API + 对话式测试生成 |
| 可视化 | PyQt5 桌面端 | Vue 3 Web SPA |
| 交互方式 | 手动写代码 | 自然语言对话 |
| 代码生成 | 手动 | AI 自动生成框架兼容代码 |
| 断言 | 手动编写 | AI 自动生成智能断言 |
| 数据库 | 手动查询 | AI 代理查询 |
| 基础设施 | 无 | requirements.txt, Docker, CI/CD |
| MCP 协议 | 无 | FastMCP 桥梁 |

---

## 2. 整体架构设计

```
┌──────────────────────────────────────────────────────────────────────┐
│  前端 Vue 3 SPA (port:5173)             后端 FastAPI (port:8500)    │
│                                                                      │
│  ┌─────────────────────────┐   SSE    ┌──────────────────────────┐  │
│  │ AI Chat View (核心)     │◀────────▶│ ChatEngine               │  │
│  │ ┌────────────────────┐  │ 流式响应  │ ├ IntentClassifier       │  │
│  │ │ 消息气泡(MD渲染)   │  │          │ ├ FrameworkCodeGen       │  │
│  │ │ 代码高亮块         │  │          │ ├ TestExecutor           │  │
│  │ │ 测试结果卡片       │  │          │ └ LLMClient(Claude)     │  │
│  │ └────────────────────┘  │          └──────────────────────────┘  │
│  │                         │          ┌──────────────────────────┐  │
│  │ ┌────────────────────┐  │  REST    │ Agent 系统               │  │
│  │ │ Dashboard / 报告   │◀───────────▶│ ├ APITestAgent           │  │
│  │ │ 设置 / 工作台      │  │          │ ├ DataAgent(数据库)      │  │
│  │ └────────────────────┘  │          │ ├ AssertionAgent         │  │
│  └─────────────────────────┘          │ └ Orchestrator           │  │
│                                        └──────────────────────────┘  │
│                                         ┌──────────────────────────┐ │
│                                         │ 现有框架执行层(不变)      │ │
│                                         │ BaseAutoHttp / BaseAutoWeb│ │
│                                         │ MySqlHelp / pytest       │ │
│                                         └──────────────────────────┘ │
│                                         ┌──────────────────────────┐ │
│                                         │ MCP Server (port:8100)   │ │
│                                         │ ai_chat / run_test / ... │ │
│                                         └──────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────┘

通信契约: 前端 → 后端 = REST API + SSE Streaming
         后端 → 前端 = JSON 响应 + SSE 事件推送
         底层不变 = 所有生成代码调用现有框架 Base 类
```

---

## 3. 核心流程：对话式测试

### 用户输入 → 代码生成 → 执行 → 可视化

```
用户输入: "测试登录接口 POST /api/login，传 username=admin&password=123456"
                            │
                            ▼
┌─────────────────────────────────────────────────────┐
│ 1. IntentClassifier → api_test (confidence: 0.98)   │
│ 2. FrameworkCodeGen:                                │
│    a. 读取 Config/配置文件.ini → TEST_PROJECT_NAME  │
│    b. 检查 PageObject 是否存在                       │
│    c. 不存在 → 生成:                                 │
│       - Data/DataElement/auto_xxx/登录接口信息.yaml  │
│       - PageObject/auto_xxx/login_page.py           │
│       - Data/DataDriver/auto_xxx/测试数据.yaml       │
│       - TestSuits/auto_xxx/test_login.py            │
│ 3. TestExecutor: subprocess pytest -v ...           │
│ 4. 解析结果 → SSE 推送回前端                         │
└─────────────────────────────────────────────────────┘
                            │
                            ▼
前端展示: 🤖 正在分析请求... ✓ YAML ✓ 代码 ✓ 执行
         ✅ 测试通过! 断言: HTTP 200 | token 存在
```

### SSE 事件流格式

```
data: {"type": "thinking", "content": "正在分析您的请求..."}
data: {"type": "code", "content": "生成的 Python 代码..."}
data: {"type": "executing", "content": "正在执行测试..."}
data: {"type": "result", "content": {"status": "passed", "duration_ms": 1250}}
data: {"type": "done", "content": ""}
```

---

## 4. 技术栈选型

### 后端 (Python)

| 技术 | 版本 | 用途 |
|------|------|------|
| FastAPI | ≥0.104 | REST API + SSE streaming |
| uvicorn | ≥0.24 | ASGI 服务器 |
| Anthropic SDK | ≥0.30 | Claude API 调用 |
| ChromaDB | ≥0.4 | 向量知识库 |
| sentence-transformers | ≥2.2 | 中文 Embedding |
| SQLAlchemy | ≥2.0 | ORM (可选) |
| LangGraph | ≥0.0.20 | Agent 编排 (可选) |
| mcp[cli] | ≥1.0 | MCP 协议服务器 |

### 前端 (TypeScript)

| 技术 | 用途 |
|------|------|
| Vue 3 + Vite | SPA 框架 |
| Pinia | 状态管理 |
| Element Plus | UI 组件库 |
| ECharts | 图表可视化 |
| marked + highlight.js | Markdown + 代码高亮 |
| Axios + EventSource | HTTP + SSE 通信 |

### 基础设施

| 技术 | 用途 |
|------|------|
| Docker + docker-compose | 容器化部署 |
| Nginx | 前端静态服务 + 反向代理 |

---

## 5. 完整目录结构

```
testFrameWork/
├── (现有框架: Base/ PageObject/ TestSuits/ RunMain/ ExtTools/ Config/ Data/ ...)
│
├── backend/                     # ★ AI 后端
│   ├── __init__.py
│   ├── main.py                  # FastAPI 入口 + CORS + 路由注册
│   ├── run.py                   # uvicorn 启动: python -m backend.run
│   │
│   ├── chat/                    # 核心: 对话引擎
│   │   ├── __init__.py
│   │   ├── engine.py            # ChatEngine: 对话主循环
│   │   ├── intent.py            # IntentClassifier: LLM 意图分类
│   │   ├── code_gen.py          # FrameworkCodeGen: 框架感知代码生成
│   │   └── executor.py          # TestExecutor: 写文件→pytest→收集结果
│   │
│   ├── agents/                  # 专业 Agent
│   │   ├── __init__.py
│   │   ├── base.py              # BaseAgent 抽象基类
│   │   ├── api_test_agent.py    # API 测试专家
│   │   ├── assertion_agent.py   # 智能断言专家
│   │   ├── data_agent.py        # 数据/数据库专家
│   │   └── orchestrator.py      # Agent 编排器
│   │
│   ├── api/                     # REST API 路由
│   │   ├── __init__.py
│   │   ├── health.py            # GET /api/health
│   │   ├── chat.py              # POST /api/chat (SSE streaming)
│   │   ├── projects.py          # GET /api/projects
│   │   ├── tests.py             # POST /api/tests/generate|run
│   │   ├── database.py          # POST /api/database/query
│   │   └── reports.py           # GET /api/reports
│   │
│   ├── schema/                  # Pydantic 模型
│   │   ├── __init__.py
│   │   ├── chat.py
│   │   ├── tests.py
│   │   └── database.py
│   │
│   ├── vector/                  # 向量知识库
│   │   ├── __init__.py
│   │   ├── manager.py           # ChromaDB 管理器
│   │   └── indexer.py           # 源码 AST 索引器
│   │
│   ├── llm/                     # LLM 客户端
│   │   ├── __init__.py
│   │   └── client.py            # Anthropic SDK 封装
│   │
│   ├── mcp/                     # MCP 服务器
│   │   ├── __init__.py
│   │   └── server.py            # FastMCP (port:8100)
│   │
│   └── prompts/                 # Prompt 模板
│       ├── __init__.py
│       └── chat/
│           ├── system.yaml      # AI 系统提示词 (框架知识)
│           ├── intent.yaml      # 意图分类提示词
│           └── agents/
│               └── code_gen.yaml # 代码生成规则
│
├── frontend/                    # ★ Vue 3 前端
│   ├── package.json
│   ├── vite.config.ts           # 代理 /api → backend:8500
│   ├── tsconfig.json
│   ├── index.html
│   ├── Dockerfile
│   ├── .env.development
│   └── src/
│       ├── main.ts              # Vue 应用入口
│       ├── App.vue              # 布局 (侧边栏 + 路由视图)
│       ├── env.d.ts             # 类型声明
│       ├── router/index.ts      # 路由: /chat /dashboard /reports /settings
│       ├── api/client.ts        # axios + SSE 流式调用
│       └── views/
│           ├── ChatView.vue     # 核心: 对话式测试界面
│           ├── DashboardView.vue # 仪表盘
│           ├── ReportView.vue   # 报告中心
│           └── SettingsView.vue # 设置
│
├── .gitignore
├── requirements.txt             # 全部 Python 依赖
├── .env.example                 # 环境变量模板
├── Dockerfile                   # 后端容器
├── docker-compose.yml           # 多服务编排
├── .mcp.json                    # MCP 配置 (含 testframe-bridge)
│
└── AI对话式测试研发详细报告.md    # 本文件
```

---

## 6. 8阶段执行计划

### 阶段 0: 基础设施 ✓ (已完成)

| 文件 | 状态 |
|------|------|
| `.gitignore` | ✓ 已创建 |
| `requirements.txt` | ✓ 已创建 |
| `.env.example` | ✓ 已创建 |
| `Dockerfile` | ✓ 已创建 |
| `docker-compose.yml` | ✓ 已创建 |
| `.mcp.json` | ✓ 已更新 |

### 阶段 1: 框架知识库 ✓ (已完成)

| 文件 | 状态 |
|------|------|
| `backend/prompts/chat/system.yaml` | ✓ AI 系统提示词：完整描述 BaseAutoHttp/BaseAutoWeb/DataDriver/MySqlHelp API |
| `backend/prompts/chat/intent.yaml` | ✓ 意图分类：api_test/web_test/database_query 等 8 类 |
| `backend/prompts/agents/code_gen.yaml` | ✓ 代码生成规则：必须使用现有框架 |
| `backend/vector/manager.py` | ✓ ChromaDB 管理器（3 个集合） |
| `backend/vector/indexer.py` | ✓ AST 源码索引器 |

### 阶段 2: AI 对话引擎 ✓ (已完成)

| 文件 | 状态 |
|------|------|
| `backend/llm/client.py` | ✓ Anthropic SDK 封装（sync/async/streaming/tool-use） |
| `backend/chat/engine.py` | ✓ ChatEngine：对话主循环 |
| `backend/chat/intent.py` | ✓ IntentClassifier：LLM 意图分类 |
| `backend/chat/code_gen.py` | ✓ FrameworkCodeGen：生成 YAML + PageObject + 测试数据 + 测试套件 |
| `backend/chat/executor.py` | ✓ TestExecutor：写文件 → pytest → 收集结果 + 数据库查询 |

### 阶段 3: 专业 Agent 系统 ✓ (已完成)

| 文件 | 状态 |
|------|------|
| `backend/agents/base.py` | ✓ BaseAgent 抽象基类 |
| `backend/agents/api_test_agent.py` | ✓ API 测试专家 |
| `backend/agents/assertion_agent.py` | ✓ 智能断言专家 |
| `backend/agents/data_agent.py` | ✓ 数据/数据库专家 |
| `backend/agents/orchestrator.py` | ✓ Agent 编排器 |

### 阶段 4: 后端 API + WebSocket ✓ (已完成)

| 端点 | 说明 |
|------|------|
| `GET /api/health` | 健康检查 |
| `POST /api/chat` | AI 对话（SSE streaming） |
| `GET /api/projects` | 项目配置列表 |
| `POST /api/tests/generate` | 触发 AI 测试生成 |
| `POST /api/tests/run` | 执行测试 |
| `GET /api/tests/list` | 列出已生成测试 |
| `GET /api/reports` | 报告列表 |
| `POST /api/database/query` | 数据库查询 |

### 阶段 5: 前端 Vue 3 SPA ✓ (已完成)

| 文件 | 说明 |
|------|------|
| `ChatView.vue` | 核心对话界面（消息气泡 + 代码高亮 + 测试结果卡片） |
| `DashboardView.vue` | 仪表盘（统计卡片 + 项目配置） |
| `ReportView.vue` | 报告中心 |
| `SettingsView.vue` | 设置（API Key 管理 + 使用说明） |
| `router/index.ts` | 路由配置 |
| `api/client.ts` | axios + SSE 客户端 |

### 阶段 6: 智能断言引擎 ✓ (已完成)

- `assertion_agent.py` 支持 HTTP Status / JSON Field / Text Contains / Schema / 数据库 / 响应时间断言
- AI 自动分析响应结构生成断言表达式

### 阶段 7: MCP 集成 ✓ (已完成)

| Tool | 说明 |
|------|------|
| `ai_chat(message)` | AI 对话式测试 |
| `generate_api_test(api_spec)` | 生成 API 测试 |
| `run_test(test_path)` | 执行测试 |
| `query_database(sql)` | 数据库查询 |
| `get_framework_info()` | 框架信息 |

### 阶段 8: 可视化 Dashboard ✓ (已完成)

- 统计卡片：总测试项目 / AI 生成测试数 / 最近执行 / 数据库状态
- 报告列表：历史报告查看
- 设置页面：API Key 配置 + 使用说明

---

## 7. 文件产出清单

### 基础设施 (6 个文件)

| 文件 | 行数 |
|------|------|
| `.gitignore` | 28 |
| `requirements.txt` | 42 |
| `.env.example` | 18 |
| `Dockerfile` | 18 |
| `docker-compose.yml` | 45 |
| `.mcp.json` | +3 行（更新）|

### 后端 (20 个文件, ~1200 行)

| 分类 | 文件 | 行数 |
|------|------|------|
| 入口 | `backend/main.py`, `backend/run.py` | 46 |
| LLM | `backend/llm/client.py` | 110 |
| Chat Engine | `chat/engine.py`, `intent.py`, `code_gen.py`, `executor.py` | 420 |
| Agents | `agents/base.py`, `api_test_agent.py`, `assertion_agent.py`, `data_agent.py`, `orchestrator.py` | 120 |
| API | `api/health.py`, `chat.py`, `projects.py`, `tests.py`, `database.py`, `reports.py` | 180 |
| Schema | `schema/chat.py`, `tests.py`, `database.py` | 30 |
| Vector | `vector/manager.py`, `indexer.py` | 130 |
| MCP | `mcp/server.py` | 110 |
| Prompts | `prompts/chat/system.yaml`, `intent.yaml`, `agents/code_gen.yaml` | 80 |

### 前端 (10 个文件, ~400 行)

| 文件 | 行数 |
|------|------|
| `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html` | 30 |
| `src/main.ts`, `App.vue`, `env.d.ts` | 60 |
| `src/router/index.ts` | 30 |
| `src/api/client.ts` | 60 |
| `src/views/ChatView.vue` | 180 |
| `src/views/DashboardView.vue`, `ReportView.vue`, `SettingsView.vue` | 60 |
| `Dockerfile`, `.env.development` | 10 |

### 总计: 约 36 个文件, ~1,600 行 — 现有框架零修改

---

## 8. 启动方式

### 开发模式

```bash
# 终端 1: 启动后端
cd /Users/snow-sakura/sakura/testFrameWork
pip install --break-system-packages -r requirements.txt
python -m backend.run
# → http://localhost:8500

# 终端 2: 启动前端 (需要 Node.js 18+)
cd /Users/snow-sakura/sakura/testFrameWork/frontend
npm install
npm run dev
# → http://localhost:5173

# 浏览器打开 http://localhost:5173
# 在 AI 对话测试页面输入测试需求
```

### Docker 模式

```bash
cd /Users/snow-sakura/sakura/testFrameWork
docker compose up -d
# → http://localhost:8500 (后端+前端)
```

### Claude Code MCP 模式

在 Claude Code 中直接调用：
```
# 查看框架信息
get_framework_info

# 对话式测试
ai_chat 测试登录接口 POST /api/login，传 username=admin

# 生成 API 测试
generate_api_test "POST /api/login with username and password" "status_code == 200"
```

---

## 9. 完整用户旅程

### 场景 1: API 接口测试

**用户输入**: `"测试登录接口，POST /api/login，传 username=admin&password=123456"`

**系统处理**:
1. `IntentClassifier` → api_test (confidence: 0.98)
2. `FrameworkCodeGen` 读取配置 → 生成 4 个文件:
   - `Data/DataElement/auto_xxx/登录接口信息.yaml`
   - `PageObject/auto_xxx/login_page.py`
   - `Data/DataDriver/YamlDriver/auto_xxx/测试数据.yaml`
   - `TestSuits/auto_xxx/test_login.py`
3. `TestExecutor` → subprocess pytest 执行
4. 解析结果 → SSE 推送到前端

**前端展示**:
```
🤖 正在分析请求...
📄 生成 YAML 接口定义 ✓
📄 生成 PageObject 代码 ✓
▶️ 执行测试中...
✅ 测试通过! 耗时: 1.25s
📊 断言: HTTP 200 ✓ | token 存在 ✓
```

### 场景 2: 数据库查询

**用户输入**: `"查一下用户表有多少条记录"`

**系统处理**:
1. `IntentClassifier` → database_query
2. `DataAgent` → 读取配置数据库段 → 执行 SQL
3. 返回结果

**前端展示**:
```
🤖 正在查询数据库...
📊 查询结果: [{"id":1, "username":"admin", "role":"admin"}, ...]
共 5 条记录
```

### 场景 3: 带数据库断言的 API 测试

**用户输入**: `"测试创建文章 API，然后查数据库确认"`

**系统处理**:
1. 生成 API 测试代码
2. 额外生成数据库断言（MySqlHelp 查询）
3. 执行 → 返回 API 结果 + 数据库验证结果

---

## 10. 架构决策记录

| # | 决策 | 选择 | 理由 |
|---|------|------|------|
| 1 | AI 对话方式 | SSE streaming (POST /api/chat) | 一问一答模式，浏览器原生 EventSource 支持，比 WebSocket 更简单 |
| 2 | 代码生成策略 | 直接写文件到现有框架目录 | 生成的测试完全兼容现有框架，可被 RunMain/run.py 直接调用 |
| 3 | 意图分类 | LLM-based (prompt) | 比规则引擎更灵活，能处理自然语言的多样性 |
| 4 | 现有框架修改 | 零侵入 | 所有新增代码在 backend/ 和 frontend/，不动原有任何文件 |
| 5 | 断言生成 | AI 自动分析响应结构 | 支持 status_code / JSON field / text / schema / 数据库断言 |
| 6 | 前端 UI 库 | Element Plus | 成熟的 Vue 3 组件库，表格/表单/对话框开箱即用 |
| 7 | MCP 协议 | FastMCP 独立进程 | Claude Code 原生协议，保持后端独立运行 |
| 8 | 向量库 | ChromaDB + all-MiniLM-L6-v2 | 本地持久化，CPU 可用，支持中文 |
| 9 | LLM 容错 | try/except 优雅降级 | 无 API key 时框架核心功能仍可用 |

---

## 11. 验证清单

```bash
# 验证后端可导入
cd /Users/snow-sakura/sakura/testFrameWork
python -c "
from backend.chat.intent import IntentClassifier
from backend.chat.code_gen import FrameworkCodeGen
from backend.chat.executor import TestExecutor
from backend.vector.manager import VectorManager
from backend.agents.api_test_agent import APITestAgent
from backend.agents.assertion_agent import AssertionAgent
from backend.agents.data_agent import DataAgent
from backend.agents.orchestrator import Orchestrator
print('✓ 全部后端模块导入成功')
"

# 验证代码生成器
python -c "
from backend.chat.code_gen import FrameworkCodeGen
cg = FrameworkCodeGen()
result = cg.generate_api_test('测试登录接口 POST /api/login')
print(f'✓ 生成 {len(result[\"files\"])} 个文件')
for f in result['files']: print(f'  - {f}')
"

# 验证后端可启动
python -m backend.run &
sleep 2
curl http://localhost:8500/api/health

# 验证 MCP 服务器可加载
python -c "from backend.mcp.server import mcp; print('✓ MCP 服务器')"

# 验证前端配置
cd frontend && node -e "const p = require('./package.json'); console.log('✓ 前端:', p.name, p.version)"
```

---

## 12. MCP 集成说明

`backend/mcp/server.py` 使用 FastMCP 创建了 5 个工具，通过 `.mcp.json` 注册后，Claude Code 可以直接调用：

```json
{
  "testframe-bridge": {
    "command": "python",
    "args": ["-m", "backend.mcp.server"],
    "env": {
      "ANTHROPIC_API_KEY": "${ANTHROPIC_API_KEY}"
    }
  }
}
```

**在 Claude Code 中使用**:
```bash
# 直接调用 MCP 工具
claude "用 testframe-bridge 的 ai_chat 工具测试登录接口"

# 或在对话中使用
claude "帮我查一下项目配置"
# (自动调用 get_framework_info)
```

**各工具说明**:

| 工具 | 输入 | 输出 | 典型用法 |
|------|------|------|---------|
| `ai_chat` | message: str | 测试结果 | "测试登录接口 POST /api/login" |
| `generate_api_test` | api_spec, assertions | 生成的文件列表+代码 | 输入 API 描述和断言 |
| `run_test` | test_path | 执行结果 | 传入测试文件路径 |
| `query_database` | sql | 查询结果 JSON | "SELECT * FROM users" |
| `get_framework_info` | 无 | 配置信息+项目列表 | 快速查看框架状态 |

---

## 13. 风险与应对

| 风险 | 影响 | 缓解措施 |
|------|------|---------|
| AI 生成代码 import 路径错误 | 测试无法执行 | `code_gen.py` 使用框架实际包结构生成 import |
| 生成的测试语法错误 | pytest 失败 | 生成后先 `pytest --collect-only` 验证语法 |
| LLM API 调用慢 (>5s) | 对话响应延迟 | SSE streaming + thinking step 让用户感知进度 |
| Anthropic API Key 缺失 | AI 功能不可用 | LLMClient 的 try/except 优雅降级 |
| AI 幻觉生成错误断言 | 测试误判 | assertion_agent 专门处理 + 可人工确认 |
| ChromaDB 未安装 | 向量搜索不可用 | VectorManager 的 HAS_CHROMA 检查 + 降级到纯 prompt 模式 |
| Node.js 未安装 | 前端无法运行 | 前端 Docker 化 (nginx) 备选 |
| 用户输入的测试数据敏感 | 隐私风险 | 所有数据在本地处理，LLM 请求在 Anthropic API 处理 |

---

> **本报告完整代码已在项目中实现，可直接在 Claude Code 中执行使用**
> 
> 快速开始: `cd testFrameWork && python -m backend.run` 然后打开 `http://localhost:5173`
