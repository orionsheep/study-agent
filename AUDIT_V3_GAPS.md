# Audit of Previous v3 Pack: Missing Hard Gates

The v3 pack improved the previous prompts, but it was still insufficient because it could be satisfied by file presence and broad module names.

## Missing or weak in v3

1. **No exhaustive requirement registry**
   - v3 did not enumerate every user requirement as an ID with test coverage.
   - Fix in v4: `requirements/requirements.json` is the source of truth and must produce `validation/requirement_results.json`.

2. **Agent topology not tied to runtime tests**
   - v3 listed Agents but did not require each Agent to expose a real callable API, trace events, tests, and downstream effects.
   - Fix in v4: each Agent has files, methods, endpoints, trace events, and tests.

3. **Memory system lacked executable proof**
   - v3 required memory module names but did not force profile/mastery/misconception/spatial/app event writes to happen end-to-end.
   - Fix in v4: quiz submission, App event, chat extraction, and layout change must update EduMem0 and appear in Dashboard evidence.

4. **Hermes/MiMo could still be “boundary only”**
   - v3 could still pass if Hermes or MiMo were represented by placeholders.
   - Fix in v4: health/status endpoints must distinguish `ready`, `blocked_missing_credentials`, and `blocked_missing_runtime`; `mock`, `fake`, `simulated`, `placeholder`, and `boundary_mock_adapter` are forbidden in runtime success paths.

5. **Frontend tests were not exhaustive**
   - v3 did not force AppLink Flight, canvas free drag/zoom, app state transitions, split mode, save/restore, search, minimap, demo interaction, quiz feedback, and dashboard memory evidence to pass in Playwright.
   - Fix in v4: E2E test list is mandatory.

6. **Custom generative UI sandbox details were under-specified**
   - v3 acknowledged custom HTML but did not lock streaming iframe safety details.
   - Fix in v4: `CUSTOM_GENERATIVE_UI_REQUIRED.md` includes show-widget parsing, iframe sandbox, postMessage, finalize handling, script truncation, height cache, theme bridge, ready race fallback, and tests.

7. **Open-source implementation choices were not researched or mapped**
   - v3 did not give Codex concrete open-source options for canvas, memory, RAG, backend, and tests.
   - Fix in v4: `OPEN_SOURCE_RESEARCH_AND_CHOICES.md` maps each technical need to a concrete open-source implementation and fallback.

8. **Competition traceability was incomplete**
   - v3 did not force every A3 requirement to be traceable to product modules and tests.
   - Fix in v4: `COMPETITION_TRACEABILITY_REQUIRED.md` is mandatory.

## Non-negotiable v4 rule

A feature is not “done” because a button exists. It is done only when:

- the user can trigger it;
- it changes state or data;
- it persists if relevant;
- it emits trace/memory events if relevant;
- it has unit/integration/E2E tests;
- it appears in `validation/requirement_results.json` as pass.
