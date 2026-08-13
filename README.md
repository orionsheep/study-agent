# 学习画布 Agent

> 以无限画布为核心的 AI 学习系统。输入任意主题，Planner Agent 自动拆解为 5-8 个学习模块，点击模块可展开详细解释、练习题或 Mermaid 图示，所有内容由 Agent 直接写回画布节点。

## 架构概览

```
用户 → 输入主题 → Planner Agent（硅基流动 LLM）
                    ↓ Canvas Action Protocol (JSON)
                    ↓ 写回 React Flow 节点
                    ↓ 持久化 PostgreSQL (Drizzle ORM)
用户 → 点击节点 → Explainer / Quiz / Visualizer Agent
                    ↓ 同上写回画布
```

## 快速开始

### 1. 安装依赖

```bash
bun install
```

### 2. 配置环境变量

复制 `.env.example` 为 `.env`，填入以下变量：

| 变量 | 说明 | 获取方式 |
|-----|------|---------|
| `DATABASE_URL` | PostgreSQL 连接串 | Eazo 平台自动注入 |
| `SILICONFLOW_API_KEY` | 硅基流动 API Key | https://siliconflow.cn |
| `SILICONFLOW_BASE_URL` | API 基础地址（默认已填） | `https://api.siliconflow.cn/v1` |
| `EAZO_PRIVATE_KEY` | Eazo 平台认证密钥 | Eazo 平台自动注入 |

### 3. 初始化数据库

```bash
bun run db:push
```

### 4. 启动开发服务器

```bash
bun dev
```

访问 http://localhost:3000

## 核心功能

- **无限画布**：基于 React Flow，支持拖拽、缩放、平移
- **Planner Agent**：输入主题自动生成 6 个模块节点（环形布局）
- **Explainer Agent**：展开详细解释 + 示例 + 常见误区
- **Quiz Agent**：生成 3 道练习题（概念/应用/纠错）
- **Visualizer Agent**：生成 Mermaid 流程图/时序图
- **Canvas Action Protocol**：Agent 输出结构化 JSON 操作，直接写回画布
- **持久化**：画布、节点、边保存到 PostgreSQL

## Agent 切换 LLM

默认使用硅基流动 `Qwen/Qwen2.5-72B-Instruct`。
修改 `src/lib/agents/planner.ts` 和 `src/lib/agents/explainer.ts` 中 `callAI` 函数的 `model` 字段即可切换。

降级 Mock 模式（无需 API Key）：

```bash
MOCK_AGENT=true bun dev
```

## Canvas Action Protocol

Agent 输出的标准 JSON 格式：

```json
{
  "type": "canvas.patch",
  "agent_status": "done",
  "triggered_by": "parent-node-id",
  "actions": [
    {
      "op": "create_node",
      "id": "explanation-xxx-123",
      "node_type": "explanation",
      "title": "解释：Self-Attention",
      "position": { "x": 0, "y": 0 },
      "payload": { "explanation": "...", "examples": [...], "misconceptions": [...] }
    },
    {
      "op": "connect",
      "from": "module-transformer-2",
      "to": "explanation-xxx-123",
      "label": "解释"
    }
  ]
}
```

## 节点类型

| 类型 | 颜色 | 内容 |
|-----|------|------|
| `concept` | 深紫 | 主题标题 + 摘要 |
| `module` | 蓝色 | 模块名 + key_points + 操作按钮 |
| `explanation` | 绿色 | 详细解释 + 示例 + 误区 |
| `visual` | 橙色 | Mermaid 图表 |
| `quiz` | 粉色 | 3 道练习题（可展开答案）|

## API 路由

| 路由 | 方法 | 说明 |
|-----|------|------|
| `/api/agent/plan` | POST | 创建新画布 + Planner Agent |
| `/api/agent/expand` | POST | 展开节点（解释/练习/图示）|
| `/api/boards` | GET/POST | 列出/创建画布 |
| `/api/boards/:id` | GET/PATCH/DELETE | 获取/更新/删除画布 |
| `/api/mcp` | GET/POST | MCP Server（AI Agent 接入）|

## MCP 工具

通过 `/api/mcp` 暴露以下工具，任何 MCP 兼容 Agent 可直接调用：

- `list_boards` — 列出所有画布
- `get_board` — 获取画布完整内容
- `create_learning_canvas` — 为主题创建画布
- `expand_node` — 展开节点内容
- `delete_board` — 删除画布

## 扩展到其他领域

修改 Planner 提示词和节点类型即可迁移到：
- 研究分析（假设/方法/证据/结论）
- 产品设计（用户故事/痛点/方案/竞品）
- 数据分析（假设/SQL/可视化/洞察）
- 营销策划（目标/受众/渠道/内容/指标）

架构文档见 `ARCHITECTURE.md`。
