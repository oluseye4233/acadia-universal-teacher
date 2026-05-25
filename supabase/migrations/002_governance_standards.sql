-- MVP-DB-002/003: Governance log + Standards library

-- ─── LLM GOVERNANCE LOG (immutable — append-only) ────────────────────────────
CREATE TABLE public.llm_governance_log (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  institution_id    UUID NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  user_id           UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  llm_provider      TEXT NOT NULL,
  content_type      TEXT NOT NULL,
  content_id        UUID,
  safety_score      FLOAT,
  pedagogical_score FLOAT,
  policy_decision   TEXT NOT NULL CHECK (policy_decision IN ('APPROVED','REVIEW_REQUIRED','REJECT')),
  gate_results      JSONB DEFAULT '{}',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Append-only via RLS — no UPDATE or DELETE
ALTER TABLE public.llm_governance_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "governance_log_insert_only" ON public.llm_governance_log
  FOR INSERT WITH CHECK (institution_id = (auth.jwt() ->> 'institution_id')::UUID);

CREATE POLICY "governance_log_read" ON public.llm_governance_log
  FOR SELECT USING (institution_id = (auth.jwt() ->> 'institution_id')::UUID);

-- No UPDATE or DELETE policies = effectively immutable per MVP-DB-003

CREATE INDEX governance_log_institution_date_idx ON public.llm_governance_log
  (institution_id, created_at DESC);

-- ─── STANDARDS LIBRARY (MVP-STD-001) ─────────────────────────────────────────
CREATE TABLE public.standards (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code              TEXT NOT NULL UNIQUE,
  title             TEXT NOT NULL,
  framework         TEXT NOT NULL,   -- No CHECK constraint — seed data has 20+ frameworks
  country           CHAR(15),        -- ISO country code or 'INTERNATIONAL'/'EU'
  level             TEXT,
  subject           TEXT,
  grade_range       TEXT,
  description       TEXT NOT NULL,
  embedding         VECTOR(1536),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- pgvector index for standards alignment
CREATE INDEX standards_embedding_idx ON public.standards
  USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- Standards are public — no RLS needed
ALTER TABLE public.standards ENABLE ROW LEVEL SECURITY;
CREATE POLICY "standards_public_read" ON public.standards
  FOR SELECT USING (TRUE);

-- ─── INGESTION CREDITS & KOPA ASSESSMENTS ────────────────────────────────────

-- Tracks learner KOPA score history over time
CREATE TABLE public.kopa_history (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  learner_id        UUID NOT NULL REFERENCES public.learner_profiles(id) ON DELETE CASCADE,
  assessment_data   JSONB NOT NULL,
  overall_score     FLOAT NOT NULL,
  archetype         TEXT,
  assessed_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.kopa_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "kopa_institution_isolation" ON public.kopa_history
  FOR ALL USING (
    learner_id IN (
      SELECT id FROM public.learner_profiles
      WHERE institution_id = (auth.jwt() ->> 'institution_id')::UUID
    )
  );

-- ─── UPDATED_AT TRIGGERS ─────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER set_institutions_updated_at BEFORE UPDATE ON public.institutions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_knowledge_assets_updated_at BEFORE UPDATE ON public.knowledge_assets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_curricula_updated_at BEFORE UPDATE ON public.curricula
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_video_scripts_updated_at BEFORE UPDATE ON public.video_scripts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_learner_profiles_updated_at BEFORE UPDATE ON public.learner_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
