# Hermes + MiMo + image2 Required Specification

## MiMo ModelGateway

Required files:

```text
services/api/app/model_gateway/base.py
services/api/app/model_gateway/mimo_client.py
services/api/app/model_gateway/router.py
services/api/app/model_gateway/structured_output.py
services/api/app/model_gateway/errors.py
```

Required behavior:

- reads `MIMO_API_KEY`, `MIMO_BASE_URL`, `MIMO_TEXT_MODEL`, `MIMO_FAST_MODEL`;
- implements OpenAI-compatible chat completions request;
- supports streaming and non-streaming;
- supports structured JSON output with Pydantic validation;
- supports timeout/retry/error mapping;
- exposes `validate_connection()` that performs a real provider check if credentials exist;
- if credentials missing, reports blocked, not ready;
- no mock default provider in production.

## MiMo thinking/reasoning compatibility

- default `MIMO_USE_THINKING=false` for stable demo;
- if thinking enabled, preserve and replay `reasoning_content` if provider requires it;
- tests must ensure message serialization does not drop provider-specific fields when enabled.

## Hermes Runtime

Required files:

```text
services/api/app/hermes_runtime/runtime.py
services/api/app/hermes_runtime/python_agent_adapter.py
services/api/app/hermes_runtime/cli_adapter.py
services/api/app/hermes_runtime/skill_sync.py
services/api/app/hermes_runtime/config_writer.py
services/api/app/hermes_runtime/status.py
services/api/hermes_profile/SOUL.md
services/api/hermes_profile/skills/*/SKILL.md
```

Required behavior:

- try Python `AIAgent` integration if Hermes package is installed;
- otherwise try CLI adapter if `hermes` command exists;
- writes Hermes config/home/profile for MiMo custom/OpenAI-compatible provider;
- syncs required SKILL.md files;
- exposes `/api/system/status` Hermes status;
- blocked if Hermes unavailable, not mock-ready;
- logs actual adapter used.

## image2 Image Gateway

Required files:

```text
services/api/app/image_gateway/base.py
services/api/app/image_gateway/image2_client.py
services/api/app/image_gateway/router.py
services/api/app/image_gateway/prompt_planner.py
```

Required behavior:

- reads `IMAGE2_API_KEY`, `IMAGE2_BASE_URL`, `IMAGE2_MODEL`;
- generates image from prompt;
- stores image asset metadata;
- supports label overlay metadata instead of relying on image model for Chinese-heavy text;
- runs safety/verifier check before publishing;
- blocked if credentials missing, not fake-ready.

## Tests

- ModelGateway config missing -> blocked status;
- invalid model response -> typed error;
- structured output schema failure -> retry or validation error;
- Hermes unavailable -> blocked status;
- Hermes skills directory exists and contains required SKILL.md files;
- image2 missing credentials -> blocked status;
- image prompt planner produces overlay labels and teaching goal.
