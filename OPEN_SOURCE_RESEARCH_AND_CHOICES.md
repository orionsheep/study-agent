# Open-source Research and Required Implementation Choices

Codex must use these choices unless blocked by dependency installation. If a choice is blocked, document the reason and implement the fallback with tests.

## Agent runtime

- **Hermes Agent** is required as the orchestration integration target.
- Use Hermes Python `AIAgent` programmatic path if available; otherwise implement a CLI/subprocess adapter that checks `hermes --version`, `hermes model`, and a configured Hermes home/profile.
- Hermes Skills must be authored as `SKILL.md` files in `services/api/hermes_profile/skills/*/SKILL.md` and mirrored by Python Skill implementations.
- Hermes custom/OpenAI-compatible provider configuration must point to MiMo when credentials are available.

## Memory

- Use **Mem0** as the design base or dependency where feasible.
- Implement `EduMem0` as an education-specific wrapper, not just raw chat history.
- Persistence must use PostgreSQL. Vector memory may use pgvector by default.
- If Mem0 cannot be installed, implement a compatible local adapter with the same add/search/update/delete semantics and document this in `docs/memory/edumem0_adapter.md`.

## Backend

- Use **FastAPI** for the Python API.
- Use Pydantic schemas for all Agent, Skill, Resource, Memory, App, and Event payloads.
- Use SQLAlchemy/SQLModel or equivalent async PostgreSQL access.
- Use SSE for streaming chat/events and WebSocket only if needed.

## Vector/RAG

- Default: PostgreSQL + **pgvector**.
- Optional/fallback: **Qdrant** if pgvector setup is blocked.
- Use MarkItDown/PyMuPDF for document ingestion; use MinerU or Unstructured as optional enhanced parsers if available.

## Frontend canvas

- Implement the main Spatial Learning App Canvas as a custom App window/canvas manager.
- Use **tldraw** only if Codex can integrate it without swallowing the product architecture; otherwise implement custom pan/zoom/drag with React state and Motion.
- Use **React Flow** only inside `knowledge.graph` or `learning.path.graph` Apps, not as the V2 main canvas.
- Use **Motion for React** for AppLink Flight, shared layout transitions, app open/close/split transitions.
- React-Grid-Layout may be used only for dashboard-like grid panels, not the primary free canvas.

## Testing

- Use **Vitest** for frontend unit/component tests.
- Use **Playwright** for browser E2E.
- Use **pytest** for backend tests.
- Use a requirement registry and produce `validation/requirement_results.json`.
- Optional: use Ragas/DeepEval style tests for RAG/verifier quality, but at minimum implement deterministic RAG source_refs checks and verifier tests.

## Generative UI sandbox

- Implement `CustomHtmlAppRenderer` as a secondary App renderer.
- Use sandbox iframe with postMessage update/finalize protocol.
- Do not use custom HTML as the main path for the five required native learning Apps.
