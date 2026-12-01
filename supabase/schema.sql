-- =============================================================================
-- RIDOH CRM — NON-DESTRUCTIVE SUPABASE CLINICAL DATABASE & PRIVATE STORAGE SETUP
-- Target Project: ridoh-digital-healthcare-dev
-- =============================================================================
-- Instructions:
-- 1. Open your Supabase project (ridoh-digital-healthcare-dev) -> SQL Editor.
-- 2. Paste this entire script and click "Run".
-- 3. This script is 100% NON-DESTRUCTIVE: it preserves all existing rows and
--    buckets, adds any missing columns/indexes, enforces Row Level Security (RLS),
--    and revokes anonymous/public access so only the server-side
--    SUPABASE_SERVICE_ROLE_KEY can read or write clinical records.
-- =============================================================================

BEGIN;

-- 1. Create Structured Clinical Intakes Table (if not already present)
CREATE TABLE IF NOT EXISTS public.clinical_intakes (
  intake_id TEXT PRIMARY KEY,
  programme TEXT NOT NULL DEFAULT 'Premium Personalized Autism Care Program',
  parent_name TEXT NOT NULL DEFAULT 'N/A',
  child_name TEXT NOT NULL DEFAULT 'N/A',
  child_age TEXT,
  whatsapp TEXT NOT NULL DEFAULT 'N/A',
  preferred_consultation TEXT,
  token TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days'),
  revoked BOOLEAN NOT NULL DEFAULT FALSE,
  revoked_at TIMESTAMPTZ,
  revocation_reason TEXT,
  attachments_count INTEGER NOT NULL DEFAULT 0,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb
);

-- Non-destructively ensure all required columns exist if the table was created in an earlier iteration
ALTER TABLE public.clinical_intakes ADD COLUMN IF NOT EXISTS programme TEXT NOT NULL DEFAULT 'Premium Personalized Autism Care Program';
ALTER TABLE public.clinical_intakes ADD COLUMN IF NOT EXISTS parent_name TEXT NOT NULL DEFAULT 'N/A';
ALTER TABLE public.clinical_intakes ADD COLUMN IF NOT EXISTS child_name TEXT NOT NULL DEFAULT 'N/A';
ALTER TABLE public.clinical_intakes ADD COLUMN IF NOT EXISTS child_age TEXT;
ALTER TABLE public.clinical_intakes ADD COLUMN IF NOT EXISTS whatsapp TEXT NOT NULL DEFAULT 'N/A';
ALTER TABLE public.clinical_intakes ADD COLUMN IF NOT EXISTS preferred_consultation TEXT;
ALTER TABLE public.clinical_intakes ADD COLUMN IF NOT EXISTS token TEXT NOT NULL DEFAULT '';
ALTER TABLE public.clinical_intakes ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
ALTER TABLE public.clinical_intakes ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days');
ALTER TABLE public.clinical_intakes ADD COLUMN IF NOT EXISTS revoked BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.clinical_intakes ADD COLUMN IF NOT EXISTS revoked_at TIMESTAMPTZ;
ALTER TABLE public.clinical_intakes ADD COLUMN IF NOT EXISTS revocation_reason TEXT;
ALTER TABLE public.clinical_intakes ADD COLUMN IF NOT EXISTS attachments_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.clinical_intakes ADD COLUMN IF NOT EXISTS payload JSONB NOT NULL DEFAULT '{}'::jsonb;

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_clinical_intakes_created_at
  ON public.clinical_intakes (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_clinical_intakes_programme
  ON public.clinical_intakes (programme);

-- Enable & Force Row Level Security (RLS) - Zero public/anon policies
ALTER TABLE public.clinical_intakes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clinical_intakes FORCE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.clinical_intakes FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.clinical_intakes TO service_role;

-- 2. Create Clinical Access Audit Logs Table (NDPA Compliance)
CREATE TABLE IF NOT EXISTS public.clinical_audit_logs (
  log_id TEXT PRIMARY KEY,
  intake_id TEXT,
  action TEXT NOT NULL,
  actor TEXT NOT NULL,
  status TEXT NOT NULL,
  client_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.clinical_audit_logs ADD COLUMN IF NOT EXISTS intake_id TEXT;
ALTER TABLE public.clinical_audit_logs ADD COLUMN IF NOT EXISTS action TEXT NOT NULL DEFAULT 'AUDIT_EVENT';
ALTER TABLE public.clinical_audit_logs ADD COLUMN IF NOT EXISTS actor TEXT NOT NULL DEFAULT 'SYSTEM';
ALTER TABLE public.clinical_audit_logs ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'SUCCESS';
ALTER TABLE public.clinical_audit_logs ADD COLUMN IF NOT EXISTS client_hash TEXT NOT NULL DEFAULT 'ip_unknown';
ALTER TABLE public.clinical_audit_logs ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_clinical_audit_logs_created_at
  ON public.clinical_audit_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_clinical_audit_logs_intake_id
  ON public.clinical_audit_logs (intake_id);

ALTER TABLE public.clinical_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clinical_audit_logs FORCE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.clinical_audit_logs FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.clinical_audit_logs TO service_role;

-- 3. Private Storage Bucket for Supporting Clinical Attachments
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'clinical-attachments',
  'clinical-attachments',
  FALSE,
  15728640, -- 15MB per file limit
  ARRAY[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/msword',
    'image/jpeg',
    'image/png'
  ]
)
ON CONFLICT (id) DO UPDATE
SET
  public = FALSE,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

COMMIT;
