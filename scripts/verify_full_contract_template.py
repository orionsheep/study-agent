#!/usr/bin/env python3
"""Template for generated project validation.
Codex must copy/adapt this into learnforge-v2-product/scripts/verify_requirement_results.py.
"""
import json
import sys
from pathlib import Path

project = Path.cwd()
pack = project.parent / 'learnforge_v4_all_requirements_test_gated_goal_pack'
req_file = pack / 'requirements' / 'requirements.json'
results_file = project / 'validation' / 'requirement_results.json'

req = json.loads(req_file.read_text())['requirements']
results = json.loads(results_file.read_text())
if isinstance(results, dict) and 'results' in results:
    results = results['results']
by_id = {r['requirement_id']: r for r in results}
missing = []
failed = []
for item in req:
    rid = item['id']
    r = by_id.get(rid)
    if not r:
        missing.append(rid)
    elif r.get('status') != 'pass':
        failed.append((rid, r.get('status'), r.get('notes')))
if missing or failed:
    print('Requirement validation failed')
    print('Missing:', missing)
    print('Failed:', failed)
    sys.exit(1)
print(f'All {len(req)} requirements pass')
