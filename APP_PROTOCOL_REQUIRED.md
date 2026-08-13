# App Protocol Required Specification

Create `packages/app-protocol` and equivalent Python schemas.

## Required TypeScript exports

File: `packages/app-protocol/src/types.ts`

Required types:

- `CanvasApp`
- `CanvasAppType`
- `CanvasAppState`
- `CanvasViewport`
- `CanvasFrame`
- `CanvasConnector`
- `ChatAppLink`
- `LearningResource`
- `ResourceType`
- `AgentStreamEvent`
- `AgentRun`
- `AgentStep`
- `EduMemoryItem`
- `StudentProfile`
- `LearningPath`
- `LearningPathStage`
- `QuizQuestion`
- `QuizSubmission`
- `VerifierResult`
- `DashboardSnapshot`
- `AppEvent`

## Required AgentStreamEvent variants

- `assistant.delta`
- `assistant.done`
- `run.started`
- `run.step`
- `run.done`
- `app.create`
- `app.update`
- `app.focus`
- `app.link.create`
- `app.event.received`
- `resource.create`
- `resource.update`
- `memory.update`
- `path.update`
- `dashboard.update`
- `verifier.result`
- `error`

## Required ChatAppLink fields

- link_id;
- message_id;
- app_id;
- label;
- action: focus/open/split/fullscreen/explain/generate_related;
- anchor_text;
- created_at;
- source_run_id.

## Required CanvasApp fields

- app_id;
- app_type;
- title;
- icon;
- status;
- render_mode;
- state;
- position;
- size;
- z_index;
- group_id optional;
- payload;
- source;
- source_refs;
- personalized_reason;
- actions;
- created_at;
- updated_at.

## Required Python schemas

Mirror the same schemas in:

`services/api/app/schemas/app_protocol.py`

Tests must validate TS/Python schema compatibility using JSON fixtures.
