# 学习画布 Agent — 完整技术方案

---

## 一、现有开源项目适配评估

| 维度 | **Dim0** | **tldraw agent-template** | **DeepDiagram** | **LearnHouse** | **AFFiNE** |
|------|---------|--------------------------|----------------|---------------|----------|
| 无限画布 | ✅ 自研无限画布，支持 notes/docs/code/widgets | ✅ tldraw 原生无限画布，最成熟 | ❌ 只有图表渲染，无画布交互 | ❌ 页面式 LMS，非画布 | ✅ docs + whiteboard 双模式，BlockSuite 渲染 |
| Agent 读写画布 | ✅ Agent 可读 board 状态、写回 notes/mindmap | ✅ 读取 selection/viewport/shapes/screenshot，执行 create/update/delete | ❌ 只生成图表不写画布 | ❌ AI 只做问答，不写板 | ⚠️ AFFiNE AI 会写文档块，但无结构化 Protocol |
| 学习场景支持 | ⚠️ 通用 thinking canvas，无学习业务层 | ❌ 纯画布工具，无学习数据结构 | ⚠️ 知识可视化，无练习/测验/进度 | ✅ 课程/作业/学习系统完整 | ⚠️ 知识库+文档，无学习流程 |
| 可视化生成 | ⚠️ 支持 mermaid/widgets，不支持 ECharts | ⚠️ 可用 embed shape，需自定义 | ✅ Mermaid + ECharts + MindMap 原生支持 | ❌ 无图表生成 | ✅ Mermaid + 图表渲染内置 |
| Agent 架构成熟度 | ⚠️ 单 Agent 顺序执行，无编排层 | ⚠️ 单 Agent + tools 模式，无多 Agent | ⚠️ 多图表类型但顺序管道 | ❌ 无 Agent 架构 | ⚠️ AFFiNE AI 单一接入点 |
| 改造为目标产品成本 | 中等：画布基础好，需重写业务层 + Agent 编排 | 高：tldraw API 低层，需大量自定义 shape + 学习业务 | 高：仅图表生成，缺画布交互和学习体系 | 极高：LMS 架构完全不同，需推倒重建画布层 | 极高：BlockSuite 复杂，AI 层难以替换 |
| 推荐用途 | 参考 board 状态管理 + Agent 写回协议设计 | 参考 canvas snapshot、shape schema、agent tool 设计 | 直接借用 Mermaid/ECharts 生成 prompt 模板 | 借用学习内容数据模型（课程/模块/练习） | 参考 block 类型设计和 AI 内容注入方式 |

**结论：五个项目均不能直接使用，推荐自建，吸收 Dim0 的 Agent-canvas 协议思路 + DeepDiagram 的可视化生成 + LearnHouse 的学习业务层。**

---

## 二、推荐架构

### 系统分层图

```
┌─────────────────────────────────────────────────┐
│                   浏览器 / Eazo WebView            │
│  ┌───────────────────────────────────────────┐  │
│  │         无限画布（React Flow）                │  │
│  │  concept-node  module-node  visual-node   │  │
│  │  explanation-node  quiz-node  edge        │  │
│  │  ContextMenu → CanvasAction trigger       │  │
│  └─────────────────┬─────────────────────────┘  │
│                    │ HTTP / SSE                    │
│  ┌─────────────────▼─────────────────────────┐  │
│  │         Next.js App Router (API Routes)    │  │
│  │  /api/agent/plan   /api/agent/expand       │  │
│  │  /api/agent/visual /api/agent/quiz         │  │
│  │  /api/boards       /api/boards/:id         │  │
│  └────┬────────┬─────────────┬───────────────┘  │
│       │        │             │                    │
└───────┼────────┼─────────────┼────────────────────┘
        │        │             │
   ┌────▼──┐ ┌──▼───┐  ┌──────▼──────┐
   │ Drizzle│ │@eazo/│  │ Agent       │
   │  ORM  │ │sdk AI│  │ Runtime     │
   │  +    │ │(AWS  │  │ (多 Agent   │
   │  PG   │ │Bedrock│  │  编排层)    │
   └───────┘ └──────┘  └─────────────┘
```

### 前端模块

```
src/
├── app/
│   ├── page.tsx                    # 主画布页（全屏）
│   └── api/
│       ├── boards/route.ts         # POST list / GET list
│       ├── boards/[id]/route.ts    # GET / PATCH / DELETE
│       ├── agent/
│       │   ├── plan/route.ts       # Planner Agent
│       │   ├── expand/route.ts     # Expander（Explainer + Quiz + Visual）
│       │   ├── visual/route.ts     # Visualizer Agent
│       │   └── quiz/route.ts       # Quiz Agent
│       └── mcp/route.ts            # MCP Server
├── components/
│   ├── canvas/
│   │   ├── LearningCanvas.tsx      # React Flow 画布主组件
│   │   ├── nodes/
│   │   │   ├── ConceptNode.tsx     # 中心概念节点
│   │   │   ├── ModuleNode.tsx      # 模块节点（含操作按钮）
│   │   │   ├── ExplanationNode.tsx # 解释展开节点
│   │   │   ├── VisualNode.tsx      # Mermaid 图表节点
│   │   │   └── QuizNode.tsx        # 练习题节点
│   │   ├── edges/
│   │   │   └── LearningEdge.tsx    # 带标签的连接线
│   │   ├── NodeContextMenu.tsx     # 右键操作菜单
│   │   └── AgentStatusBar.tsx      # Agent 执行状态栏
│   └── ui/                         # shadcn/ui 组件
├── lib/
│   ├── db/
│   │   ├── schema/boards.ts        # boards / nodes / edges 表
│   │   └── queries/boards.ts       # CRUD 操作
│   ├── agents/
│   │   ├── planner.ts              # Planner Agent
│   │   ├── explainer.ts            # Explainer Agent
│   │   ├── visualizer.ts           # Visualizer Agent
│   │   ├── quiz.ts                 # Quiz Agent
│   │   ├── critic.ts               # Critic Agent
│   │   └── orchestrator.ts         # 多 Agent 编排
│   ├── canvas-protocol.ts          # Canvas Action Protocol 类型定义
│   └── mcp/
│       └── server.ts               # MCP 工具注册
└── stores/
    └── canvasStore.ts              # Zustand 画布状态管理
```

### Canvas Action Protocol

Agent 输出必须符合此协议，前端解析后执行对应的 React Flow 操作：

```typescript
type NodeType = 'concept' | 'module' | 'explanation' | 'visual' | 'quiz' | 'resource';
type AgentStatus = 'planning' | 'generating' | 'reviewing' | 'done' | 'failed';

interface CanvasPatch {
  type: 'canvas.patch';
  agent_status: AgentStatus;
  actions: CanvasAction[];
}

type CanvasAction =
  | { op: 'create_node'; id: string; node_type: NodeType; title: string;
      position: { x: number; y: number }; payload: NodePayload }
  | { op: 'update_node'; id: string; payload: Partial<NodePayload> }
  | { op: 'delete_node'; id: string }
  | { op: 'connect'; from: string; to: string; label?: string }
  | { op: 'set_status'; node_id: string; status: AgentStatus };

interface NodePayload {
  summary?: string;
  explanation?: string;
  key_points?: string[];
  examples?: string[];
  misconceptions?: string[];
  exercises?: Exercise[];
  mermaid?: string;
  echarts_config?: object;
  resources?: Resource[];
  difficulty?: 'beginner' | 'intermediate' | 'advanced';
  mastered?: boolean;
}
```

### 数据模型

```sql
-- 画布表
boards (
  id UUID PRIMARY KEY,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  topic TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)

-- 节点表
canvas_nodes (
  id TEXT PRIMARY KEY,          -- 前端生成的 stable ID
  board_id UUID REFERENCES boards(id),
  node_type TEXT NOT NULL,      -- concept/module/explanation/visual/quiz
  title TEXT NOT NULL,
  position_x FLOAT,
  position_y FLOAT,
  payload JSONB,                -- NodePayload JSON
  agent_status TEXT,            -- planning/generating/done/failed
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)

-- 边表
canvas_edges (
  id TEXT PRIMARY KEY,
  board_id UUID REFERENCES boards(id),
  source_id TEXT,
  target_id TEXT,
  label TEXT,
  created_at TIMESTAMPTZ
)
```

### 节点类型设计

| 节点类型 | 颜色 | 包含内容 | 可触发操作 |
|---------|------|---------|-----------|
| `concept` | 深紫 | 主题标题 + 简介 | 展开模块、全部重生成 |
| `module` | 蓝 | 模块名 + key_points | 展开解释、生成例子、生成图示、生成练习 |
| `explanation` | 绿 | 详细解释 + examples + misconceptions | 简化、追问、标记已掌握 |
| `visual` | 橙 | Mermaid 图表 | 重生成、换类型 |
| `quiz` | 红/粉 | 练习题 + 答案 | 显示答案、重生成、标记完成 |
| `resource` | 灰 | 参考资料列表 | 打开链接 |

---

## 三、MVP 功能范围（2 周）

### 必须做
- [x] 无限画布基础（React Flow，可拖拽/缩放/平移）
- [x] 5 种节点类型渲染
- [x] 输入主题 → Planner Agent → 生成中心节点 + 模块节点布局
- [x] 点击模块节点 → 展开 Explainer Agent → 生成解释节点
- [x] 点击节点 → 右键菜单（展开/练习/图示）
- [x] Agent 执行状态可视化（规划中/生成中/完成/失败）
- [x] Canvas Action Protocol（结构化写回画布）
- [x] 画布持久化（Postgres via Drizzle）
- [x] Mock LLM 模式（可快速切换到真实 LLM）

### 可以延后
- [ ] Visualizer Agent（Mermaid 图表渲染）
- [ ] Quiz Agent（练习题生成）
- [ ] Critic Agent（内容审查）
- [ ] 多画布管理（board 列表页）
- [ ] 节点连线自定义标签
- [ ] 移动端适配

### 暂不做
- [ ] 实时协作（WebSocket）
- [ ] 语义检索（pgvector）
- [ ] 语音输入
- [ ] 导出（PDF/PNG/Notion）
- [ ] 用户分享功能

---

## 四、关键 API 设计

### 画布 CRUD

```
POST   /api/boards              → 创建画布，返回 { id, title }
GET    /api/boards              → 列出当前用户所有画布
GET    /api/boards/:id          → 获取画布（含所有节点+边）
PATCH  /api/boards/:id          → 更新画布元数据 + 节点/边批量同步
DELETE /api/boards/:id          → 删除画布
```

### Agent 路由

```
POST /api/agent/plan
Body: { board_id: string, topic: string }
Returns: CanvasPatch  // 包含 concept 节点 + 5-8 个 module 节点

POST /api/agent/expand
Body: { board_id: string, node_id: string, node_type: string, title: string,
        existing_context: string[], expand_type: 'explanation'|'quiz'|'visual' }
Returns: CanvasPatch  // 包含展开后的子节点

POST /api/agent/visual
Body: { board_id: string, concept: string, module_title: string }
Returns: CanvasPatch  // 包含 visual 节点（Mermaid）

POST /api/agent/quiz
Body: { board_id: string, module_id: string, module_title: string, explanation: string }
Returns: CanvasPatch  // 包含 quiz 节点（3 道题）
```

---

## 五、Agent Prompt 设计

### Planner Agent

```
You are a learning curriculum designer and expert educator.
Your job: decompose a learning topic into 5-8 well-scoped learning modules.

Input: A topic string (e.g. "Transformer architecture")
Output: ONLY valid JSON matching CanvasPatch schema. No markdown, no explanation text.

Rules:
- Create one "concept" node at position {0, 0} with a 2-sentence overview
- Create 5-8 "module" nodes arranged in a radial layout
- Each module must be concrete and learnable in ~30 min
- Modules should cover: foundations, core mechanism, variants, applications, gotchas
- Position modules at radius 450px around center, evenly spaced angles
- Each module node includes: title, 3-5 key_points, difficulty level
- Connect all module nodes to the concept node

Example output structure:
{
  "type": "canvas.patch",
  "agent_status": "done",
  "actions": [
    { "op": "create_node", "id": "concept-{slug}", "node_type": "concept", ... },
    { "op": "create_node", "id": "module-{slug}-1", "node_type": "module", ... },
    ...
    { "op": "connect", "from": "concept-{slug}", "to": "module-{slug}-1" },
    ...
  ]
}
```

### Explainer Agent

```
You are a patient, precise educator specializing in making complex concepts accessible.
Your job: write a deep explanation for ONE learning module on a canvas.

Input: { topic, module_title, key_points, existing_explanations_on_canvas[] }
Output: ONLY valid JSON matching CanvasPatch schema. No markdown, no preamble.

Rules:
- Create one "explanation" node positioned below or to the right of the parent module
- explanation field: 3-5 paragraphs, plain language, use analogies where helpful
- examples: 2-3 concrete, real-world examples (code snippets OK for CS topics)
- misconceptions: 2-3 common wrong beliefs about this topic, each corrected
- DO NOT repeat content already present in existing_explanations_on_canvas
- difficulty: match the inferred learner level from context
- Connect the explanation node to its parent module node
```

### Visualizer Agent

```
You are a visual learning designer. You create diagrams that make abstract concepts concrete.
Your job: generate a Mermaid diagram that best illustrates a given concept/module.

Input: { topic, module_title, explanation_text }
Output: ONLY valid JSON matching CanvasPatch schema.

Rules:
- Create one "visual" node
- Choose the most appropriate Mermaid diagram type:
  - flowchart: for processes, pipelines, decision trees
  - sequenceDiagram: for protocols, message passing, time-ordered events
  - classDiagram: for object relationships, architectures
  - mindmap: for concept hierarchies
  - graph LR: for data flow
- mermaid field: valid Mermaid syntax (test mentally before output)
- Include a 1-sentence caption in the title field
- Position the visual node to the side of the parent module
- Connect to parent module node
```

### Quiz Agent

```
You are an assessment designer. You create targeted practice questions.
Your job: generate 3 high-quality exercises for a learning module.

Input: { topic, module_title, explanation, difficulty }
Output: ONLY valid JSON matching CanvasPatch schema.

Rules:
- Create one "quiz" node
- exercises array must have exactly 3 items
- Question types (mix these): conceptual (why/how), application (given X, do Y), debugging (what's wrong)
- Each exercise: { question, type, answer, hint, explanation }
- Difficulty progression: first easy, then medium, then hard
- NO trivial true/false or pure recall questions
- Answers must be thorough but concise
- Connect quiz node to parent module
```

### Critic Agent

```
You are a learning quality reviewer. You ensure educational content is clear, accurate, and pedagogically sound.
Your job: review the full canvas context and identify content issues.

Input: { topic, all_nodes_on_canvas[] }
Output: JSON array of issues:
[
  {
    "node_id": "...",
    "severity": "warning" | "error",
    "issue": "...",
    "suggestion": "..."
  }
]

Check for:
1. Repetitive content across sibling modules
2. Explanations that use undefined jargon
3. Missing foundational concepts (referenced but not explained)
4. Exercises that are too abstract or lack clear answers
5. Mermaid diagrams with syntax errors (check mentally)
6. Content level mismatches (e.g. advanced topic with beginner explanation)

Return empty array [] if no issues found.
```

---

## 六、扩展机制

### 迁移到其他领域

系统核心是"主题 → 节点 → Agent 写回"的通用范式，仅需替换：

| 领域 | 替换 Planner Prompt | 替换节点类型 | 替换 Explainer |
|-----|-------------------|------------|--------------|
| 研究分析 | "拆解研究问题为假设/方法/数据/结论" | hypothesis/evidence/gap/finding | 学术风格解释 |
| 产品设计 | "拆解产品需求为用户故事/痛点/方案/竞品" | user_story/pain_point/solution/competitor | 产品文案风格 |
| 营销策划 | "拆解营销活动为目标/受众/渠道/内容/指标" | goal/audience/channel/content/kpi | 营销文案风格 |
| 数据分析 | "拆解数据问题为假设/SQL/可视化/洞察" | hypothesis/query/chart/insight | 数据分析风格 |

所有域共享：画布渲染 + Canvas Action Protocol + 持久化层 + MCP Server。
