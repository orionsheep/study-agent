# Competition Traceability Required Specification

The generated project must include `docs/competition_traceability.md` mapping every A3 requirement to implementation files and tests.

## Required mappings

### 1. Dialogue-based learning profile

Implementation:

- Profile Agent;
- EduMem0 profile memory;
- Tutor Chat profile flow;
- ProfileDashboardApp.

Tests:

- profile extraction;
- memory evidence;
- dashboard display.

### 2. Multi-agent resource generation

Implementation:

- Hermes Orchestrator;
- Resource Bundle Agent;
- all resource Skills;
- Verifier Agent;
- Canvas Apps.

Tests:

- generate at least 5 resource types;
- all resources have source_refs and verifier result.

### 3. Personalized learning path and push

Implementation:

- Planner Agent;
- Recommender Agent;
- LearningPathApp;
- Dashboard recommendation panel.

Tests:

- different profiles produce different paths;
- weak point changes recommendation.

### 4. Intelligent tutoring

Implementation:

- Tutor Agent;
- chat stream;
- App event explanations;
- notes summary;
- RAG grounding.

Tests:

- Tutor explains App event;
- Tutor references source_refs.

### 5. Learning effect evaluation

Implementation:

- Evaluator Agent;
- Quiz App;
- mastery/misconception memory;
- Dashboard.

Tests:

- quiz updates memory and dashboard;
- path replanning.

### 6. UI/non-functional requirements

Implementation:

- streaming output;
- progress trace;
- App canvas rich cards;
- smooth AppLink Flight;
- disabled/coming soon handling;
- no long white screen.

Tests:

- Playwright E2E;
- reduced motion fallback;
- no dead enabled buttons.

### 7. Anti-hallucination and safety

Implementation:

- RAG;
- source_refs;
- Verifier Agent;
- Safety module;
- teacher/resource review state.

Tests:

- hallucinated source fails;
- unsafe content fails;
- ungrounded answer marked unverified.

### 8. Documentation and submission materials

Implementation:

- system design docs;
- agent design docs;
- memory design docs;
- test report;
- open-source license inventory;
- AI tool/provider declaration;
- demo script outline.
