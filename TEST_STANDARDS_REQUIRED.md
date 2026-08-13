# Test Standards Required Specification

The goal cannot complete until tests and requirement validation pass.

## Required generated files

```text
learnforge-v2-product/
├── scripts/run_full_validation.sh
├── scripts/verify_no_mock_runtime.sh
├── scripts/verify_requirement_results.py
├── validation/requirement_results.json
├── validation/test_report.md
├── apps/web/tests/
├── apps/web/e2e/
└── services/api/tests/
```

## Test categories

### Backend unit tests with pytest

Required:

- Agent route/dispatch tests;
- Skill schema/output tests;
- EduMem0 policy tests;
- RAG source_ref tests;
- Verifier tests;
- ModelGateway config/status tests;
- Hermes runtime status tests;
- image2 gateway config/status tests;
- API route tests.

### Backend integration tests

Required scenarios:

- chat profile -> memory -> dashboard;
- learning path -> app.create -> ChatAppLink;
- quiz submit -> evaluator -> memory -> path update;
- resource bundle -> verifier -> resource cards;
- course ingest -> RAG retrieval -> source_refs;
- app event -> memory -> tutor explanation.

### Frontend unit/component tests with Vitest

Required:

- App protocol parsing;
- AppLink chip;
- App window state transitions;
- canvas viewport calculations;
- WorkEnergy formula calculations;
- GradientDescent simulation;
- Quiz scoring UI;
- Notes summarizer UI;
- Dashboard evidence rendering;
- CustomHtmlApp parser/sandbox helpers.

### Browser E2E tests with Playwright

Required:

1. loads product with left canvas and right Tutor Chat;
2. sends chat and receives streamed tutor text;
3. AppLink appears and clicking it triggers AppLink Flight and focuses App;
4. WorkEnergyDemo sliders update calculations;
5. Quiz submit shows feedback and updates Dashboard;
6. LearningPath stage click focuses/creates App;
7. canvas drag/zoom/search/minimap/auto arrange/save restore work;
8. Notes App creation from chat summary works;
9. Dashboard shows memory evidence;
10. no enabled dead controls.

### Contract validation

`run_full_validation.sh` must:

- install/check dependencies if possible;
- run web lint/build/test;
- run Playwright E2E;
- run backend compile/type/test;
- run API smoke test;
- run no-mock runtime scan;
- run requirement result verification;
- write `validation/test_report.md`;
- write `validation/requirement_results.json`.

## Requirement result format

```json
{
  "requirement_id": "AGENT-ORCHESTRATOR-001",
  "status": "pass",
  "evidence": [
    "services/api/app/agents/orchestrator_agent.py",
    "services/api/tests/test_orchestrator_agent.py"
  ],
  "tests": ["pytest services/api/tests/test_orchestrator_agent.py"],
  "notes": "..."
}
```

Every requirement must have status `pass`. `blocked` is allowed only for external integration readiness and must produce `BLOCKED_REAL_INTEGRATION_REPORT.md`; it is not a complete goal state.
