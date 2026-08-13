# No Mock Completion Policy

Mock code may exist only under test-specific namespaces:

- `tests/`
- `fixtures/`
- `devtools/test_provider.py`

Production runtime must not default to mock.

Forbidden in production runtime success paths:

- mock tutor response;
- boundary_mock_adapter;
- fake provider;
- simulated MiMo;
- simulated Hermes;
- placeholder response;
- TODO real integration;
- in-memory only;
- hard-coded demo response;
- frontend-only fake stream.

`/health` and `/api/system/status` must not report ready if MiMo/Hermes/image2 are missing. They must report a blocked status with actionable reason.

The generated validation script must grep for forbidden phrases outside tests/docs and fail if found.
