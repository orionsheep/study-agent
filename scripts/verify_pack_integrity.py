#!/usr/bin/env python3
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
req = json.loads((root / 'requirements' / 'requirements.json').read_text())
ids = [r['id'] for r in req['requirements']]
assert len(ids) == len(set(ids)), 'duplicate requirement IDs'
assert len(ids) >= 90, f'expected at least 90 requirements, got {len(ids)}'
required_docs = [
    'AGENT_TOPOLOGY_REQUIRED.md',
    'MEMORY_SYSTEM_REQUIRED.md',
    'APP_CANVAS_REQUIRED.md',
    'APP_PROTOCOL_REQUIRED.md',
    'RESOURCE_SKILLS_REQUIRED.md',
    'BACKEND_RUNTIME_REQUIRED.md',
    'HERMES_MIMO_IMAGE2_REQUIRED.md',
    'RAG_SAFETY_VERIFIER_REQUIRED.md',
    'DASHBOARD_LEARNING_LOOP_REQUIRED.md',
    'TEST_STANDARDS_REQUIRED.md',
    'CUSTOM_GENERATIVE_UI_REQUIRED.md',
    'COMPETITION_TRACEABILITY_REQUIRED.md',
    'NO_MOCK_POLICY.md',
]
missing = [d for d in required_docs if not (root / d).exists()]
assert not missing, f'missing docs: {missing}'
print(f'pack integrity ok: {len(ids)} requirements')
