-- =============================================================================
-- RIDOH CRM — SUPABASE CLINICAL INTAKE DATABASE & PRIVATE STORAGE SCHEMA
-- =============================================================================
-- Instructions:
-- Run this SQL script in your Supabase project's SQL Editor.
-- All tables enforce Row Level Security (RLS) with ZERO public/anonymous access.
-- Only the server-side SUPABASE_SERVICE_ROLE_KEY can read or write records.
-- =============================================================================

-- 1. Structured Clinical Intakes Table
CREATE TABLE IF NOT EXISTS public.clinical_intakes (
  intake_id TEXT PRIMARY KEY,
  programme TEXT NOT NULL,
  parent_name TEXT NOT NULL,
  child_name TEXT NOT NULL,
  child_age TEXT,
  whatsapp TEXT NOT NULL,
  preferred_consultation TEXT,
  token TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  revoked BOOLEAN NOT NULL DEFAULT FALSE,
  revoked_at TIMESTAMPTZ,
  revocation_reason TEXT,
  attachments_count INTEGER NOT NULL DEFAULT 0,
  payload JSONB NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_clinical_intakes_created_at
  ON public.clinical_intakes (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_clinical_intakes_programme
  ON public.clinical_intakes (programme);

-- Enable Row Level Security (RLS) - Deny all public/anon client access
ALTER TABLE public.clinical_intakes ENABLE ROW LEVEL SECURITY;

-- 2. Clinical Access Audit Logs Table (NDPA Compliance)
CREATE TABLE IF NOT EXISTS public.clinical_audit_logs (
  log_id TEXT PRIMARY KEY,
  intake_id TEXT,
  action TEXT NOT NULL,
  actor TEXT NOT NULL,
  status TEXT NOT NULL,
  client_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.clinical_audit_logs ENABLE ROW LEVEL SECURITY;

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
SET public = FALSE;
