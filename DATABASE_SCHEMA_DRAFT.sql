-- Draft schema; Codex must create migrations/models from this.
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE students (
  id UUID PRIMARY KEY,
  display_name TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE courses (
  id UUID PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE student_profiles (
  id UUID PRIMARY KEY,
  student_id UUID NOT NULL REFERENCES students(id),
  course_id UUID REFERENCES courses(id),
  profile_json JSONB NOT NULL DEFAULT '{}',
  version INT NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE edu_memories (
  id UUID PRIMARY KEY,
  student_id UUID NOT NULL REFERENCES students(id),
  course_id UUID REFERENCES courses(id),
  knowledge_point_id UUID,
  memory_type TEXT NOT NULL,
  content TEXT NOT NULL,
  structured_payload JSONB NOT NULL DEFAULT '{}',
  confidence DOUBLE PRECISION NOT NULL DEFAULT 0.5,
  importance DOUBLE PRECISION NOT NULL DEFAULT 0.5,
  decay_rate DOUBLE PRECISION NOT NULL DEFAULT 0.0,
  evidence_type TEXT NOT NULL,
  source_event_id UUID,
  source_agent TEXT,
  valid_from TIMESTAMP NOT NULL DEFAULT now(),
  valid_until TIMESTAMP,
  embedding vector,
  tags TEXT[] NOT NULL DEFAULT '{}',
  version INT NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE learning_events (
  id UUID PRIMARY KEY,
  student_id UUID NOT NULL REFERENCES students(id),
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE mastery_records (
  id UUID PRIMARY KEY,
  student_id UUID NOT NULL REFERENCES students(id),
  course_id UUID REFERENCES courses(id),
  knowledge_point_id UUID NOT NULL,
  mastery_score DOUBLE PRECISION NOT NULL DEFAULT 0,
  confidence DOUBLE PRECISION NOT NULL DEFAULT 0.5,
  evidence_json JSONB NOT NULL DEFAULT '{}',
  updated_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE course_documents (
  id UUID PRIMARY KEY,
  course_id UUID NOT NULL REFERENCES courses(id),
  title TEXT NOT NULL,
  file_url TEXT,
  parser TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE document_chunks (
  id UUID PRIMARY KEY,
  document_id UUID NOT NULL REFERENCES course_documents(id),
  course_id UUID NOT NULL REFERENCES courses(id),
  chunk_index INT NOT NULL,
  content TEXT NOT NULL,
  source_ref JSONB NOT NULL DEFAULT '{}',
  embedding vector,
  created_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE knowledge_points (
  id UUID PRIMARY KEY,
  course_id UUID NOT NULL REFERENCES courses(id),
  title TEXT NOT NULL,
  description TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'
);

CREATE TABLE knowledge_edges (
  id UUID PRIMARY KEY,
  course_id UUID NOT NULL REFERENCES courses(id),
  source_id UUID NOT NULL,
  target_id UUID NOT NULL,
  relation TEXT NOT NULL,
  confidence DOUBLE PRECISION NOT NULL DEFAULT 0.5
);

CREATE TABLE learning_paths (
  id UUID PRIMARY KEY,
  student_id UUID NOT NULL REFERENCES students(id),
  course_id UUID REFERENCES courses(id),
  title TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE learning_path_nodes (
  id UUID PRIMARY KEY,
  path_id UUID NOT NULL REFERENCES learning_paths(id),
  title TEXT NOT NULL,
  status TEXT NOT NULL,
  mastery_required DOUBLE PRECISION,
  current_mastery DOUBLE PRECISION,
  payload JSONB NOT NULL DEFAULT '{}'
);

CREATE TABLE resources (
  id UUID PRIMARY KEY,
  student_id UUID REFERENCES students(id),
  course_id UUID REFERENCES courses(id),
  knowledge_point_id UUID,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  difficulty TEXT,
  content_json JSONB NOT NULL DEFAULT '{}',
  file_url TEXT,
  source_refs JSONB NOT NULL DEFAULT '[]',
  personalized_reason TEXT,
  quality_score DOUBLE PRECISION,
  verifier_result JSONB,
  created_by_skill TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE canvas_apps (
  id UUID PRIMARY KEY,
  student_id UUID REFERENCES students(id),
  conversation_id UUID,
  resource_id UUID REFERENCES resources(id),
  app_type TEXT NOT NULL,
  title TEXT NOT NULL,
  icon TEXT,
  status TEXT NOT NULL,
  render_mode TEXT NOT NULL,
  state TEXT NOT NULL,
  layout JSONB NOT NULL DEFAULT '{}',
  payload JSONB NOT NULL DEFAULT '{}',
  source_refs JSONB NOT NULL DEFAULT '[]',
  personalized_reason TEXT,
  created_by_agent TEXT,
  created_by_skill TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE chat_app_links (
  id UUID PRIMARY KEY,
  message_id UUID NOT NULL,
  app_id UUID NOT NULL REFERENCES canvas_apps(id),
  label TEXT NOT NULL,
  action TEXT NOT NULL,
  anchor_text TEXT,
  source_run_id UUID,
  created_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE app_events (
  id UUID PRIMARY KEY,
  app_id UUID NOT NULL REFERENCES canvas_apps(id),
  student_id UUID REFERENCES students(id),
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE quiz_questions (
  id UUID PRIMARY KEY,
  resource_id UUID REFERENCES resources(id),
  question_type TEXT NOT NULL,
  prompt TEXT NOT NULL,
  options JSONB,
  answer JSONB NOT NULL,
  explanation TEXT,
  knowledge_point_id UUID,
  difficulty TEXT,
  misconception_tags TEXT[] NOT NULL DEFAULT '{}',
  source_refs JSONB NOT NULL DEFAULT '[]'
);

CREATE TABLE quiz_submissions (
  id UUID PRIMARY KEY,
  student_id UUID NOT NULL REFERENCES students(id),
  question_id UUID NOT NULL REFERENCES quiz_questions(id),
  answer JSONB NOT NULL,
  is_correct BOOLEAN NOT NULL,
  evaluation JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE agent_runs (
  id UUID PRIMARY KEY,
  student_id UUID REFERENCES students(id),
  task_type TEXT NOT NULL,
  input_json JSONB NOT NULL DEFAULT '{}',
  output_json JSONB NOT NULL DEFAULT '{}',
  status TEXT NOT NULL,
  model_name TEXT,
  latency_ms INT,
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE agent_steps (
  id UUID PRIMARY KEY,
  run_id UUID NOT NULL REFERENCES agent_runs(id),
  step_order INT NOT NULL,
  agent_or_skill TEXT NOT NULL,
  input_json JSONB,
  output_json JSONB,
  status TEXT NOT NULL,
  latency_ms INT,
  error_message TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE verifier_results (
  id UUID PRIMARY KEY,
  resource_id UUID REFERENCES resources(id),
  passed BOOLEAN NOT NULL,
  score DOUBLE PRECISION NOT NULL,
  issues JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE image_assets (
  id UUID PRIMARY KEY,
  resource_id UUID REFERENCES resources(id),
  provider TEXT NOT NULL,
  prompt TEXT NOT NULL,
  file_url TEXT,
  overlay_labels JSONB NOT NULL DEFAULT '[]',
  metadata JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE feedbacks (
  id UUID PRIMARY KEY,
  student_id UUID REFERENCES students(id),
  resource_id UUID REFERENCES resources(id),
  app_id UUID REFERENCES canvas_apps(id),
  rating INT,
  comment TEXT,
  payload JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP NOT NULL DEFAULT now()
);
