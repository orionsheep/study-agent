# Deliverables Required

The generated project must include these deliverables.

## Product

- Runnable web app.
- Runnable FastAPI backend.
- Docker compose for PostgreSQL/pgvector and Redis.
- Seed course fixture.
- Native learning app fixtures.
- Real integration configuration for MiMo, image2, Hermes.

## Docs

- `docs/architecture.md`
- `docs/agent_design.md`
- `docs/memory_design.md`
- `docs/app_canvas_design.md`
- `docs/rag_safety_design.md`
- `docs/test_report.md`
- `docs/competition_traceability.md`
- `docs/open_source_licenses.md`
- `docs/provider_declaration.md`
- `docs/demo_script.md`
- `docs/runbook.md`

## Reports

- `RUN_REPORT.md` with commands, ports, readiness, test results.
- `validation/requirement_results.json`
- `validation/test_report.md`
- `BLOCKED_REAL_INTEGRATION_REPORT.md` only if external integration blocked.

## Validation scripts

- `scripts/run_full_validation.sh`
- `scripts/verify_no_mock_runtime.sh`
- `scripts/verify_requirement_results.py`
- `scripts/secret_scan.sh`
- `scripts/smoke_backend.sh`
- `scripts/smoke_web.sh`
