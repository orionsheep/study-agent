# RAG, Safety, and Verifier Required Specification

## Course knowledge base

The system must support at least one complete seed course knowledge base. Recommended seed: AI/ML/CS course, such as `人工智能导论`.

Required ingestion:

- document upload;
- Markdown/text parsing;
- chunking;
- embedding/vector storage;
- knowledge point extraction;
- prerequisite edge extraction;
- source_refs creation;
- retrieval by topic and profile.

Required files:

```text
services/api/app/rag/document_loader.py
services/api/app/rag/parser.py
services/api/app/rag/chunker.py
services/api/app/rag/embedder.py
services/api/app/rag/retriever.py
services/api/app/rag/knowledge_graph.py
services/api/app/rag/citation_manager.py
services/api/app/rag/course_seed.py
```

## source_refs

Every generated academic resource must include source_refs unless it is explicitly marked as external/unverified.

source_ref fields:

- document_id;
- chunk_id;
- course_id;
- chapter/section;
- page optional;
- quote_span optional;
- confidence.

## Verifier gates

Every generated resource must pass:

- schema validation;
- source_refs validation;
- factual grounding check;
- difficulty/profile fit check;
- quiz answer consistency check;
- code safety check;
- image prompt safety check;
- content safety check;
- prompt injection guard.

Verifier output:

```json
{
  "passed": true,
  "score": 0.0,
  "issues": [],
  "source_coverage": 0.0,
  "profile_fit": 0.0,
  "safety": "pass"
}
```

## Required tests

- resource without source_refs fails verifier;
- hallucinated source_ref fails;
- quiz answer mismatch fails;
- unsafe code command fails;
- prompt injection attempt is blocked;
- valid RAG-grounded document passes;
- verifier result is persisted and shown in resource card.
