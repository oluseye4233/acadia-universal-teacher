-- MVP-DB-001: Core schema
-- ACADIA Universal Teacher — 7 core tables with RLS

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "vector";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ─── INSTITUTIONS ──────────────────────────────────────────────────────────────
CREATE TABLE public.institutions (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name              TEXT NOT NULL,
  type              TEXT NOT NULL CHECK (type IN ('k12', 'higher_education', 'corporate', 'homeschool')),
  country_code      CHAR(2) NOT NULL,
  pil_levels_enabled INT[] DEFAULT ARRAY[0,1,2,3,4,5,6,7,8,9,10],
  standards_selected JSONB DEFAULT '[]',
  llm_governance_config JSONB DEFAULT '{"provider":"claude","content_filter":"standard","log_interactions":true,"require_socrates":true,"gdpr_mode":false,"coppa_mode":false}',
  subscription_tier TEXT NOT NULL DEFAULT 'trial' CHECK (subscription_tier IN ('trial','starter','professional','enterprise')),
  onboarding_state  JSONB DEFAULT '{}',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── KNOWLEDGE ASSETS ─────────────────────────────────────────────────────────
CREATE TABLE public.knowledge_assets (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  institution_id    UUID NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  title             TEXT NOT NULL,
  source_type       TEXT NOT NULL CHECK (source_type IN ('pdf','docx','txt','md','url')),
  raw_content_url   TEXT,
  raw_text          TEXT,
  knowledge_graph   JSONB DEFAULT '[]',
  embedding         VECTOR(1536),
  concept_count     INT DEFAULT 0,
  bloom_coverage    JSONB DEFAULT '{}',
  complexity_score  FLOAT DEFAULT 0,
  processing_status TEXT NOT NULL DEFAULT 'pending'
                    CHECK (processing_status IN ('pending','parsing','building_graph','extracting','complete','error')),
  error_message     TEXT,
  estimated_learning_hours FLOAT DEFAULT 0,
  isced_domain      TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Full-text search index on knowledge_assets
CREATE INDEX knowledge_assets_fts_idx ON public.knowledge_assets
  USING gin(to_tsvector('english', title || ' ' || COALESCE(raw_text, '')));

-- pgvector index for semantic search
CREATE INDEX knowledge_assets_embedding_idx ON public.knowledge_assets
  USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- ─── CURRICULA ────────────────────────────────────────────────────────────────
CREATE TABLE public.curricula (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  institution_id    UUID NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  knowledge_asset_ids UUID[] DEFAULT '{}',
  title             TEXT NOT NULL,
  pil_level         INT NOT NULL CHECK (pil_level BETWEEN 0 AND 10),
  bloom_level       INT DEFAULT 3 CHECK (bloom_level BETWEEN 1 AND 6),
  standards_aligned JSONB DEFAULT '[]',
  curriculum_data   JSONB DEFAULT '{}',
  bloom_coverage    JSONB DEFAULT '{}',
  readability_score FLOAT DEFAULT 0,
  socrates_status   TEXT DEFAULT 'pending' CHECK (socrates_status IN ('pending','cleared','conditional','rejected')),
  status            TEXT NOT NULL DEFAULT 'draft'
                    CHECK (status IN ('draft','reviewing','approved','archived')),
  created_by        UUID,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX curricula_fts_idx ON public.curricula
  USING gin(to_tsvector('english', title));

-- ─── SCHEMES OF WORK ─────────────────────────────────────────────────────────
CREATE TABLE public.schemes_of_work (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  curriculum_id     UUID NOT NULL REFERENCES public.curricula(id) ON DELETE CASCADE,
  institution_id    UUID NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  week_number       INT NOT NULL CHECK (week_number > 0),
  sow_data          JSONB NOT NULL DEFAULT '{}',
  translations      JSONB DEFAULT '{}',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (curriculum_id, week_number)
);

-- ─── VIDEO SCRIPTS ────────────────────────────────────────────────────────────
CREATE TABLE public.video_scripts (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sow_id            UUID REFERENCES public.schemes_of_work(id) ON DELETE SET NULL,
  institution_id    UUID NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  title             TEXT NOT NULL,
  script_content    JSONB NOT NULL DEFAULT '{}',
  language          CHAR(2) NOT NULL DEFAULT 'en',
  klarity_score     FLOAT DEFAULT 0,
  rendered_video_urls JSONB DEFAULT '{}',
  status            TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','approved','rendered')),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── LEARNER PROFILES ─────────────────────────────────────────────────────────
CREATE TABLE public.learner_profiles (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  institution_id    UUID NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  user_id           UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  name              TEXT NOT NULL,
  pil_level         INT NOT NULL CHECK (pil_level BETWEEN 0 AND 10),
  age               INT CHECK (age > 0 AND age < 120),
  is_minor          BOOLEAN GENERATED ALWAYS AS (age IS NOT NULL AND age < 13) STORED,
  disc_profile      TEXT CHECK (disc_profile IN ('D','I','S','C')),
  kopa_assessment   JSONB DEFAULT '{}',
  learning_history  JSONB DEFAULT '[]',
  subject_interests TEXT[] DEFAULT '{}',
  parental_consent  BOOLEAN DEFAULT FALSE,
  guardian_email    TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── SOCRATES AUDITS ──────────────────────────────────────────────────────────
CREATE TABLE public.socrates_audits (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  institution_id    UUID NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  content_id        UUID NOT NULL,
  content_type      TEXT NOT NULL CHECK (content_type IN ('curriculum','sow','script','knowledge_asset')),
  cleared_claims    INT DEFAULT 0,
  flagged_claims    INT DEFAULT 0,
  clearance_status  TEXT NOT NULL CHECK (clearance_status IN ('CLEARED','CONDITIONAL','REJECTED')),
  certificate       JSONB DEFAULT '{}',
  audit_data        JSONB DEFAULT '{}',
  layers_applied    INT[] DEFAULT ARRAY[1,2,3],
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── WHISPER SESSIONS ─────────────────────────────────────────────────────────
CREATE TABLE public.whisper_sessions (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  institution_id    UUID NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  learner_id        UUID REFERENCES public.learner_profiles(id) ON DELETE SET NULL,
  sow_week_id       UUID REFERENCES public.schemes_of_work(id) ON DELETE SET NULL,
  user_id           UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  interaction_log   JSONB DEFAULT '[]',
  exchange_count    INT DEFAULT 0,
  bloom_levels_hit  INT[] DEFAULT '{}',
  started_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at          TIMESTAMPTZ,
  session_summary   JSONB DEFAULT '{}'
);

-- ─── ROW LEVEL SECURITY ──────────────────────────────────────────────────────
ALTER TABLE public.institutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.curricula ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schemes_of_work ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.video_scripts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learner_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.socrates_audits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.whisper_sessions ENABLE ROW LEVEL SECURITY;

-- Institution isolation: users can only see their own institution's data
CREATE POLICY "institution_isolation" ON public.institutions
  FOR ALL USING (id = (auth.jwt() ->> 'institution_id')::UUID);

CREATE POLICY "institution_isolation" ON public.knowledge_assets
  FOR ALL USING (institution_id = (auth.jwt() ->> 'institution_id')::UUID);

CREATE POLICY "institution_isolation" ON public.curricula
  FOR ALL USING (institution_id = (auth.jwt() ->> 'institution_id')::UUID);

CREATE POLICY "institution_isolation" ON public.schemes_of_work
  FOR ALL USING (institution_id = (auth.jwt() ->> 'institution_id')::UUID);

CREATE POLICY "institution_isolation" ON public.video_scripts
  FOR ALL USING (institution_id = (auth.jwt() ->> 'institution_id')::UUID);

CREATE POLICY "institution_isolation" ON public.learner_profiles
  FOR ALL USING (institution_id = (auth.jwt() ->> 'institution_id')::UUID);

CREATE POLICY "institution_isolation" ON public.socrates_audits
  FOR ALL USING (institution_id = (auth.jwt() ->> 'institution_id')::UUID);

CREATE POLICY "institution_isolation" ON public.whisper_sessions
  FOR ALL USING (institution_id = (auth.jwt() ->> 'institution_id')::UUID);
