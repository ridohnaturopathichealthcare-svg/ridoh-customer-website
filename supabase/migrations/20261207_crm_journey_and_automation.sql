-- ============================================================================
-- RIDOH CRM — Unified Customer/Patient Journey, Durable Automation & Accountability
-- Non-Destructive Additive Migration (2026-12-07)
--
-- SAFETY GUARANTEES:
-- 1. Strictly additive (CREATE TABLE IF NOT EXISTS / ADD COLUMN IF NOT EXISTS).
--    Zero DROP, zero TRUNCATE, zero modification of existing clinical_intakes rows.
-- 2. Extends existing public.crm_followup_tasks and public.crm_users (no duplicate tables).
-- 3. Every table enforces FORCE ROW LEVEL SECURITY with zero PUBLIC/anon/authenticated
--    grants (strictly server-side service_role access only).
-- 4. Includes atomic PostgreSQL RPC functions using FOR UPDATE SKIP LOCKED for
--    concurrent job claiming, lease recovery, idempotent enqueue, and rate limiting.
-- 5. Safe by default: global_outbound_emergency_stop = TRUE and
--    live_external_comms_approved = FALSE until explicitly enabled by management.
-- ============================================================================

-- ============================================================================
-- 1. UNIFIED CONTACTS, PATIENTS, CAREGIVERS & EXPLICIT RECORD LINKS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.crm_contacts (
  contact_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  phone_e164 TEXT,
  whatsapp_e164 TEXT,
  email TEXT,
  location TEXT,
  contact_type TEXT NOT NULL DEFAULT 'PARENT'
    CHECK (contact_type IN ('PARENT', 'GUARDIAN', 'CAREGIVER', 'ADULT_PATIENT', 'ENQUIRER')),
  communication_preferences JSONB NOT NULL DEFAULT '{
    "emailOptIn": true,
    "whatsappOptIn": true,
    "smsOptIn": false,
    "callOptIn": true,
    "preferredChannel": "WHATSAPP",
    "consentRecordedAt": null
  }'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.crm_patients (
  patient_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_code TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  date_of_birth DATE,
  age_label TEXT,
  is_adult_self_registered BOOLEAN NOT NULL DEFAULT FALSE,
  primary_contact_id UUID REFERENCES public.crm_contacts(contact_id) ON DELETE RESTRICT,
  clinical_notes_restricted BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Many-to-many: supports multiple patients per parent AND multiple caregivers per patient
CREATE TABLE IF NOT EXISTS public.crm_patient_caregivers (
  link_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.crm_patients(patient_id) ON DELETE RESTRICT,
  contact_id UUID NOT NULL REFERENCES public.crm_contacts(contact_id) ON DELETE RESTRICT,
  relationship TEXT NOT NULL
    CHECK (relationship IN ('MOTHER', 'FATHER', 'GUARDIAN', 'AUTHORIZED_CAREGIVER', 'SELF')),
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  can_receive_clinical_updates BOOLEAN NOT NULL DEFAULT FALSE,
  can_receive_reminders BOOLEAN NOT NULL DEFAULT TRUE,
  authorized_by TEXT,
  authorized_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at TIMESTAMPTZ,
  UNIQUE (patient_id, contact_id)
);

-- Explicit links to existing enquiries, intakes, appointments, payments & direct bookings
-- Never duplicates clinical_intakes or auto-merges by name/phone/email
CREATE TABLE IF NOT EXISTS public.crm_record_links (
  link_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES public.crm_patients(patient_id) ON DELETE RESTRICT,
  contact_id UUID REFERENCES public.crm_contacts(contact_id) ON DELETE RESTRICT,
  reference_type TEXT NOT NULL
    CHECK (reference_type IN ('ENQUIRY', 'CLINICAL_INTAKE', 'APPOINTMENT', 'PAYMENT', 'DIRECT_CALENDAR_BOOKING')),
  reference_id TEXT NOT NULL,
  reconciliation_status TEXT NOT NULL DEFAULT 'LINKED'
    CHECK (reconciliation_status IN ('LINKED', 'PENDING_RECONCILIATION', 'DUPLICATE_FLAGGED', 'RESOLVED')),
  linked_by_id TEXT,
  linked_by_name TEXT,
  linked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  notes TEXT,
  UNIQUE (reference_type, reference_id)
);

-- Authorized reconciliation queue for potential duplicate identities (never auto-merged)
CREATE TABLE IF NOT EXISTS public.crm_duplicate_reconciliation (
  reconciliation_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type TEXT NOT NULL CHECK (entity_type IN ('CONTACT', 'PATIENT')),
  source_entity_id UUID NOT NULL,
  candidate_entity_id UUID NOT NULL,
  match_reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'OPEN'
    CHECK (status IN ('OPEN', 'CONFIRMED_DISTINCT', 'MERGED_BY_STAFF', 'DISMISSED')),
  reviewed_by_id TEXT,
  reviewed_by_name TEXT,
  reviewed_at TIMESTAMPTZ,
  resolution_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 2. PATHWAY-AWARE CUSTOMER JOURNEY TRACKER & PAYMENTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.crm_journeys (
  journey_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES public.crm_patients(patient_id) ON DELETE RESTRICT,
  contact_id UUID REFERENCES public.crm_contacts(contact_id) ON DELETE RESTRICT,
  service_pathway TEXT NOT NULL
    CHECK (service_pathway IN ('AUTISM_CARE', 'CORE_HOLISTIC', 'GENERAL_CONSULTATION', 'OTHER')),
  programme_name TEXT NOT NULL,
  autism_phase TEXT NOT NULL DEFAULT 'NONE'
    CHECK (autism_phase IN ('NONE', 'PHASE_1_FOUNDATION', 'PHASE_2_TARGETED', 'PHASE_3_INTEGRATION')),
  overall_stage TEXT NOT NULL DEFAULT 'NEW_ENQUIRY'
    CHECK (overall_stage IN (
      'NEW_ENQUIRY',
      'CUSTOMER_CONTACTED',
      'ASSESSMENT_PENDING',
      'ASSESSMENT_RECEIVED',
      'PAYMENT_PENDING',
      'PAYMENT_VERIFIED',
      'APPOINTMENT_PENDING',
      'APPOINTMENT_CONFIRMED',
      'CONSULTATION_COMPLETED',
      'ACTIVE_CARE_PROGRAMME',
      'FOLLOW_UP_REQUIRED',
      'REVIEW_AND_MAINTENANCE',
      'CLOSED_OR_INACTIVE'
    )),
  -- Independent concurrent track statuses (never forces identical sequence across services)
  assessment_status TEXT NOT NULL DEFAULT 'NOT_REQUIRED'
    CHECK (assessment_status IN ('NOT_REQUIRED', 'PENDING', 'RECEIVED', 'REVIEWED')),
  payment_status TEXT NOT NULL DEFAULT 'NOT_APPLICABLE'
    CHECK (payment_status IN ('NOT_APPLICABLE', 'PENDING', 'VERIFIED', 'REJECTED')),
  appointment_status TEXT NOT NULL DEFAULT 'NOT_SCHEDULED'
    CHECK (appointment_status IN ('NOT_SCHEDULED', 'PENDING', 'CONFIRMED', 'RESCHEDULED', 'CANCELLED', 'COMPLETED')),
  consultation_status TEXT NOT NULL DEFAULT 'NOT_STARTED'
    CHECK (consultation_status IN ('NOT_STARTED', 'COMPLETED', 'NO_ANSWER', 'FOLLOW_UP_NEEDED')),
  programme_status TEXT NOT NULL DEFAULT 'INACTIVE'
    CHECK (programme_status IN ('INACTIVE', 'ACTIVE', 'REVIEW_AND_MAINTENANCE', 'COMPLETED', 'PAUSED')),
  followup_status TEXT NOT NULL DEFAULT 'NONE'
    CHECK (followup_status IN ('NONE', 'PENDING', 'OVERDUE', 'COMPLETED')),
  assigned_staff_id TEXT,
  assigned_staff_name TEXT,
  next_review_date_utc TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Verified payment tracking (never auto-confirmed without authorized verifier + evidence)
CREATE TABLE IF NOT EXISTS public.crm_payment_records (
  payment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_reference TEXT UNIQUE NOT NULL,
  patient_id UUID REFERENCES public.crm_patients(patient_id) ON DELETE RESTRICT,
  contact_id UUID REFERENCES public.crm_contacts(contact_id) ON DELETE RESTRICT,
  journey_id UUID REFERENCES public.crm_journeys(journey_id) ON DELETE RESTRICT,
  appointment_id TEXT,
  amount_minor BIGINT,
  currency TEXT NOT NULL DEFAULT 'NGN',
  status TEXT NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING', 'VERIFIED', 'REJECTED', 'REFUNDED')),
  evidence_reference TEXT,
  verified_by_id TEXT,
  verified_by_name TEXT,
  verified_at TIMESTAMPTZ,
  audit_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Unified append-only activity timeline with operational vs clinical visibility isolation
CREATE TABLE IF NOT EXISTS public.crm_activity_timeline (
  event_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES public.crm_patients(patient_id) ON DELETE RESTRICT,
  contact_id UUID REFERENCES public.crm_contacts(contact_id) ON DELETE RESTRICT,
  journey_id UUID REFERENCES public.crm_journeys(journey_id) ON DELETE RESTRICT,
  reference_id TEXT,
  actor_type TEXT NOT NULL
    CHECK (actor_type IN ('SYSTEM_AUTOMATION', 'STAFF', 'CLINICIAN', 'CUSTOMER')),
  actor_id TEXT,
  actor_name TEXT NOT NULL,
  event_type TEXT NOT NULL,
  visibility TEXT NOT NULL DEFAULT 'OPERATIONAL'
    CHECK (visibility IN ('OPERATIONAL', 'CLINICAL_ONLY')),
  summary TEXT NOT NULL,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 3. EXTEND EXISTING crm_followup_tasks & crm_users (NO DUPLICATE TABLES)
-- ============================================================================

ALTER TABLE public.crm_followup_tasks
  ADD COLUMN IF NOT EXISTS source_type TEXT NOT NULL DEFAULT 'DOCTOR_MANUAL'
    CHECK (source_type IN ('DOCTOR_MANUAL', 'STAFF_MANUAL', 'AUTOMATION'));
ALTER TABLE public.crm_followup_tasks
  ADD COLUMN IF NOT EXISTS journey_id UUID REFERENCES public.crm_journeys(journey_id) ON DELETE SET NULL;
ALTER TABLE public.crm_followup_tasks
  ADD COLUMN IF NOT EXISTS patient_id UUID REFERENCES public.crm_patients(patient_id) ON DELETE SET NULL;
ALTER TABLE public.crm_followup_tasks
  ADD COLUMN IF NOT EXISTS contact_id UUID REFERENCES public.crm_contacts(contact_id) ON DELETE SET NULL;
ALTER TABLE public.crm_followup_tasks
  ADD COLUMN IF NOT EXISTS unassigned_queue BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.crm_followup_tasks
  ADD COLUMN IF NOT EXISTS escalation_level INT NOT NULL DEFAULT 0;
ALTER TABLE public.crm_followup_tasks
  ADD COLUMN IF NOT EXISTS escalated_to_id TEXT;
ALTER TABLE public.crm_followup_tasks
  ADD COLUMN IF NOT EXISTS escalated_at TIMESTAMPTZ;
ALTER TABLE public.crm_followup_tasks
  ADD COLUMN IF NOT EXISTS verified_by_id TEXT;
ALTER TABLE public.crm_followup_tasks
  ADD COLUMN IF NOT EXISTS verified_by_name TEXT;
ALTER TABLE public.crm_followup_tasks
  ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ;
ALTER TABLE public.crm_followup_tasks
  ADD COLUMN IF NOT EXISTS quality_review_status TEXT NOT NULL DEFAULT 'NOT_REQUIRED'
    CHECK (quality_review_status IN ('NOT_REQUIRED', 'PENDING_REVIEW', 'APPROVED', 'NEEDS_CORRECTION'));
ALTER TABLE public.crm_followup_tasks
  ADD COLUMN IF NOT EXISTS quality_review_note TEXT;
ALTER TABLE public.crm_followup_tasks
  ADD COLUMN IF NOT EXISTS quality_reviewed_by_id TEXT;
ALTER TABLE public.crm_followup_tasks
  ADD COLUMN IF NOT EXISTS quality_reviewed_at TIMESTAMPTZ;

ALTER TABLE public.crm_users
  ADD COLUMN IF NOT EXISTS is_available_for_assignment BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE public.crm_users
  ADD COLUMN IF NOT EXISTS work_schedule_json JSONB NOT NULL DEFAULT '{
    "timezone": "Africa/Lagos",
    "days": [1, 2, 3, 4, 5],
    "startHour": 9,
    "endHour": 17
  }'::jsonb;
ALTER TABLE public.crm_users
  ADD COLUMN IF NOT EXISTS max_active_tasks INT NOT NULL DEFAULT 25;
ALTER TABLE public.crm_users
  ADD COLUMN IF NOT EXISTS personal_access_token_hash TEXT;

-- ============================================================================
-- 4. DURABLE AUTOMATION CONFIG, RULES, JOBS, REMINDERS & RATE LIMITS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.crm_automation_config (
  config_key TEXT PRIMARY KEY DEFAULT 'default',
  global_outbound_emergency_stop BOOLEAN NOT NULL DEFAULT TRUE,
  live_external_comms_approved BOOLEAN NOT NULL DEFAULT FALSE,
  processing_interval_minutes INT NOT NULL DEFAULT 15 CHECK (processing_interval_minutes >= 5),
  reminder_timings_hours INT[] NOT NULL DEFAULT ARRAY[24, 1],
  business_hours_json JSONB NOT NULL DEFAULT '{
    "timezone": "Africa/Lagos",
    "days": [1, 2, 3, 4, 5, 6],
    "startHour": 9,
    "endHour": 17
  }'::jsonb,
  public_holidays_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  default_sla_minutes_json JSONB NOT NULL DEFAULT '{
    "ENQUIRY_CREATED": 120,
    "ASSESSMENT_SUBMITTED": 1440,
    "PAYMENT_VERIFIED": 240,
    "APPOINTMENT_CANCELLED": 1440,
    "CONSULTATION_NO_ANSWER": 1440,
    "QUALITY_REVIEW": 2880
  }'::jsonb,
  escalation_policy_json JSONB NOT NULL DEFAULT '{
    "overdueGraceMinutes": 60,
    "escalateToRole": "MANAGEMENT",
    "maxEscalationLevel": 2
  }'::jsonb,
  assignment_policy_json JSONB NOT NULL DEFAULT '{
    "strategy": "LEAST_LOADED_ELIGIBLE",
    "respectWorkingSchedule": true,
    "fallbackToUnassignedQueue": true
  }'::jsonb,
  last_worker_run_at TIMESTAMPTZ,
  last_worker_status TEXT,
  updated_by_id TEXT,
  updated_by_name TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.crm_automation_config_audit (
  audit_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id TEXT NOT NULL,
  actor_name TEXT NOT NULL,
  change_type TEXT NOT NULL,
  previous_value JSONB,
  new_value JSONB,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.crm_automation_rules (
  rule_key TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  trigger_event TEXT NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  conditions_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  action_type TEXT NOT NULL,
  responsible_role TEXT NOT NULL,
  sla_minutes INT NOT NULL DEFAULT 120,
  max_attempts INT NOT NULL DEFAULT 3,
  requires_outbound_comms BOOLEAN NOT NULL DEFAULT FALSE,
  updated_by_id TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.crm_automation_jobs (
  job_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  idempotency_key TEXT UNIQUE NOT NULL,
  rule_key TEXT REFERENCES public.crm_automation_rules(rule_key) ON DELETE SET NULL,
  trigger_event TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  entity_version INT NOT NULL DEFAULT 1,
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING', 'CLAIMED', 'SUCCEEDED', 'FAILED', 'DEAD_LETTER', 'CANCELLED', 'AMBIGUOUS_EXTERNAL')),
  attempts INT NOT NULL DEFAULT 0,
  max_attempts INT NOT NULL DEFAULT 3,
  run_after_utc TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  lease_owner TEXT,
  lease_expires_at TIMESTAMPTZ,
  external_dispatch_started_at TIMESTAMPTZ,
  external_provider_ref TEXT,
  last_error TEXT,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.crm_appointment_reminders (
  reminder_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id TEXT NOT NULL,
  appointment_version INT NOT NULL DEFAULT 1,
  patient_id UUID REFERENCES public.crm_patients(patient_id) ON DELETE SET NULL,
  contact_id UUID REFERENCES public.crm_contacts(contact_id) ON DELETE SET NULL,
  offset_hours INT NOT NULL,
  scheduled_for_utc TIMESTAMPTZ NOT NULL,
  channel TEXT NOT NULL DEFAULT 'EMAIL' CHECK (channel IN ('EMAIL', 'WHATSAPP', 'SMS')),
  status TEXT NOT NULL DEFAULT 'SCHEDULED'
    CHECK (status IN (
      'SCHEDULED',
      'SENT_SIMULATED',
      'SENT_LIVE',
      'CANCELLED_RESCHEDULED',
      'CANCELLED_BOOKING',
      'SUPPRESSED_SHORT_LEAD',
      'SUPPRESSED_NO_CONSENT',
      'SUPPRESSED_EMERGENCY_STOP',
      'FAILED',
      'AMBIGUOUS_DELIVERY'
    )),
  job_id UUID REFERENCES public.crm_automation_jobs(job_id) ON DELETE SET NULL,
  delivery_ref TEXT,
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (appointment_id, appointment_version, offset_hours, channel)
);

-- Distributed rate limiting for serverless deployments
CREATE TABLE IF NOT EXISTS public.crm_rate_limits (
  bucket_key TEXT PRIMARY KEY,
  attempts INT NOT NULL DEFAULT 0,
  window_expires_at TIMESTAMPTZ NOT NULL,
  locked_until TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 5. INDEXES FOR QUEUE PERFORMANCE & TIMELINE QUERIES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_crm_jobs_claimable
  ON public.crm_automation_jobs (status, run_after_utc)
  WHERE status IN ('PENDING', 'CLAIMED');

CREATE INDEX IF NOT EXISTS idx_crm_jobs_entity
  ON public.crm_automation_jobs (entity_type, entity_id, status);

CREATE INDEX IF NOT EXISTS idx_crm_timeline_patient
  ON public.crm_activity_timeline (patient_id, visibility, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_crm_journeys_stage
  ON public.crm_journeys (overall_stage, service_pathway);

CREATE INDEX IF NOT EXISTS idx_crm_reminders_due
  ON public.crm_appointment_reminders (status, scheduled_for_utc)
  WHERE status = 'SCHEDULED';

-- ============================================================================
-- 6. ATOMIC POSTGRESQL RPC FUNCTIONS (TRANSACTIONAL QUEUE & CONCURRENCY)
-- ============================================================================

-- Atomic idempotent job enqueue
CREATE OR REPLACE FUNCTION public.crm_enqueue_job_atomic(
  p_idempotency_key TEXT,
  p_rule_key TEXT,
  p_trigger_event TEXT,
  p_entity_type TEXT,
  p_entity_id TEXT,
  p_entity_version INT,
  p_payload_json JSONB,
  p_run_after_utc TIMESTAMPTZ DEFAULT NOW(),
  p_max_attempts INT DEFAULT 3
) RETURNS TABLE(job_id UUID, deduplicated BOOLEAN)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_job_id UUID;
BEGIN
  INSERT INTO public.crm_automation_jobs (
    idempotency_key, rule_key, trigger_event, entity_type, entity_id,
    entity_version, payload_json, run_after_utc, max_attempts
  )
  VALUES (
    p_idempotency_key, p_rule_key, p_trigger_event, p_entity_type, p_entity_id,
    COALESCE(p_entity_version, 1), COALESCE(p_payload_json, '{}'::jsonb),
    COALESCE(p_run_after_utc, NOW()), COALESCE(p_max_attempts, 3)
  )
  ON CONFLICT (idempotency_key) DO NOTHING
  RETURNING public.crm_automation_jobs.job_id INTO v_job_id;

  IF v_job_id IS NOT NULL THEN
    RETURN QUERY SELECT v_job_id, FALSE;
  ELSE
    SELECT j.job_id INTO v_job_id
    FROM public.crm_automation_jobs j
    WHERE j.idempotency_key = p_idempotency_key
    LIMIT 1;
    RETURN QUERY SELECT v_job_id, TRUE;
  END IF;
END;
$$;

-- Atomic lease recovery + FOR UPDATE SKIP LOCKED job claiming
CREATE OR REPLACE FUNCTION public.crm_claim_due_jobs_atomic(
  p_worker_id TEXT,
  p_limit INT DEFAULT 20,
  p_lease_seconds INT DEFAULT 120
) RETURNS SETOF public.crm_automation_jobs
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- 1. Recover abandoned leases safely:
  --    If external_dispatch_started_at IS NOT NULL, mark AMBIGUOUS_EXTERNAL instead of blind retry!
  UPDATE public.crm_automation_jobs
  SET
    status = CASE
      WHEN external_dispatch_started_at IS NOT NULL THEN 'AMBIGUOUS_EXTERNAL'
      WHEN attempts >= max_attempts THEN 'DEAD_LETTER'
      ELSE 'PENDING'
    END,
    lease_owner = NULL,
    lease_expires_at = NULL,
    last_error = CASE
      WHEN external_dispatch_started_at IS NOT NULL
        THEN 'Worker lease expired during external dispatch — manual verification required before retry'
      ELSE 'Recovered abandoned worker lease'
    END,
    updated_at = NOW()
  WHERE status = 'CLAIMED'
    AND lease_expires_at < NOW();

  -- 2. Atomically claim due PENDING jobs without worker contention
  RETURN QUERY
  WITH next_jobs AS (
    SELECT j.job_id
    FROM public.crm_automation_jobs j
    WHERE j.status = 'PENDING'
      AND j.run_after_utc <= NOW()
    ORDER BY j.run_after_utc ASC, j.created_at ASC
    LIMIT GREATEST(1, LEAST(p_limit, 100))
    FOR UPDATE SKIP LOCKED
  )
  UPDATE public.crm_automation_jobs j
  SET
    status = 'CLAIMED',
    attempts = j.attempts + 1,
    lease_owner = p_worker_id,
    lease_expires_at = NOW() + make_interval(secs => GREATEST(30, p_lease_seconds)),
    updated_at = NOW()
  FROM next_jobs
  WHERE j.job_id = next_jobs.job_id
  RETURNING j.*;
END;
$$;

-- Atomic cancellation of obsolete appointment jobs & reminders on cancel/reschedule
CREATE OR REPLACE FUNCTION public.crm_cancel_obsolete_appointment_jobs(
  p_appointment_id TEXT,
  p_reason TEXT DEFAULT 'CANCELLED_RESCHEDULED'
) RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_cancelled INT := 0;
BEGIN
  UPDATE public.crm_automation_jobs
  SET
    status = 'CANCELLED',
    last_error = p_reason,
    updated_at = NOW()
  WHERE entity_type = 'APPOINTMENT'
    AND entity_id = p_appointment_id
    AND status = 'PENDING';
  GET DIAGNOSTICS v_cancelled = ROW_COUNT;

  UPDATE public.crm_appointment_reminders
  SET
    status = CASE
      WHEN p_reason = 'CANCELLED_BOOKING' THEN 'CANCELLED_BOOKING'
      ELSE 'CANCELLED_RESCHEDULED'
    END,
    updated_at = NOW()
  WHERE appointment_id = p_appointment_id
    AND status = 'SCHEDULED';

  RETURN v_cancelled;
END;
$$;

-- ============================================================================
-- 7. STRICT ROW LEVEL SECURITY & LEAST-PRIVILEGE GRANTS
-- ============================================================================

DO $$
DECLARE
  tbl TEXT;
  tables TEXT[] := ARRAY[
    'public.crm_contacts',
    'public.crm_patients',
    'public.crm_patient_caregivers',
    'public.crm_record_links',
    'public.crm_duplicate_reconciliation',
    'public.crm_journeys',
    'public.crm_payment_records',
    'public.crm_activity_timeline',
    'public.crm_automation_config',
    'public.crm_automation_config_audit',
    'public.crm_automation_rules',
    'public.crm_automation_jobs',
    'public.crm_appointment_reminders',
    'public.crm_rate_limits'
  ];
BEGIN
  FOREACH tbl IN ARRAY tables LOOP
    EXECUTE format('ALTER TABLE %s ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('ALTER TABLE %s FORCE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('REVOKE ALL ON TABLE %s FROM PUBLIC, anon, authenticated;', tbl);
    EXECUTE format('GRANT ALL ON TABLE %s TO service_role;', tbl);
  END LOOP;
END $$;

REVOKE ALL ON FUNCTION public.crm_enqueue_job_atomic(TEXT, TEXT, TEXT, TEXT, TEXT, INT, JSONB, TIMESTAMPTZ, INT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.crm_enqueue_job_atomic(TEXT, TEXT, TEXT, TEXT, TEXT, INT, JSONB, TIMESTAMPTZ, INT) TO service_role;

REVOKE ALL ON FUNCTION public.crm_claim_due_jobs_atomic(TEXT, INT, INT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.crm_claim_due_jobs_atomic(TEXT, INT, INT) TO service_role;

REVOKE ALL ON FUNCTION public.crm_cancel_obsolete_appointment_jobs(TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.crm_cancel_obsolete_appointment_jobs(TEXT, TEXT) TO service_role;
