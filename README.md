# LearnForge V2 v4 — All Prior Requirements + Test-Gated Goal Pack

This is the execution contract for Codex `/goal`. It is intentionally strict.

It exists because previous runs produced a frontend demo plus mock backend skeleton. That is not acceptable.

This pack requires Codex to build a complete product from scratch in `./learnforge-v2-product`, not to patch the legacy repo.

The goal cannot stop as complete until:

1. every requirement in `requirements/requirements.json` is implemented;
2. every requirement has at least one automated test or executable validation gate;
3. `./learnforge-v2-product/scripts/run_full_validation.sh` passes;
4. `./learnforge-v2-product/validation/requirement_results.json` marks every requirement as `pass`;
5. real external integrations either report ready or produce a non-complete `BLOCKED_REAL_INTEGRATION_REPORT.md`.

The pack covers:

- all planned Agents;
- all planned Skills;
- EduMem0 memory system based on Mem0-style memory plus education-specific schema and policies;
- Hermes runtime integration boundary, not a fake mock;
- MiMo ModelGateway and image2 integration;
- Spatial Learning App Canvas with AppLink Flight;
- rich Tutor Chat;
- native learning Apps;
- custom generative UI sandbox as secondary renderer;
- RAG/course knowledge base, safety, verifier, source_refs;
- dashboard, learning path, evaluation loop;
- testing standards for all major features.

Use `FULL_GOAL_COMMAND.md` to start.
