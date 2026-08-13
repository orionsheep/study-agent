# Backend Runtime Required Specification

The backend must be a real Python FastAPI service, not a skeleton.

## Required service structure

```text
services/api/
├── pyproject.toml
├── app/
│   ├── main.py
│   ├── core/
│   ├── api/
│   ├── agents/
│   ├── skills/
│   ├── model_gateway/
│   ├── image_gateway/
│   ├── hermes_runtime/
│   ├── edumem0/
│   ├── rag/
│   ├── safety/
│   ├── database/
│   ├── schemas/
│   └── telemetry/
└── tests/
```

## Required API routes

- `GET /health`
- `GET /api/system/status`
- `POST /api/chat/stream` or SSE route
- `POST /api/chat/message`
- `POST /api/courses`
- `POST /api/courses/{course_id}/documents`
- `POST /api/courses/{course_id}/ingest`
- `GET /api/courses/{course_id}/knowledge-graph`
- `POST /api/profile/extract`
- `GET /api/profile/{student_id}`
- `POST /api/learning-path/generate`
- `GET /api/learning-path/{path_id}`
- `POST /api/resources/generate`
- `GET /api/resources/{resource_id}`
- `POST /api/quiz/{quiz_id}/submit`
- `POST /api/canvas/apps`
- `PATCH /api/canvas/apps/{app_id}`
- `POST /api/canvas/apps/{app_id}/events`
- `POST /api/canvas/applink/{link_id}/open`
- `GET /api/dashboard/{student_id}`
- `GET /api/agent-runs/{run_id}`
- `GET /api/memory/{student_id}`
- `POST /api/memory/search`
- `POST /api/images/generate`

## Required persistence

Use PostgreSQL in real runtime.

Tables must include:

- students;
- student_profiles;
- edu_memories;
- learning_events;
- mastery_records;
- courses;
- course_documents;
- document_chunks;
- knowledge_points;
- knowledge_edges;
- learning_paths;
- learning_path_nodes;
- resources;
- resource_versions;
- canvas_apps;
- chat_app_links;
- app_events;
- quiz_questions;
- quiz_submissions;
- agent_runs;
- agent_steps;
- verifier_results;
- image_assets;
- feedbacks.

## Required streaming

Chat must stream `AgentStreamEvent` objects.

Frontend must consume them and update:

- Tutor text;
- App creation;
- AppLink;
- resource creation;
- memory updates;
- dashboard updates;
- trace steps.

## Required health/status semantics

`/health` and `/api/system/status` must distinguish:

- backend ready;
- database ready;
- MiMo ready or blocked_missing_credentials;
- Hermes ready or blocked_missing_runtime;
- image2 ready or blocked_missing_credentials;
- EduMem0 ready;
- RAG ready.

Success status must not claim ready for mock/fake integrations.
