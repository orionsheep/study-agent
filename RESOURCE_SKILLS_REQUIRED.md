# Required Skills

Every Skill below must have:

- Python implementation under `services/api/app/skills/`;
- Hermes `SKILL.md` under `services/api/hermes_profile/skills/<skill-name>/SKILL.md`;
- typed input/output schema;
- deterministic validation function;
- trace event emission;
- test coverage;
- resource output compatible with `LearningResource` schema.

## S01 Document Skill

Files:

- `services/api/app/skills/document_skill.py`
- `services/api/hermes_profile/skills/document-skill/SKILL.md`

Generates personalized Markdown course explanation.

Must include:

- title;
- personalized reason;
- difficulty;
- learning objectives;
- explanation;
- example;
- common mistakes;
- summary;
- source_refs.

## S02 Mindmap Skill

Generates Mermaid mindmap / Markmap JSON.

Must support:

- target topic;
- hierarchy;
- prerequisites;
- weak point highlights;
- clickable nodes linked to CanvasApps.

## S03 Quiz Skill

Generates and validates exercises.

Must support:

- single choice;
- multiple choice;
- true/false;
- fill in blank;
- short answer;
- code question.

Every question must have:

- answer;
- explanation;
- difficulty;
- knowledge_point_id;
- misconception_tags;
- source_refs.

## S04 PPT Skill

Generates PPT outline and `.pptx` file.

Use `python-pptx` or equivalent.

Must output:

- slide list;
- speaker notes;
- export URL;
- preview metadata;
- personalized structure differences.

## S05 Code Practice Skill

Generates code practice lab.

Must output:

- goal;
- environment;
- starter code;
- expected output;
- explanation;
- tests;
- extension task.

Must include safety guard for code execution. Do not run untrusted arbitrary code in the backend process.

## S06 Image Generation Skill

Uses MiMo to plan educational image prompt and image2 to generate image.

Must output:

- image prompt;
- image file asset or provider response reference;
- overlay labels rendered by frontend, not embedded Chinese-heavy text inside image;
- source_refs and teaching goal;
- safety check.

## S07 Video Script Skill

Generates short video/animation script, not necessarily full video.

Must output:

- storyboard;
- narration;
- visual description;
- keyframe prompts;
- animation steps;
- relation to canvas Demo App.

## S08 Reading Material Skill

Generates curated extension reading.

Must output:

- resource title;
- why recommended;
- prerequisite;
- reading guide;
- source_refs or explicit “external source required” marker.

## S09 Notes Skill

Summarizes Tutor Chat and App actions into a Notes App.

Must output:

- key conclusions;
- formulas;
- demo observations;
- mistakes and corrections;
- next actions;
- linked App IDs.

## S10 Dashboard Skill

Aggregates profile, mastery, memory evidence, learning path, recommendations.

Must output data for Dashboard App.

## S11 Resource Bundle Skill

Coordinates multi-resource generation from Planner output.

Must create at least 5 resource types for a learning task.

## S12 App Generation Skill

Converts resources into CanvasApps.

Must support:

- native app template selection;
- payload generation;
- source resource link;
- ChatAppLink creation.

## S13 Custom HTML App Skill

Secondary path only.

Uses sandbox iframe renderer protocol.

Must not replace native required Apps.

## S14 Verifier Skill

Can be separate from Verifier Agent implementation but must be callable by every resource generation flow.

Checks:

- JSON schema;
- source_refs;
- factual grounding;
- answer consistency;
- code safety;
- image prompt safety;
- personalized fit;
- sensitive content.

## S15 Memory Update Skill

Writes extracted stable facts, app events, spatial layout, quiz results, and resource feedback to EduMem0.

## S16 Course Ingestion Skill

Parses course files and builds RAG chunks, knowledge points, and prerequisites.
