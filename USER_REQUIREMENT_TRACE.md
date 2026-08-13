# User Requirement Trace

This file summarizes the requirements stated across the planning discussion and maps them to v4 specs.

## Product direction

- Not a normal AI chat assistant.
- Right side is Tutor Chat.
- Left side is a Figma-like free canvas.
- Canvas contains mobile/tablet-like Apps.
- Apps can open, split, minimize, fullscreen, drag, resize, group, connect.
- Chat links must jump to canvas Apps with elegant AppLink Flight animation.

Covered by:

- APP_CANVAS_REQUIRED.md
- FRONTEND_PRODUCT_REQUIRED.md
- APP_PROTOCOL_REQUIRED.md
- TEST_STANDARDS_REQUIRED.md

## Multi-agent architecture

- Hermes core Orchestrator.
- Core Agents for profile, knowledge, planner, recommender, tutor, app canvas, evaluator, verifier, memory, resource bundle.
- Resource generation capabilities as Skills.

Covered by:

- AGENT_TOPOLOGY_REQUIRED.md
- RESOURCE_SKILLS_REQUIRED.md
- HERMES_MIMO_IMAGE2_REQUIRED.md

## Model providers

- MiMo as primary model.
- image2 for image generation.
- Hermes must actually start/integrate, not just be named.

Covered by:

- HERMES_MIMO_IMAGE2_REQUIRED.md
- NO_MOCK_POLICY.md
- TEST_STANDARDS_REQUIRED.md

## Memory

- Build custom memory based on Mem0.
- Education-specific memory, not just chat history.
- Profile, mastery, misconception, preference, learning event, path, agent state, spatial layout, app interaction, resource feedback.
- Confidence/evidence/conflict/decay.

Covered by:

- MEMORY_SYSTEM_REQUIRED.md

## Resource generation

- At least 5 resource types.
- Document, mindmap, quiz, PPT, code practice, image, video script, reading, notes, dashboard.
- Every resource has source_refs and verifier.

Covered by:

- RESOURCE_SKILLS_REQUIRED.md
- RAG_SAFETY_VERIFIER_REQUIRED.md
- COMPETITION_TRACEABILITY_REQUIRED.md

## App examples

- Dynamic exercises.
- Physics demo such as work-energy theorem.
- Math/AI model such as gradient descent.
- App actions should feed Tutor Chat and memory.

Covered by:

- NATIVE_LEARNING_APPS_REQUIRED.md
- DASHBOARD_LEARNING_LOOP_REQUIRED.md

## Generative UI

- Preserve show-widget / sandbox iframe streaming implementation idea.
- But make it secondary to native Apps.

Covered by:

- CUSTOM_GENERATIVE_UI_REQUIRED.md

## Testing

- Every requirement must have tests.
- Goal cannot stop until tests pass.
- No mock/skeleton completion.

Covered by:

- TEST_STANDARDS_REQUIRED.md
- requirements/requirements.json
- scripts/*
