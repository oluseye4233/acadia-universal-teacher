# ACADIA Universal Teacher

> **AI-powered intelligence layer for institutions of any type, size, or philosophy.**
>
> SPARTAN Cert: `SPRT-ACADIA-MVP-2026-05-001` · FORGE Institute Ultra Premium

ACADIA (Adaptive Curriculum and Differentiated Instruction AI) is a Next.js 15 + Supabase platform that delivers:

- 🧠 **KOPA diagnostic** — 30-question learner profiling (Knowledge, Orientation, Process, Achievement)
- 📚 **AI curriculum generation** — Claude Sonnet 4.5, SOCRATES-audited, standards-aligned
- 📅 **Schemes of Work** — weekly lesson plans at any Bloom's level with DeepL translations
- 🎤 **WHISPER classroom** — real-time Socratic push-to-talk teaching assistant
- 🛡 **LLM Governance Layer** — 3-gate policy engine, append-only audit log, COPPA/GDPR enforcement
- 🎬 **Video scripts** — KLARITY-scored, ElevenLabs-rendered, PIL-matched voice

---

## Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 15 (App Router), Tailwind CSS |
| Database | Supabase PostgreSQL + RLS |
| Vector search | pgvector (1536-dim, ivfflat) |
| Auth | Supabase Auth + custom JWT claims (institution_id, role) |
| AI | Anthropic Claude Sonnet 4.5 |
| STT | OpenAI Whisper |
| TTS | ElevenLabs (PIL-matched voices) |
| Translation | DeepL Pro (25 Tier 1 languages) |
| Storage | Supabase Storage (audio, documents) |
| Edge Functions | Deno (Supabase Functions) |
| Email | Resend |

---

## Quick Start

### 1. Clone & install

```bash
git clone https://github.com/oluseye4233/acadia-universal-teacher
cd acadia-universal-teacher
npm install
```

### 2. Environment variables

```bash
cp .env.example .env.local
```

Fill in `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
ANTHROPIC_API_KEY=sk-ant-...
OPENAI_API_KEY=sk-...
ELEVENLABS_API_KEY=...
DEEPL_API_KEY=...
RESEND_API_KEY=re_...
```

### 3. Database migrations

```bash
# Apply in order:
supabase db push
# or run each file manually:
# 001_core_schema.sql
# 002_governance_standards.sql
# 003_institution_members.sql
```

### 4. Seed standards (optional)

```bash
npx tsx scripts/seed-standards.ts
```

### 5. Deploy Edge Functions

```bash
supabase functions deploy --all
```

### 6. Auth hook (JWT custom claims)

In Supabase Dashboard → Authentication → Hooks → JWT Claims:
- Function: `auth-hook`

### 7. Run locally

```bash
npm run dev
# Open http://localhost:3000
```

### 8. Onboard your institution

Navigate to `/onboarding` or `/onboarding/homeschool` for a guided 4-step setup.

---

## Architecture

### Database Tables

| Table | Purpose |
|-------|---------|
| `institutions` | Institution config, LLM governance, standards |
| `institution_members` | User→Institution mapping with roles (ADMIN, TEACHER, STUDENT, PARENT) |
| `knowledge_assets` | Uploaded documents with vector embeddings + knowledge graph |
| `curricula` | AI-generated curricula with SOCRATES status |
| `schemes_of_work` | Weekly lesson plans with translations |
| `video_scripts` | KLARITY-scored scripts with ElevenLabs renders |
| `learner_profiles` | KOPA assessment, DISC profile, PIL level, COPPA flag |
| `socrates_audits` | 3-layer epistemic audit results + certificate |
| `llm_governance_log` | Append-only AI interaction log (RLS enforced) |
| `standards` | 500+ standards with pgvector embeddings |
| `kopa_history` | Historical KOPA assessment records |
| `whisper_sessions` | WHISPER session logs with exchange transcripts |

### Row-Level Security

All tables enforce institution isolation:
```sql
USING (institution_id = (auth.jwt() ->> 'institution_id')::UUID)
```

The `llm_governance_log` is immutable — INSERT policy only, no UPDATE or DELETE.

### PIL System

| Level | Age Range | Complexity |
|-------|-----------|-----------|
| PIL-0 | 0–5 | Pre-literacy |
| PIL-1 | 5–8 | Early reader |
| PIL-2 | 8–11 | Intermediate |
| PIL-3 | 11–14 | Secondary |
| PIL-4 | 14–16 | GCSE/Pre-AP |
| PIL-5 | 16–19 | A-Level/AP |
| PIL-6 | 19–22 | Undergraduate |
| PIL-7 | 22–25 | Graduate |
| PIL-8+ | 25+ | Research/Professional |

### Bloom's Taxonomy Integration

Objectives generated using domain-specific verb banks per level (1=Remember → 6=Create).
WHISPER tracks `bloom_levels_hit` per session. SOCRATES validates Bloom alignment in curricula.

### COPPA Compliance

- `is_minor BOOLEAN GENERATED ALWAYS AS (age < 13) STORED` on `learner_profiles`
- Guardian notification within 60s of WHISPER session start (API route `/api/whisper/notify-guardian`)
- CHILD_SAFE_MODE injected into Claude system prompt for all minor sessions
- No minor PII retained beyond session log

---

## Edge Functions

| Function | Trigger | Purpose |
|----------|---------|---------|
| `parse-document` | File upload | Extract text from PDF/DOCX/PPTX |
| `build-knowledge-graph` | After parse | Concept extraction + pgvector embedding |
| `generate-curriculum` | Manual | Claude-generated curriculum |
| `socrates-audit` | Auto after generate | 3-layer epistemic audit |
| `generate-sow` | Manual | Weekly scheme of work |
| `generate-script` | Manual | KLARITY-scored video script |
| `translate-content` | Manual | DeepL Pro 25-language translation |
| `whisper-stt` | Push-to-talk | Whisper STT → Claude → ElevenLabs pipeline |
| `score-kopa` | Assessment submit | KOPA domain scoring + archetype |
| `auth-hook` | JWT issue | Inject institution_id + role into JWT |

---

## LLM Governance

ACADIA's 3-gate policy engine runs on every AI interaction:

1. **Content Safety Gate** — institutional content filter level (strict/standard/permissive)
2. **Pedagogical Alignment Gate** — validates response against Bloom's target + PIL level
3. **SOCRATES Epistemic Gate** — flags unsupported claims, logical gaps, cultural bias

Decisions: `APPROVED` | `REVIEW_REQUIRED` | `REJECT`

All decisions logged to `llm_governance_log` (append-only, viewable at `/governance`).

---

## Deployment

### Vercel (recommended)

```bash
vercel deploy --prod
```

Set all env vars in Vercel dashboard.

### Environment Requirements

- Node.js 20+
- Supabase project (Pro plan for pgvector + Edge Functions)
- OpenAI API (Whisper STT + embeddings)
- Anthropic API (Claude Sonnet 4.5)
- ElevenLabs API (TTS)
- DeepL Pro API (translations)
- Resend API (email)

---

## SPARTAN Certification

```
SPARTAN-ACADIA-MVP-2026-05-001
FORGE Institute · Ultra Premium · Stage 3
Feature Fidelity Score: 100%
Architecture Viability Score: 100%
Compression Ratio: 73% (169 prompts → 62 MVP prompts)
```

---

*ACADIA Universal Teacher · Junglenomics / FORGE Institute · 2026*
