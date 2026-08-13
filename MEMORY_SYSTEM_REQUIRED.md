# EduMem0 Memory System Required Specification

EduMem0 must be a persistent education memory system inspired by Mem0, not a simple chat history store.

## Required modules

```text
services/api/app/edumem0/
├── __init__.py
├── schemas.py
├── client.py
├── store.py
├── mem0_adapter.py
├── extractor.py
├── retriever.py
├── updater.py
├── conflict_resolver.py
├── decay_policy.py
├── confidence_policy.py
├── mastery_memory.py
├── profile_memory.py
├── misconception_memory.py
├── preference_memory.py
├── path_memory.py
├── spatial_memory.py
├── app_interaction_memory.py
├── evidence_builder.py
└── privacy_policy.py
```

## Required memory types

- `profile`
- `mastery`
- `misconception`
- `resource_preference`
- `learning_event`
- `learning_path`
- `agent_state`
- `spatial_layout`
- `app_interaction`
- `resource_feedback`
- `session_summary`
- `tutor_pedagogy`

## Required schema fields

Each memory item must include:

- id;
- student_id;
- course_id optional;
- knowledge_point_id optional;
- memory_type;
- content;
- structured_payload;
- confidence;
- importance;
- decay_rate;
- evidence_type;
- source_event_id;
- source_agent;
- valid_from;
- valid_until optional;
- embedding optional;
- tags;
- created_at;
- updated_at;
- version.

## Evidence types

- chat;
- quiz;
- resource_feedback;
- app_interaction;
- spatial_layout;
- teacher_confirmed;
- system_inferred;
- verifier_result.

## Required policies

### Confidence policy

- one chat mention: low confidence;
- repeated chat mention: medium confidence;
- quiz evidence: high confidence;
- teacher confirmed: highest confidence;
- contradictory evidence: lower old confidence and create conflict record;
- recent strong evidence can override old weak evidence.

### Decay policy

- mastery and misconception decay over time;
- stable profile facts decay slowly or never;
- stale weak points must be revalidated;
- spatial layout memories do not decay unless user deletes or reorganizes.

### Conflict resolver

Must detect conflict examples:

- student says “I am good at calculus” but quiz shows repeated calculus errors;
- student previously preferred visual resources but gives negative feedback to visual resources;
- mastery improves after later correct answers.

Conflict output must include:

- old memory;
- new evidence;
- decision;
- confidence change;
- explanation.

## Required retrieval contexts

EduMem0 must provide task-specific retrieval:

- `get_profile_context(student_id)`
- `get_planner_context(student_id, course_id, topic)`
- `get_tutor_context(student_id, app_id optional)`
- `get_resource_generation_context(student_id, course_id, topic)`
- `get_dashboard_context(student_id)`
- `get_canvas_context(student_id, conversation_id)`

## Required endpoints

- `GET /api/memory/{student_id}`
- `POST /api/memory/search`
- `POST /api/memory/extract-from-chat`
- `POST /api/memory/app-event`
- `POST /api/memory/quiz-result`
- `POST /api/memory/layout-event`
- `GET /api/dashboard/{student_id}/memory-evidence`

## Required end-to-end effects

- Chat profile statement creates profile memory.
- Quiz wrong answer creates misconception and lowers/updates mastery.
- Quiz correct streak raises mastery.
- Demo parameter interaction creates app_interaction memory.
- Dragging/grouping Apps creates spatial_layout memory.
- Resource feedback updates resource_preference memory.
- Dashboard displays memory evidence chain.

## Tests

- `tests/test_edumem0_schema.py`
- `tests/test_confidence_policy.py`
- `tests/test_decay_policy.py`
- `tests/test_conflict_resolver.py`
- `tests/test_memory_chat_extraction.py`
- `tests/test_memory_quiz_update.py`
- `tests/test_memory_app_event_update.py`
- `tests/test_memory_spatial_layout_update.py`
- `tests/test_dashboard_memory_evidence.py`
