# Required Agent Topology

Every Agent below must have:

- a Python implementation file under `services/api/app/agents/`;
- a Pydantic input and output schema;
- a callable `run()` or equivalent method;
- Agent trace events written to `agent_runs` and streamed to the frontend;
- at least one backend unit/integration test;
- documentation in `docs/agents/*.md`;
- at least one requirement result entry.

## A01 Hermes Orchestrator Agent

File: `services/api/app/agents/orchestrator_agent.py`

Responsibilities:

- main task router for Tutor Chat, App generation, resource generation, memory update, learning path, quiz evaluation, and dashboard updates;
- integrates with Hermes runtime boundary;
- loads Hermes Skill instructions from `services/api/hermes_profile/skills/*/SKILL.md`;
- decides which Agent/Skill chain to execute;
- emits `run.step` SSE events;
- creates `AgentRun` and `AgentStep` records;
- never returns mock tutor response in production.

Required methods:

- `plan_turn(context: TutorTurnContext) -> AgentPlan`
- `execute_plan(plan: AgentPlan) -> AsyncIterator[AgentStreamEvent]`
- `dispatch_skill(skill_name, payload)`
- `record_trace(run_id, step)`

Tests:

- orchestrator routes profile-building requests to Profile Agent;
- routes “生成动能定理演示” to App Canvas Agent + physics App Skill;
- routes “给我题目” to Quiz Skill;
- emits at least 3 trace steps for a multi-skill turn.

## A02 Profile Agent

File: `services/api/app/agents/profile_agent.py`

Responsibilities:

- conversational student profile construction;
- extract at least 8 dimensions: major, grade, knowledge foundation, learning goal, cognitive style, learning pace, weak points, interests, preferred resources, mastery map;
- update profile incrementally from chat, quiz, resource feedback;
- write `profile` memories with confidence and evidence;
- expose profile summary for Planner/Tutor.

Tests:

- natural language input creates 8+ profile fields;
- repeated evidence increases confidence;
- conflicting evidence uses conflict resolver.

## A03 Knowledge Agent

File: `services/api/app/agents/knowledge_agent.py`

Responsibilities:

- course document ingestion and retrieval;
- parse course documents into chunks;
- extract knowledge points and prerequisite edges;
- create source_refs;
- provide RAG context to resource Skills;
- build one seed course knowledge base, preferably AI/ML/CS course, with fixtures.

Tests:

- ingest fixture course document;
- retrieve chunks by target topic;
- every returned chunk has source_ref;
- knowledge graph contains prerequisites.

## A04 Planner Agent

File: `services/api/app/agents/planner_agent.py`

Responsibilities:

- generate personalized learning path from profile + mastery + RAG knowledge graph;
- create stages, prerequisite locks, recommended resources, next actions;
- choose resource types based on student profile;
- recompute after evaluator updates mastery;
- write `learning_path` memories.

Tests:

- weak calculus profile inserts prerequisite stage;
- visual/practice profile prioritizes Demo/Mindmap/Code resources;
- quiz failure triggers replanning.

## A05 Recommender Agent

File: `services/api/app/agents/recommender_agent.py`

Responsibilities:

- score and rank resources;
- output recommendation reasons;
- support formula: profile_match, weakness_match, goal_match, feedback_score;
- power Dashboard recommendations.

Tests:

- different profiles produce different rankings;
- recommendation has human-readable reason and source evidence.

## A06 Tutor Agent

File: `services/api/app/agents/tutor_agent.py`

Responsibilities:

- right-side teacher-like rich chat;
- streams Markdown, formulas, resource cards, app mentions;
- references canvas Apps using ChatAppLink;
- explains App events, current parameters, quiz mistakes;
- can summarize chat into Notes App;
- is grounded by RAG when explaining course content.

Tests:

- Tutor response includes AppLink when an App is created;
- Tutor explains App parameter change event;
- Tutor can summarize session into notes resource.

## A07 App Canvas Agent

File: `services/api/app/agents/app_canvas_agent.py`

Responsibilities:

- creates/updates CanvasApp objects;
- creates ChatAppLinks;
- receives App events from frontend;
- updates spatial layout memory;
- links Apps to resources and learning path nodes;
- triggers AppLink focus/open/split events.

Tests:

- create App writes canvas app record;
- click ChatAppLink emits app.focus event;
- layout drag event writes `spatial_layout` memory.

## A08 Evaluator Agent

File: `services/api/app/agents/evaluator_agent.py`

Responsibilities:

- grade quizzes;
- analyze wrong answers and misconception types;
- update mastery memory and misconception memory;
- emit learning effect summary;
- trigger Planner Agent replanning.

Tests:

- wrong answer creates misconception memory;
- correct streak raises mastery;
- evaluator triggers path update.

## A09 Verifier Agent

File: `services/api/app/agents/verifier_agent.py`

Responsibilities:

- source grounding check;
- answer consistency check;
- quiz answer/solution consistency;
- code safety check;
- image prompt safety check;
- sensitive content and prompt injection guard;
- produce quality_check score.

Tests:

- resource without source_refs fails;
- quiz with inconsistent answer fails;
- unsafe prompt fails;
- verified resource can be published.

## A10 EduMemory Agent

File: `services/api/app/agents/memory_agent.py`

Responsibilities:

- orchestrates EduMem0 extraction, retrieval, update, decay, conflict resolution;
- provides task-specific memory context to other Agents;
- persists all memory changes;
- exposes memory evidence to Dashboard.

Tests:

- chat input creates profile memory;
- App interaction creates app_interaction memory;
- layout group creates spatial_layout memory;
- decay/conflict policies are applied.

## A11 Resource Bundle Agent

File: `services/api/app/agents/resource_bundle_agent.py`

Responsibilities:

- uses Planner output to generate a coordinated set of resources;
- ensures at least 5 resource types per target learning task;
- orchestrates Document/Mindmap/Quiz/PPT/Code/Image/Video/Reading/Notes Skills;
- packages resources into canvas Apps.

Tests:

- bundle generation creates at least 5 resources;
- resource types are profile-aware;
- all resources pass Verifier.
