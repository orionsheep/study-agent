# Target Project Structure

Codex must create this structure or an equivalent one with documented reasons.

```text
learnforge-v2-product/
├── apps/
│   └── web/
│       ├── package.json
│       ├── src/
│       │   ├── app/
│       │   ├── features/
│       │   │   ├── tutor-chat/
│       │   │   ├── app-canvas/
│       │   │   ├── applink-flight/
│       │   │   ├── learning-apps/
│       │   │   ├── custom-html-app/
│       │   │   └── dashboard/
│       │   ├── lib/api/
│       │   ├── lib/events/
│       │   └── lib/state/
│       ├── tests/
│       └── e2e/
├── services/
│   └── api/
│       ├── pyproject.toml
│       ├── app/
│       │   ├── main.py
│       │   ├── api/
│       │   ├── agents/
│       │   ├── skills/
│       │   ├── model_gateway/
│       │   ├── image_gateway/
│       │   ├── hermes_runtime/
│       │   ├── edumem0/
│       │   ├── rag/
│       │   ├── safety/
│       │   ├── database/
│       │   ├── schemas/
│       │   └── telemetry/
│       ├── hermes_profile/
│       │   ├── SOUL.md
│       │   └── skills/
│       └── tests/
├── packages/
│   ├── app-protocol/
│   └── learning-apps/
├── docs/
│   ├── architecture.md
│   ├── agent_design.md
│   ├── memory_design.md
│   ├── app_canvas_design.md
│   ├── rag_safety_design.md
│   ├── test_report.md
│   ├── competition_traceability.md
│   ├── open_source_licenses.md
│   ├── provider_declaration.md
│   └── demo_script.md
├── requirements/
├── validation/
├── scripts/
├── docker-compose.yml
├── .env.example
├── .gitignore
├── RUN_REPORT.md
└── BLOCKED_REAL_INTEGRATION_REPORT.md
```
