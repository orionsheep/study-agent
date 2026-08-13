# LearnForge App Icon Pack

这是一组用于 LearnForge / 学境 V2 Dock 栏和 Spatial Learning App Canvas 的应用图标资源。

生成要求：

- 每个图标都有圆角矩形 App 框。
- 框外为透明背景，适合直接放入 Dock、Canvas、AppLink、窗口标题栏。
- 风格不做完全统一，模拟真实手机应用中“同一系统内不同 App 有不同视觉性格”的感觉。
- 图片文件位于 `icons_png/`。

> 注意：这些图标适合前端直接使用；建议在 UI 中统一显示尺寸为 48、56、64 或 72 px，并用 CSS 加轻微 hover scale / shadow。

## App 与 Agent 对应关系

| 文件名 | App 名称 | 主要负责 Agent | 辅助 Agent / Skill | 用途说明 |
|---|---|---|---|---|
| `learning_path_app.png` | Learning Path App / 学习路径 | Planner Agent | Recommender Agent, Learning Path Skill | 展示个性化学习阶段、节点状态、解锁条件、推荐资源。 |
| `work_energy_demo_app.png` | Work-Energy Demo App / 动能定理演示 | App Canvas Agent | Tutor Agent, Knowledge Agent, Demo/App Generation Skill | 在画板中渲染可交互物理模型，支持参数变化、现象解释和练习联动。 |
| `quiz_practice_app.png` | Quiz Practice App / 即时练习 | Evaluator Agent | Quiz Skill, EduMemory Agent | 生成题目、判分、解析错因，并把错题证据写入记忆系统。 |
| `session_notes_app.png` | Session Notes App / 课堂笔记 | Tutor Agent | Notes Skill, EduMemory Agent | 把聊天讲解、Demo 观察、错因分析沉淀成结构化笔记。 |
| `learning_dashboard_app.png` | Learning Dashboard App / 学习看板 | Evaluator Agent | EduMemory Agent, Dashboard Skill | 展示掌握度、薄弱点、学习事件、推荐资源和记忆证据链。 |
| `knowledge_graph_app.png` | Knowledge Graph App / 知识图谱 | Knowledge Agent | Mindmap Skill, Course Ingestion Skill | 展示课程知识点、前置关系、关联资源和学习路径结构。 |
| `student_profile_app.png` | Student Profile App / 学生画像 | Profile Agent | EduMemory Agent, Profile Extraction Skill | 展示学生画像、学习偏好、知识基础、长期记忆与画像更新。 |
| `resource_bundle_app.png` | Resource Bundle App / 资源包 | Resource Bundle Agent | Document, PPT, Reading, Image, Video Script Skills | 聚合讲义、PPT、图片、拓展阅读、代码案例等多模态学习资源。 |
| `code_lab_app.png` | Code Lab App / 代码实验 | Tutor Agent | Code Practice Skill, Verifier Agent | 展示代码类实操案例、实验步骤、运行解释和代码纠错。 |
| `tutor_chat_app.png` | Tutor Chat App / 导师对话 | Tutor Agent | Hermes Orchestrator Agent, App Canvas Agent | 右侧 AI 导师聊天入口，用于讲解、调度 App、触发 AppLink Flight。 |

## 建议前端命名

```ts
export const LEARNFORGE_APP_ICONS = {
  learningPath: '/icons/learning_path_app.png',
  workEnergyDemo: '/icons/work_energy_demo_app.png',
  quizPractice: '/icons/quiz_practice_app.png',
  sessionNotes: '/icons/session_notes_app.png',
  learningDashboard: '/icons/learning_dashboard_app.png',
  knowledgeGraph: '/icons/knowledge_graph_app.png',
  studentProfile: '/icons/student_profile_app.png',
  resourceBundle: '/icons/resource_bundle_app.png',
  codeLab: '/icons/code_lab_app.png',
  tutorChat: '/icons/tutor_chat_app.png',
}
```

## 使用建议

1. Dock 栏建议统一裁切为 56–72 px 显示。
2. AppWindow 标题栏建议使用 24–32 px 显示。
3. AppLink Chip 中建议使用 18–20 px 小图标。
4. 因为图标已经包含圆角 App 框，前端不要再额外套一个过重的圆角背景；最多加轻微阴影或 hover halo。
5. 不同图标风格故意略有差异，不要强行改成完全一致。
