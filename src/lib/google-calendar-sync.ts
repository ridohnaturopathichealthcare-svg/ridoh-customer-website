import crypto from "crypto";
import { withVerifiedGoogleBooking } from "./google-booking-authorization";
import {
  getCalendarSyncByAppointment,
  listCalendarSyncRecords,
  upsertCalendarSyncRecord,
} from "./crm-storage";
import { AppointmentRecord, CalendarSyncRecord, LAGOS_TIMEZONE } from "./crm-types";

/**
 * Isolated Google Calendar & Google Meet Synchronization Adapter.
 *
 * Architectural guarantees:
 * - CRM remains the authoritative source of clinical appointments, briefs, and outcomes.
 * - Never alters or shares credentials with the functioning Gmail OAuth configuration (`GMAIL_*`).
 * - Live Calendar writes stay strictly disabled unless BOTH `RIDOH_GOOGLE_BOOKING_MODE` is
 *   `staging`/`production` AND `RIDOH_GOOGLE_CALENDAR_SYNC_ENABLED === "true"`.
 * - Google Meet auto-generation (`conferenceData`) stays disabled unless
 *   `RIDOH_GOOGLE_MEET_AUTOGEN_ENABLED === "true"`, with manual Meet links always supported.
 * - Never includes clinical briefs, intake answers, attachments, or sensitive medical history
 *   in Google Calendar event descriptions (logistics & reference ID only).
 */

export interface CalendarEventInput {
  calendarId: string;
  idempotencyKey: string;
  appointmentId: string;
  customerReference: string;
  summary: string;
  startsAtUtc: string;
  endsAtUtc: string;
  timeZone: string;
  generateMeetLink: boolean;
  existingEventId?: string | null;
}

export interface ExternalCalendarEvent {
  eventId: string;
  calendarId: string;
  summary: string;
  startsAtUtc: string;
  endsAtUtc: string;
  status: "confirmed" | "cancelled";
  recurringEventId?: string | null;
  originalStartTimeUtc?: string | null;
  meetLink?: string | null;
  crmAppointmentId?: string | null;
}

export interface GoogleCalendarAdapter {
  readonly mode: "simulation" | "staging" | "production";
  upsertEvent(input: CalendarEventInput): Promise<{
    eventId: string;
    meetLink?: string | null;
    recurringEventId?: string | null;
  }>;
  cancelEvent(calendarId: string, eventId: string): Promise<void>;
  listEvents(calendarId: string, timeMinUtc: string, timeMaxUtc: string): Promise<ExternalCalendarEvent[]>;
}

/**
 * Deterministic in-memory / isolated simulated Google Calendar adapter for local development and tests.
 * Supports duplicate prevention, rescheduling, cancellation, recurring instances, Meet simulation,
 * error injection, and external direct-booking reconciliation tests without touching Google.
 */
export class SimulatedGoogleCalendarAdapter implements GoogleCalendarAdapter {
  readonly mode = "simulation" as const;
  private events = new Map<string, ExternalCalendarEvent>();
  private idempotencyIndex = new Map<string, string>();
  public simulateFailureMessage: string | null = null;

  seedExternalEvent(event: ExternalCalendarEvent): void {
    this.events.set(`${event.calendarId}:${event.eventId}`, event);
  }

  getStoredEvents(): ExternalCalendarEvent[] {
    return Array.from(this.events.values());
  }

  async upsertEvent(input: CalendarEventInput): Promise<{
    eventId: string;
    meetLink?: string | null;
    recurringEventId?: string | null;
  }> {
    if (this.simulateFailureMessage) {
      throw new Error(this.simulateFailureMessage);
    }

    const existingEventId =
      input.existingEventId || this.idempotencyIndex.get(input.idempotencyKey);

    const eventId =
      existingEventId ||
      `sim_evt_${crypto.createHash("sha256").update(input.idempotencyKey).digest("hex").slice(0, 12)}`;

    const key = `${input.calendarId}:${eventId}`;
    const prev = this.events.get(key);
    const meetLink =
      prev?.meetLink ||
      (input.generateMeetLink
        ? `https://meet.google.com/sim-${eventId.slice(-3)}-${eventId.slice(-7, -3)}-${eventId.slice(-10, -7)}`
        : null);

    this.events.set(key, {
      eventId,
      calendarId: input.calendarId,
      summary: input.summary,
      startsAtUtc: input.startsAtUtc,
      endsAtUtc: input.endsAtUtc,
      status: "confirmed",
      meetLink,
      crmAppointmentId: input.appointmentId,
      recurringEventId: prev?.recurringEventId || null,
      originalStartTimeUtc: prev?.originalStartTimeUtc || null,
    });
    this.idempotencyIndex.set(input.idempotencyKey, eventId);

    return { eventId, meetLink, recurringEventId: prev?.recurringEventId || null };
  }

  async cancelEvent(calendarId: string, eventId: string): Promise<void> {
    if (this.simulateFailureMessage) {
      throw new Error(this.simulateFailureMessage);
    }
    const key = `${calendarId}:${eventId}`;
    const existing = this.events.get(key);
    if (existing) {
      this.events.set(key, { ...existing, status: "cancelled" });
    }
  }

  async listEvents(
    calendarId: string,
    timeMinUtc: string,
    timeMaxUtc: string
  ): Promise<ExternalCalendarEvent[]> {
    if (this.simulateFailureMessage) {
      throw new Error(this.simulateFailureMessage);
    }
    const minMs = Date.parse(timeMinUtc);
    const maxMs = Date.parse(timeMaxUtc);
    return Array.from(this.events.values()).filter((e) => {
      if (e.calendarId !== calendarId) return false;
      const startMs = Date.parse(e.startsAtUtc);
      return startMs >= minMs && startMs <= maxMs;
    });
  }
}

/**
 * Live Google Calendar adapter — strictly gated behind `withVerifiedGoogleBooking()`
 * and explicit `RIDOH_GOOGLE_CALENDAR_SYNC_ENABLED=true`. Never executed unless explicitly authorized.
 */
export function createLiveGoogleCalendarAdapter(
  env: Record<string, string | undefined> = process.env,
  request: typeof fetch = fetch
): GoogleCalendarAdapter {
  const mode =
    env.RIDOH_GOOGLE_BOOKING_MODE === "production"
      ? "production"
      : env.RIDOH_GOOGLE_BOOKING_MODE === "staging"
      ? "staging"
      : "simulation";

  return {
    mode,
    async upsertEvent(input: CalendarEventInput) {
      if (env.RIDOH_GOOGLE_CALENDAR_SYNC_ENABLED !== "true") {
        throw new Error("Live Google Calendar synchronization is disabled by configuration.");
      }
      const res = await withVerifiedGoogleBooking(
        env,
        async (session) => {
          const base = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
            session.authorization.calendarId
          )}/events`;
          const isUpdate = Boolean(input.existingEventId);
          const url = isUpdate
            ? `${base}/${encodeURIComponent(input.existingEventId!)}?conferenceDataVersion=1`
            : `${base}?conferenceDataVersion=1`;

          const body: Record<string, unknown> = {
            summary: input.summary,
            description: `RIDOH Consultation Reference: ${input.customerReference}\nAppointment ID: ${input.appointmentId}`,
            start: { dateTime: input.startsAtUtc, timeZone: input.timeZone },
            end: { dateTime: input.endsAtUtc, timeZone: input.timeZone },
            extendedProperties: {
              private: {
                ridohAppointmentId: input.appointmentId,
                ridohIdempotencyKey: input.idempotencyKey,
              },
            },
          };

          if (input.generateMeetLink && !isUpdate) {
            body.conferenceData = {
              createRequest: {
                requestId: input.idempotencyKey,
                conferenceSolutionKey: { type: "hangoutsMeet" },
              },
            };
          }

          const apiRes = await request(url, {
            method: isUpdate ? "PATCH" : "POST",
            headers: { ...session.headers, "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          if (!apiRes.ok) {
            throw new Error(`Google Calendar write failed (HTTP ${apiRes.status}).`);
          }
          const json = (await apiRes.json()) as {
            id?: string;
            hangoutLink?: string;
            recurringEventId?: string;
          };
          if (!json.id) throw new Error("Google Calendar response missing event ID.");
          return {
            eventId: json.id,
            meetLink: json.hangoutLink || null,
            recurringEventId: json.recurringEventId || null,
          };
        },
        request
      );

      if ("mode" in res && res.mode === "simulation") {
        throw new Error("Google Calendar booking mode is simulation.");
      }
      return res as { eventId: string; meetLink?: string | null; recurringEventId?: string | null };
    },

    async cancelEvent(_calendarId: string, eventId: string) {
      if (env.RIDOH_GOOGLE_CALENDAR_SYNC_ENABLED !== "true") {
        throw new Error("Live Google Calendar synchronization is disabled by configuration.");
      }
      await withVerifiedGoogleBooking(
        env,
        async (session) => {
          const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
            session.authorization.calendarId
          )}/events/${encodeURIComponent(eventId)}`;
          const apiRes = await request(url, {
            method: "DELETE",
            headers: session.headers,
          });
          if (!apiRes.ok && apiRes.status !== 404 && apiRes.status !== 410) {
            throw new Error(`Google Calendar cancel failed (HTTP ${apiRes.status}).`);
          }
        },
        request
      );
    },

    async listEvents(_calendarId: string, timeMinUtc: string, timeMaxUtc: string) {
      if (env.RIDOH_GOOGLE_CALENDAR_SYNC_ENABLED !== "true") {
        throw new Error("Live Google Calendar synchronization is disabled by configuration.");
      }
      const res = await withVerifiedGoogleBooking(
        env,
        async (session) => {
          const url =
            `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
              session.authorization.calendarId
            )}/events?singleEvents=true&timeMin=${encodeURIComponent(
              timeMinUtc
            )}&timeMax=${encodeURIComponent(timeMaxUtc)}`;
          const apiRes = await request(url, { method: "GET", headers: session.headers });
          if (!apiRes.ok) {
            throw new Error(`Google Calendar list failed (HTTP ${apiRes.status}).`);
          }
          const json = (await apiRes.json()) as { items?: any[] };
          return (json.items || []).map((item) => ({
            eventId: String(item.id || ""),
            calendarId: session.authorization.calendarId,
            summary: String(item.summary || "External Calendar Booking"),
            startsAtUtc: String(item.start?.dateTime || item.start?.date || ""),
            endsAtUtc: String(item.end?.dateTime || item.end?.date || ""),
            status: item.status === "cancelled" ? ("cancelled" as const) : ("confirmed" as const),
            recurringEventId: item.recurringEventId || null,
            originalStartTimeUtc: item.originalStartTime?.dateTime || null,
            meetLink: item.hangoutLink || null,
            crmAppointmentId: item.extendedProperties?.private?.ridohAppointmentId || null,
          }));
        },
        request
      );
      if ("mode" in res && res.mode === "simulation") return [];
      return res as ExternalCalendarEvent[];
    },
  };
}

export function getCalendarIntegrationStatus(
  env: Record<string, string | undefined> = process.env
): {
  mode: "simulation" | "staging" | "production";
  liveCalendarSyncEnabled: boolean;
  meetAutoGenEnabled: boolean;
  directCalendarBookingsSupported: "SIMULATED_RECONCILIATION_ONLY" | "AWAITING_PRODUCTION_AUTH";
} {
  const rawMode = env.RIDOH_GOOGLE_BOOKING_MODE;
  const mode =
    rawMode === "production" || rawMode === "staging" ? rawMode : "simulation";
  const liveCalendarSyncEnabled =
    mode !== "simulation" && env.RIDOH_GOOGLE_CALENDAR_SYNC_ENABLED === "true";
  const meetAutoGenEnabled =
    liveCalendarSyncEnabled && env.RIDOH_GOOGLE_MEET_AUTOGEN_ENABLED === "true";

  return {
    mode,
    liveCalendarSyncEnabled,
    meetAutoGenEnabled,
    directCalendarBookingsSupported: liveCalendarSyncEnabled
      ? "AWAITING_PRODUCTION_AUTH"
      : "SIMULATED_RECONCILIATION_ONLY",
  };
}

/**
 * Synchronizes a CRM appointment (CONFIRMED, RESCHEDULED, or CANCELLED) to the provided
 * GoogleCalendarAdapter, persisting stable IDs, idempotency key, sync errors, and timestamps.
 * Never called on consultation outcome updates.
 */
export async function syncAppointmentWithCalendar(params: {
  appointment: AppointmentRecord;
  adapter: GoogleCalendarAdapter;
  calendarId?: string;
  generateMeetLink?: boolean;
}): Promise<{
  syncRecord: CalendarSyncRecord;
  generatedMeetLink?: string | null;
}> {
  const calendarId = params.calendarId || "ridoh-simulated-calendar";
  const existing = await getCalendarSyncByAppointment(params.appointment.appointmentId);
  const idempotencyKey =
    existing?.idempotencyKey || `ridoh-apt-${params.appointment.appointmentId}`;
  const now = new Date().toISOString();

  // Only CONFIRMED, RESCHEDULED, or CANCELLED appointments sync to Calendar
  if (params.appointment.bookingStatus === "SCHEDULED") {
    const syncRecord = await upsertCalendarSyncRecord({
      appointmentId: params.appointment.appointmentId,
      calendarId,
      googleEventId: existing?.googleEventId || null,
      recurringEventId: existing?.recurringEventId || null,
      originalStartTimeUtc: existing?.originalStartTimeUtc || null,
      syncStatus: "NOT_SYNCED",
      idempotencyKey,
      lastSyncError: null,
      lastSyncedAt: existing?.lastSyncedAt || null,
      rawExternalSummary: null,
    });
    return { syncRecord };
  }

  try {
    if (params.appointment.bookingStatus === "CANCELLED") {
      if (existing?.googleEventId) {
        await params.adapter.cancelEvent(calendarId, existing.googleEventId);
      }
      const syncRecord = await upsertCalendarSyncRecord({
        appointmentId: params.appointment.appointmentId,
        calendarId,
        googleEventId: existing?.googleEventId || null,
        recurringEventId: existing?.recurringEventId || null,
        originalStartTimeUtc: existing?.originalStartTimeUtc || null,
        syncStatus: params.adapter.mode === "simulation" ? "SIMULATED" : "SYNCED",
        idempotencyKey,
        lastSyncError: null,
        lastSyncedAt: now,
        rawExternalSummary: null,
      });
      return { syncRecord };
    }

    const res = await params.adapter.upsertEvent({
      calendarId,
      idempotencyKey,
      appointmentId: params.appointment.appointmentId,
      customerReference: params.appointment.customerReference,
      summary: `RIDOH Consultation — ${params.appointment.customerReference}`,
      startsAtUtc: params.appointment.scheduledStartUtc,
      endsAtUtc: params.appointment.scheduledEndUtc,
      timeZone: LAGOS_TIMEZONE,
      generateMeetLink: Boolean(
        params.generateMeetLink &&
          params.appointment.consultationType === "Online" &&
          !params.appointment.meetingUrl
      ),
      existingEventId: existing?.googleEventId || null,
    });

    const syncRecord = await upsertCalendarSyncRecord({
      appointmentId: params.appointment.appointmentId,
      calendarId,
      googleEventId: res.eventId,
      recurringEventId: res.recurringEventId || existing?.recurringEventId || null,
      originalStartTimeUtc: existing?.originalStartTimeUtc || null,
      syncStatus: params.adapter.mode === "simulation" ? "SIMULATED" : "SYNCED",
      idempotencyKey,
      lastSyncError: null,
      lastSyncedAt: now,
      rawExternalSummary: null,
    });

    return { syncRecord, generatedMeetLink: res.meetLink || null };
  } catch (err: any) {
    const syncRecord = await upsertCalendarSyncRecord({
      appointmentId: params.appointment.appointmentId,
      calendarId,
      googleEventId: existing?.googleEventId || null,
      recurringEventId: existing?.recurringEventId || null,
      originalStartTimeUtc: existing?.originalStartTimeUtc || null,
      syncStatus: "ERROR",
      idempotencyKey,
      lastSyncError: String(err?.message || "Calendar sync failed").slice(0, 240),
      lastSyncedAt: existing?.lastSyncedAt || null,
      rawExternalSummary: null,
    });
    return { syncRecord };
  }
}

/**
 * Inspects external Google Calendar events in a date window and flags any direct
 * Calendar bookings (including recurring event instances) that do not match a CRM
 * appointment as `NEEDS_RECONCILIATION` for staff review. Never silently creates
 * patient records or overwrites CRM authority.
 */
export async function reconcileExternalCalendarBookings(params: {
  adapter: GoogleCalendarAdapter;
  calendarId: string;
  timeMinUtc: string;
  timeMaxUtc: string;
}): Promise<{
  flaggedForReconciliation: CalendarSyncRecord[];
  matchedCount: number;
}> {
  const externalEvents = await params.adapter.listEvents(
    params.calendarId,
    params.timeMinUtc,
    params.timeMaxUtc
  );
  const existingSync = await listCalendarSyncRecords();
  const knownEventIds = new Set(
    existingSync.map((s) => s.googleEventId).filter(Boolean) as string[]
  );

  const flagged: CalendarSyncRecord[] = [];
  let matchedCount = 0;

  for (const evt of externalEvents) {
    if (evt.status === "cancelled") continue;
    if (evt.crmAppointmentId || knownEventIds.has(evt.eventId)) {
      matchedCount += 1;
      continue;
    }

    const instanceKey = evt.recurringEventId
      ? `ext:${evt.calendarId}:${evt.recurringEventId}:${evt.originalStartTimeUtc || evt.startsAtUtc}`
      : `ext:${evt.calendarId}:${evt.eventId}`;

    const record = await upsertCalendarSyncRecord({
      appointmentId: null,
      calendarId: evt.calendarId,
      googleEventId: evt.eventId,
      recurringEventId: evt.recurringEventId || null,
      originalStartTimeUtc: evt.originalStartTimeUtc || evt.startsAtUtc,
      syncStatus: "NEEDS_RECONCILIATION",
      idempotencyKey: instanceKey,
      lastSyncError: null,
      lastSyncedAt: new Date().toISOString(),
      rawExternalSummary: `${evt.summary} (${evt.startsAtUtc})`,
    });
    flagged.push(record);
  }

  return { flaggedForReconciliation: flagged, matchedCount };
}
