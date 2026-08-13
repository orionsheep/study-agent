# Dashboard and Learning Loop Required Specification

The product must implement the full learning loop:

```text
Profile -> Path -> Resources/Apps -> Learning/Quiz/App events -> Evaluation -> Memory update -> Dashboard -> Path replanning
```

## Required dashboard panels

- Student profile card;
- Learning path progress;
- Knowledge mastery chart;
- Weakness/misconception panel;
- Resource recommendations with reasons;
- Memory evidence chain;
- Recent Agent run trace;
- Generated resource status and verifier score;
- Spatial canvas activity summary.

## Required learning loop scenarios

### Scenario 1: profile construction

User says: “我是软件工程大一，Python 一般，数学推导弱，喜欢图解和代码。”

Expected:

- Profile Agent extracts 8+ dimensions;
- EduMem0 writes profile memories;
- Dashboard shows profile evidence.

### Scenario 2: learning path generation

User asks to learn neural networks.

Expected:

- Planner reads profile and knowledge graph;
- path includes prerequisites if math weak;
- App Canvas creates LearningPathApp;
- Tutor Chat includes AppLink.

### Scenario 3: resource bundle

User asks for resources.

Expected:

- Resource Bundle Agent creates at least 5 resources;
- each resource has source_refs;
- each resource has or can create CanvasApp;
- Verifier results are visible.

### Scenario 4: demo interaction

User opens WorkEnergyDemoApp and changes speed.

Expected:

- formula output changes;
- App emits event;
- Tutor can explain current state;
- EduMem0 records app_interaction.

### Scenario 5: quiz evaluation

User answers quiz incorrectly.

Expected:

- Evaluator grades;
- misconception memory created;
- mastery updated;
- Dashboard reflects weak point;
- Planner updates path/recommendations.

### Scenario 6: notes summary

User clicks summarize to Notes App.

Expected:

- NotesApp created;
- session_summary memory written;
- notes link back to related Apps.

## Tests

Each scenario must have at least one integration or Playwright E2E test.
