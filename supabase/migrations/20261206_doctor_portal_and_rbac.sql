-- =============================================================================
-- RIDOH CRM — INTEGRATED DOCTOR'S PORTAL, RBAC & STAFF ACCOUNTABILITY MIGRATION
-- File: supabase/migrations/20261206_doctor_portal_and_rbac.sql
-- =============================================================================
-- NON-DESTRUCTIVE & IDEMPOTENT:
-- - Zero DROP TABLE / TRUNCATE statements.
-- - Preserves existing public.clinical_intakes, public.clinical_audit_logs,
--   and private storage bucket clinical-attachments untouched.
-- - Enforces FORCE ROW LEVEL SECURITY and revokes PUBLIC, anon, and
--   authenticated table privileges so all clinical and administrative data
--   is accessed exclusively through server-enforced Next.js RBAC APIs using
--   the server-only SUPABASE_SERVICE_ROLE_KEY.
-- - DO NOT RUN against live production until management approves rollout.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. Server-Managed CRM Users & Role Assignments (Trusted RBAC — NEVER user_metadata)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.crm_users (
  user_id UUID PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (
    role IN ('DOCTOR', 'CLINICAL_COORDINATOR', 'ADMIN_STAFF', 'MANAGEMENT')
  ),
  can_approve_briefs BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  revoked_at TIMESTAMPTZ,
  revocation_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_crm_users_role_active
  ON public.crm_users (role, is_active);

CREATE INDEX IF NOT EXISTS idx_crm_users_email_lower
  ON public.crm_users (LOWER(email));

ALTER TABLE public.crm_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crm_users FORCE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.crm_users FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.crm_users TO service_role;

-- -----------------------------------------------------------------------------
-- 2. Authoritative CRM Appointment Records (UTC timestamps; booking_status != outcome)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.crm_appointments (
  appointment_id TEXT PRIMARY KEY,
  customer_reference TEXT NOT NULL,
  reference_type TEXT NOT NULL CHECK (
    reference_type IN ('CLINICAL_INTAKE', 'GENERAL_ENQUIRY')
  ),
  patient_name TEXT NOT NULL,
  caregiver_name TEXT,
  caregiver_relationship TEXT,
  contact_phone TEXT NOT NULL,
  contact_whatsapp TEXT,
  contact_email TEXT,
  programme TEXT NOT NULL,
  consultation_type TEXT NOT NULL CHECK (
    consultation_type IN ('Physical', 'Online')
  ),
  scheduled_start_utc TIMESTAMPTZ NOT NULL,
  scheduled_end_utc TIMESTAMPTZ NOT NULL,
  booking_status TEXT NOT NULL DEFAULT 'SCHEDULED' CHECK (
    booking_status IN ('SCHEDULED', 'CONFIRMED', 'RESCHEDULED', 'CANCELLED')
  ),
  assigned_doctor_id UUID NOT NULL REFERENCES public.crm_users (user_id),
  assigned_doctor_name TEXT NOT NULL,
  meeting_url TEXT,
  meeting_source TEXT NOT NULL DEFAULT 'NONE' CHECK (
    meeting_source IN ('NONE', 'MANUAL', 'GOOGLE_CALENDAR')
  ),
  version INTEGER NOT NULL DEFAULT 1,
  created_by_id TEXT NOT NULL,
  created_by_name TEXT NOT NULL,
  updated_by_id TEXT NOT NULL,
  updated_by_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_crm_appointments_window CHECK (scheduled_end_utc > scheduled_start_utc)
);

CREATE INDEX IF NOT EXISTS idx_crm_appointments_doctor_start
  ON public.crm_appointments (assigned_doctor_id, scheduled_start_utc DESC);

CREATE INDEX IF NOT EXISTS idx_crm_appointments_customer_ref
  ON public.crm_appointments (customer_reference);

CREATE INDEX IF NOT EXISTS idx_crm_appointments_status
  ON public.crm_appointments (booking_status);

ALTER TABLE public.crm_appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crm_appointments FORCE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.crm_appointments FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.crm_appointments TO service_role;

-- -----------------------------------------------------------------------------
-- 3. Immutable Appointment Scheduling & Booking History
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.crm_appointment_history (
  history_id TEXT PRIMARY KEY,
  appointment_id TEXT NOT NULL REFERENCES public.crm_appointments (appointment_id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (
    action IN (
      'SCHEDULED',
      'CONFIRMED',
      'RESCHEDULED',
      'CANCELLED',
      'DOCTOR_REASSIGNED',
      'MEET_LINK_UPDATED'
    )
  ),
  previous_start_utc TIMESTAMPTZ,
  new_start_utc TIMESTAMPTZ,
  previous_status TEXT,
  new_status TEXT,
  note TEXT,
  actor_id TEXT NOT NULL,
  actor_name TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_crm_appointment_history_apt
  ON public.crm_appointment_history (appointment_id, created_at DESC);

ALTER TABLE public.crm_appointment_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crm_appointment_history FORCE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.crm_appointment_history FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.crm_appointment_history TO service_role;

-- -----------------------------------------------------------------------------
-- 4. Versioned Clinical Briefs & Approval History
--    Workflow: DRAFT -> AWAITING_APPROVAL -> APPROVED (or RETURNED_FOR_CORRECTION)
--    Revising an APPROVED brief ALWAYS inserts a new row (version + 1).
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.crm_clinical_briefs (
  brief_id TEXT PRIMARY KEY,
  appointment_id TEXT NOT NULL REFERENCES public.crm_appointments (appointment_id) ON DELETE CASCADE,
  customer_reference TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (
    status IN ('DRAFT', 'AWAITING_APPROVAL', 'APPROVED', 'RETURNED_FOR_CORRECTION')
  ),
  summary TEXT NOT NULL,
  key_concerns TEXT,
  caregiver_goals TEXT,
  clinical_flags TEXT,
  author_id TEXT NOT NULL,
  author_name TEXT NOT NULL,
  reviewer_id TEXT,
  reviewer_name TEXT,
  review_note TEXT,
  submitted_at TIMESTAMPTZ,
  reviewed_at TIMESTAMPTZ,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (appointment_id, version)
);

CREATE INDEX IF NOT EXISTS idx_crm_clinical_briefs_apt_ver
  ON public.crm_clinical_briefs (appointment_id, version DESC);

CREATE INDEX IF NOT EXISTS idx_crm_clinical_briefs_status
  ON public.crm_clinical_briefs (status);

ALTER TABLE public.crm_clinical_briefs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crm_clinical_briefs FORCE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.crm_clinical_briefs FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.crm_clinical_briefs TO service_role;

-- -----------------------------------------------------------------------------
-- 5. Consultation Outcomes (Strictly Separate from Appointment Booking Status)
--    Never auto-completed by elapsed time; never triggers emails or Calendar writes.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.crm_consultation_outcomes (
  outcome_id TEXT PRIMARY KEY,
  appointment_id TEXT NOT NULL REFERENCES public.crm_appointments (appointment_id) ON DELETE CASCADE,
  customer_reference TEXT NOT NULL,
  outcome TEXT NOT NULL CHECK (
    outcome IN ('COMPLETED', 'NO_ANSWER', 'FOLLOW_UP_NEEDED')
  ),
  updated_by_id UUID NOT NULL REFERENCES public.crm_users (user_id),
  updated_by_name TEXT NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_crm_consultation_outcomes_apt
  ON public.crm_consultation_outcomes (appointment_id, recorded_at DESC);

ALTER TABLE public.crm_consultation_outcomes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crm_consultation_outcomes FORCE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.crm_consultation_outcomes FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.crm_consultation_outcomes TO service_role;

-- -----------------------------------------------------------------------------
-- 6. Private Clinical Notes (Strictly Doctor-Only — Inaccessible to Admin & Management)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.crm_private_clinical_notes (
  note_id TEXT PRIMARY KEY,
  appointment_id TEXT NOT NULL REFERENCES public.crm_appointments (appointment_id) ON DELETE CASCADE,
  outcome_id TEXT REFERENCES public.crm_consultation_outcomes (outcome_id) ON DELETE SET NULL,
  customer_reference TEXT NOT NULL,
  note_body TEXT NOT NULL,
  author_id UUID NOT NULL REFERENCES public.crm_users (user_id),
  author_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_crm_private_clinical_notes_apt
  ON public.crm_private_clinical_notes (appointment_id, created_at DESC);

ALTER TABLE public.crm_private_clinical_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crm_private_clinical_notes FORCE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.crm_private_clinical_notes FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.crm_private_clinical_notes TO service_role;

-- -----------------------------------------------------------------------------
-- 7. Staff Accountability & Administrative Follow-Up Tasks
--    Separate from private clinical notes; never auto-sends customer messages.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.crm_followup_tasks (
  task_id TEXT PRIMARY KEY,
  customer_reference TEXT NOT NULL,
  appointment_id TEXT NOT NULL REFERENCES public.crm_appointments (appointment_id) ON DELETE CASCADE,
  instruction TEXT NOT NULL,
  assigned_staff_id UUID NOT NULL REFERENCES public.crm_users (user_id),
  assigned_staff_name TEXT NOT NULL,
  created_by_id UUID NOT NULL REFERENCES public.crm_users (user_id),
  created_by_name TEXT NOT NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  due_date_utc TIMESTAMPTZ NOT NULL,
  priority TEXT NOT NULL DEFAULT 'MEDIUM' CHECK (
    priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')
  ),
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (
    status IN ('PENDING', 'IN_PROGRESS', 'COMPLETED')
  ),
  completion_note TEXT,
  completed_at TIMESTAMPTZ,
  completed_by_id TEXT,
  completed_by_name TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_crm_followup_tasks_assignee_status
  ON public.crm_followup_tasks (assigned_staff_id, status, due_date_utc ASC);

CREATE INDEX IF NOT EXISTS idx_crm_followup_tasks_apt
  ON public.crm_followup_tasks (appointment_id);

CREATE INDEX IF NOT EXISTS idx_crm_followup_tasks_due
  ON public.crm_followup_tasks (status, due_date_utc ASC);

ALTER TABLE public.crm_followup_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crm_followup_tasks FORCE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.crm_followup_tasks FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.crm_followup_tasks TO service_role;

-- -----------------------------------------------------------------------------
-- 8. Immutable Follow-Up Task Audit History
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.crm_followup_task_audit (
  audit_id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL REFERENCES public.crm_followup_tasks (task_id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (
    action IN ('CREATED', 'STATUS_CHANGED', 'REASSIGNED', 'COMPLETED')
  ),
  previous_status TEXT,
  new_status TEXT,
  note TEXT,
  actor_id TEXT NOT NULL,
  actor_name TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_crm_followup_task_audit_task
  ON public.crm_followup_task_audit (task_id, created_at DESC);

ALTER TABLE public.crm_followup_task_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crm_followup_task_audit FORCE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.crm_followup_task_audit FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.crm_followup_task_audit TO service_role;

-- -----------------------------------------------------------------------------
-- 9. Google Calendar Synchronization & Reconciliation Metadata
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.crm_calendar_sync (
  sync_id TEXT PRIMARY KEY,
  appointment_id TEXT UNIQUE REFERENCES public.crm_appointments (appointment_id) ON DELETE CASCADE,
  calendar_id TEXT NOT NULL,
  google_event_id TEXT,
  recurring_event_id TEXT,
  original_start_time_utc TIMESTAMPTZ,
  sync_status TEXT NOT NULL DEFAULT 'NOT_SYNCED' CHECK (
    sync_status IN ('NOT_SYNCED', 'SIMULATED', 'SYNCED', 'ERROR', 'NEEDS_RECONCILIATION')
  ),
  idempotency_key TEXT UNIQUE NOT NULL,
  last_sync_error TEXT,
  last_synced_at TIMESTAMPTZ,
  raw_external_summary TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_crm_calendar_sync_event
  ON public.crm_calendar_sync (calendar_id, google_event_id);

CREATE INDEX IF NOT EXISTS idx_crm_calendar_sync_status
  ON public.crm_calendar_sync (sync_status);

ALTER TABLE public.crm_calendar_sync ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crm_calendar_sync FORCE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.crm_calendar_sync FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.crm_calendar_sync TO service_role;

COMMIT;
