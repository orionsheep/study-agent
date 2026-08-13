# IMPLEMENT_FULL_PRODUCT — Mandatory Source of Truth

Build `./learnforge-v2-product` from scratch. The legacy repository may be read only as reference, but the product must not be implemented as patches to legacy routes or legacy runtime.

## Product definition

LearnForge V2 is an AI learning product with:

- right-side Tutor Chat;
- left-side Spatial Learning App Canvas;
- AppLink Flight from chat text to canvas Apps;
- native learning Apps generated or configured by Agents/Skills;
- Hermes as the core Agent orchestration runtime/integration path;
- MiMo as the primary text/reasoning model through ModelGateway;
- image2 as the image generation provider through ImageGateway;
- EduMem0 as the persistent education memory layer;
- RAG-backed course knowledge base with source_refs;
- safety/verifier layer;
- dashboard learning loop.

## Required output structure

```text
learnforge-v2-product/
├── apps/web/
├── services/api/
├── packages/app-protocol/
├── packages/learning-apps/
├── docker-compose.yml
├── .env.example
├── scripts/run_full_validation.sh
├── validation/requirement_results.json
├── docs/
├── RUN_REPORT.md
└── BLOCKED_REAL_INTEGRATION_REPORT.md  # only if real external integration is blocked
```

## Hard completion rule

The goal cannot stop as complete until:

```bash
cd learnforge-v2-product
bash scripts/run_full_validation.sh
```

passes and `validation/requirement_results.json` marks every ID from `../learnforge_v4_all_requirements_test_gated_goal_pack/requirements/requirements.json` as `pass`.

## External integrations rule

Real external provider readiness may be blocked by missing credentials, network, or local Hermes installation. If blocked:

- implement all non-external code paths, tests, and schemas;
- make health/status report `blocked_*`, not `ready`;
- generate `BLOCKED_REAL_INTEGRATION_REPORT.md`;
- do not mark the goal complete.

## No fake completion

Forbidden in success path:

- mock tutor response;
- boundary_mock_adapter;
- fake provider;
- simulated MiMo;
- simulated Hermes;
- placeholder response;
- TODO real integration;
- in-memory only memory;
- skeleton-only backend;
- frontend-only demo.

Mocks/fakes are allowed only under `tests/` or explicit `test_provider` code paths, never as default production runtime and never as `/health` ready state.
