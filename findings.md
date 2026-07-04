# 研究发现

## 文件分布

### testFrameWork/ 下的 AI 相关文件

**backend/** (35 个源文件):
- `backend/main.py` — FastAPI 入口
- `backend/run.py` — uvicorn 启动
- `backend/chat/` — 对话引擎 (engine.py, intent.py, code_gen.py, executor.py)
- `backend/agents/` — 专业 Agent (base.py, api_test_agent.py, assertion_agent.py, data_agent.py, orchestrator.py)
- `backend/api/` — REST 路由 (chat.py, tests.py, projects.py, reports.py, database.py, health.py)
- `backend/schema/` — Pydantic 模型 (chat.py, tests.py, database.py)
- `backend/llm/` — LLM 客户端 (client.py)
- `backend/vector/` — 向量知识库 (manager.py, indexer.py)
- `backend/mcp/` — MCP 服务器 (server.py)
- `backend/prompts/` — Prompt 模板 (chat/system.yaml, intent.yaml, agents/code_gen.yaml)
- `backend/db/`, `backend/ws/` — 数据库和 WebSocket

**frontend/** (14 个文件):
- Vue 3 + TypeScript SPA 项目
- 4 个视图: ChatView, DashboardView, ReportView, SettingsView
- router, API client, main.ts, App.vue

**根目录**:
- `Dockerfile` — 可能包含 backend 和 frontend 的构建
- `docker-compose.yml` — 编排服务

### 需要检查的关键引用
- backend/main.py 中是否有对 testFrameWork/ 其他目录的引用
- 框架知识库是否硬编码了路径
- executor.py 执行测试时是否指向 testFrameWork 路径
