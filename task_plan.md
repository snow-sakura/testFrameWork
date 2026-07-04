# 任务计划：AI对话式测试系统独立化

## 目标
将 `testFrameWork/` 中的 AI 对话式测试系统（`backend/` + `frontend/`）迁移到独立目录 `/Users/snow-sakura/sakura/testframe-ai/`，与原有自动化测试框架彻底解耦。

## 阶段

### 阶段 1: 评估现状
- [x] 确认 backend/ 和 frontend/ 中存在的文件
- [x] 确认 testFrameWork/ 根目录下的 AI 相关文件（Dockerfile, docker-compose.yml）
- [ ] 检查所有需要调整路径引用的文件

### 阶段 2: 创建新项目骨架
- [ ] 创建 `/Users/snow-sakura/sakura/testframe-ai/` 目录
- [ ] 复制 backend/ → 新目录
- [ ] 复制 frontend/ → 新目录
- [ ] 复制 docker-compose.yml, Dockerfile
- [ ] 创建 requirements.txt, .gitignore, README.md

### 阶段 3: 调整适配
- [ ] 检查并调整 backend/ 中的路径引用
- [ ] 检查 frontend/ 中的配置
- [ ] 确保新项目可独立运行

### 阶段 4: 清理原项目
- [ ] 从 testFrameWork/ 删除 backend/
- [ ] 从 testFrameWork/ 删除 frontend/
- [ ] 从 testFrameWork/ 删除 Dockerfile, docker-compose.yml（AI 相关部分）

## 决策记录

| 决策 | 选项 | 选择 | 原因 |
|------|------|------|------|
| 新目录名 | testframe-ai / ai-test-engine / ... | testframe-ai | 简洁，与 testFrameWork 呼应 |
| 迁移方式 | move / copy+delete | copy+delete | 先复制验证完整性再删除原目录 |
