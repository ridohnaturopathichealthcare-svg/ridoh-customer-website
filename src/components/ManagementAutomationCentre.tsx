"use client";

import React, { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  RotateCcw,
  Settings,
  ShieldAlert,
  Sliders,
  Users,
} from "lucide-react";

interface Props {
  activeSection: "JOURNEYS" | "AUTOMATION";
  actorRole: string;
}

export default function ManagementAutomationCentre({ activeSection, actorRole }: Props) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  // Automation Centre state
  const [autoData, setAutoData] = useState<any>(null);
  const [reminderInput, setReminderInput] = useState("24, 1");
  const [intervalInput, setIntervalInput] = useState("15");
  const [overdueGraceInput, setOverdueGraceInput] = useState("60");
  const [holidaysInput, setHolidaysInput] = useState("");
  const [startHourInput, setStartHourInput] = useState("9");
  const [endHourInput, setEndHourInput] = useState("17");

  // Journeys state
  const [journeyData, setJourneyData] = useState<any>(null);

  const canModifyConfig = actorRole === "MANAGEMENT";

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      if (activeSection === "AUTOMATION") {
        const res = await fetch("/api/crm/automation");
        const data = await res.json();
        if (!res.ok || !data.success) {
          setError(data.message || "Management or Clinical Coordinator role required.");
        } else {
          setAutoData(data);
          setReminderInput((data.config?.reminderTimingsHours || [24, 1]).join(", "));
          setIntervalInput(String(data.config?.processingIntervalMinutes || 15));
          setOverdueGraceInput(String(data.config?.escalationPolicy?.overdueGraceMinutes || 60));
          setHolidaysInput((data.config?.publicHolidays || []).join(", "));
          setStartHourInput(String(data.config?.businessHours?.startHour ?? 9));
          setEndHourInput(String(data.config?.businessHours?.endHour ?? 17));
        }
      } else {
        const res = await fetch("/api/crm/journeys");
        const data = await res.json();
        if (!res.ok || !data.success) {
          setError(data.message || "Unable to load customer journeys.");
        } else {
          setJourneyData(data);
        }
      }
    } catch {
      setError("Network error while loading CRM workspace.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSection]);

  const callAutomationPost = async (key: string, payload: Record<string, unknown>, msg: string) => {
    setBusyKey(key);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch("/api/crm/automation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.message || "Action failed.");
      } else {
        setNotice(msg);
        await loadData();
      }
    } catch {
      setError("Communication error.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    const timings = reminderInput
      .split(",")
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => !Number.isNaN(n) && n > 0 && n <= 168);
    const holidays = holidaysInput
      .split(",")
      .map((s) => s.trim())
      .filter((s) => /^\d{4}-\d{2}-\d{2}$/.test(s));

    await callAutomationPost(
      "save_config",
      {
        action: "update_config",
        reason: "Updated from Management Automation Centre",
        patch: {
          reminderTimingsHours: timings.length > 0 ? timings : [24, 1],
          processingIntervalMinutes: Math.max(5, parseInt(intervalInput, 10) || 15),
          publicHolidays: holidays,
          businessHours: {
            ...(autoData?.config?.businessHours || { timezone: "Africa/Lagos", days: [1, 2, 3, 4, 5, 6] }),
            startHour: Math.max(0, Math.min(22, parseInt(startHourInput, 10) || 9)),
            endHour: Math.max(1, Math.min(23, parseInt(endHourInput, 10) || 17)),
          },
          escalationPolicy: {
            ...(autoData?.config?.escalationPolicy || { escalateToRole: "MANAGEMENT", maxEscalationLevel: 2 }),
            overdueGraceMinutes: Math.max(5, parseInt(overdueGraceInput, 10) || 60),
          },
        },
      },
      "Operational automation settings saved and audited (no website rebuild required)."
    );
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
        Loading {activeSection === "AUTOMATION" ? "Management Automation Centre" : "Unified Customer Journeys"}...
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-sm text-amber-900 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0" />
          <span>{error}</span>
        </div>
        <button
          onClick={loadData}
          className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-xs font-bold text-amber-900 cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  // ============================================================================
  // VIEW 1: UNIFIED CUSTOMER JOURNEYS & ACTIVITY TIMELINE
  // ============================================================================
  if (activeSection === "JOURNEYS" && journeyData) {
    const dir = journeyData.directory || {};
    const journeys = journeyData.journeys || [];
    const timeline = journeyData.timeline || [];
    const openReconciliations = (dir.duplicateReconciliations || []).filter(
      (d: any) => d.status === "OPEN"
    );
    const pendingDirectBookings = (dir.recordLinks || []).filter(
      (l: any) => l.reconciliationStatus === "PENDING_RECONCILIATION"
    );

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-ridoh-navy">
              Unified Customer, Patient &amp; Pathway Journeys
            </h2>
            <p className="text-xs text-slate-600">
              Distinct patient clinical histories, multi-caregiver links, concurrent service pathways, and access-controlled activity timeline.
            </p>
          </div>
          <button
            onClick={loadData}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="bg-white p-4 rounded-xl border border-slate-200">
            <span className="text-[11px] font-bold uppercase text-slate-500">Contacts / Caregivers</span>
            <p className="text-2xl font-extrabold text-ridoh-navy mt-1">{(dir.contacts || []).length}</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200">
            <span className="text-[11px] font-bold uppercase text-slate-500">Distinct Patients</span>
            <p className="text-2xl font-extrabold text-emerald-700 mt-1">{(dir.patients || []).length}</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200">
            <span className="text-[11px] font-bold uppercase text-slate-500">Active Journeys</span>
            <p className="text-2xl font-extrabold text-blue-700 mt-1">{journeys.length}</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200">
            <span className="text-[11px] font-bold uppercase text-slate-500">Pending Reconciliations</span>
            <p className="text-2xl font-extrabold text-amber-700 mt-1">
              {openReconciliations.length + pendingDirectBookings.length}
            </p>
          </div>
        </div>

        {/* Active Journeys List */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-ridoh-navy flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-700" />
              Pathway-Aware Customer Journeys ({journeys.length})
            </h3>
          </div>
          {journeys.length === 0 ? (
            <p className="p-6 text-xs text-slate-500">No active journeys recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {journeys.map((j: any) => (
                <div key={j.journeyId} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-extrabold text-ridoh-navy">{j.programmeName}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-800 border border-blue-200">
                        {j.servicePathway}
                      </span>
                      {j.autismPhase && j.autismPhase !== "NONE" && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-800 border border-purple-200">
                          {j.autismPhase}
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {j.overallStage}
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-2 text-[11px] text-slate-600">
                      <span>Assessment: <strong>{j.assessmentStatus}</strong></span>
                      <span>· Payment: <strong>{j.paymentStatus}</strong></span>
                      <span>· Appointment: <strong>{j.appointmentStatus}</strong></span>
                      <span>· Consultation: <strong>{j.consultationStatus}</strong></span>
                      <span>· Follow-Up: <strong>{j.followupStatus}</strong></span>
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Owner: <strong className="text-slate-700">{j.assignedStaffName || "Unassigned"}</strong>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Unified Activity Timeline */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-ridoh-navy flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-700" />
              Unified Activity Timeline ({timeline.length})
            </h3>
            <span className="text-[11px] text-slate-500">
              {actorRole === "DOCTOR" || actorRole === "CLINICAL_COORDINATOR"
                ? "Operational + Clinical Events"
                : "Operational Events Only (Clinical Privacy Enforced)"}
            </span>
          </div>
          {timeline.length === 0 ? (
            <p className="p-6 text-xs text-slate-500">No timeline events logged yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
              {timeline.map((ev: any) => (
                <div key={ev.eventId} className="px-5 py-3 flex items-start justify-between gap-3 text-xs">
                  <div>
                    <span className="font-bold text-ridoh-navy">{ev.actorName}</span>{" "}
                    <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[10px] font-bold text-slate-600">
                      {ev.actorType}
                    </span>
                    <p className="text-slate-700 mt-0.5">{ev.summary}</p>
                  </div>
                  <span className="text-[10px] text-slate-400 shrink-0">
                    {new Date(ev.createdAt).toLocaleString("en-GB", { timeZone: "Africa/Lagos" })} WAT
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ============================================================================
  // VIEW 2: MANAGEMENT OVERVIEW & AUTOMATION CENTRE
  // ============================================================================
  if (!autoData) return null;
  const ov = autoData.overview;
  const cfg = autoData.config;
  const rules = autoData.rules || [];
  const jobs = autoData.jobs || [];
  const failedOrAmbiguous = jobs.filter((j: any) =>
    ["FAILED", "DEAD_LETTER", "AMBIGUOUS_EXTERNAL"].includes(j.status)
  );

  return (
    <div className="space-y-6">
      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Global Outbound Automation Emergency Stop Banner */}
      <div
        className={`p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          cfg.globalOutboundEmergencyStop
            ? "bg-red-50 border-red-200 text-red-950"
            : "bg-emerald-50 border-emerald-200 text-emerald-950"
        }`}
      >
        <div className="flex items-start gap-3">
          <AlertTriangle
            className={`w-6 h-6 shrink-0 mt-0.5 ${
              cfg.globalOutboundEmergencyStop ? "text-red-600" : "text-emerald-700"
            }`}
          />
          <div>
            <h2 className="text-sm font-extrabold">
              Global Outbound Automation Emergency Stop:{" "}
              <span>{cfg.globalOutboundEmergencyStop ? "ACTIVE (OUTBOUND SUSPENDED)" : "DISENGAGED (SIMULATED LOCAL MODE)"}</span>
            </h2>
            <p className="text-xs mt-0.5 opacity-90">
              {cfg.globalOutboundEmergencyStop
                ? "All outbound automated reminders and external communications are suspended. Essential internal CRM, clinical briefs, and staff tasks continue normally."
                : "Outbound automation pipeline is active in safe simulated mode locally (live external comms remain disabled until explicitly approved in deployed production)."}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {canModifyConfig && (
            <>
              <button
                disabled={busyKey === "emergency_stop"}
                onClick={() =>
                  callAutomationPost(
                    "emergency_stop",
                    {
                      action: "update_config",
                      patch: { globalOutboundEmergencyStop: !cfg.globalOutboundEmergencyStop },
                      reason: cfg.globalOutboundEmergencyStop
                        ? "Disengaged emergency stop from Management Automation Centre"
                        : "Engaged emergency stop from Management Automation Centre",
                    },
                    cfg.globalOutboundEmergencyStop
                      ? "Emergency stop disengaged (outbound actions remain simulated locally)."
                      : "Global Outbound Emergency Stop ENGAGED."
                  )
                }
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition-colors ${
                  cfg.globalOutboundEmergencyStop
                    ? "bg-emerald-700 hover:bg-emerald-800 text-white"
                    : "bg-red-600 hover:bg-red-700 text-white"
                }`}
              >
                {cfg.globalOutboundEmergencyStop ? (
                  <>
                    <PlayCircle className="w-4 h-4" /> Disengage Stop
                  </>
                ) : (
                  <>
                    <PauseCircle className="w-4 h-4" /> Engage Emergency Stop
                  </>
                )}
              </button>
              <button
                disabled={busyKey === "run_worker"}
                onClick={() =>
                  callAutomationPost(
                    "run_worker",
                    { action: "run_worker_now" },
                    "Executed one atomic local automation worker batch."
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-ridoh-navy hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Run Worker Batch
              </button>
            </>
          )}
        </div>
      </div>

      {/* Lightweight Management Overview KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: "New Enquiries", val: ov.newCustomerEnquiries, color: "text-ridoh-navy" },
          { label: "Unanswered Enquiries", val: ov.unansweredEnquiries, color: "text-amber-700" },
          { label: "Outstanding Assessments", val: ov.outstandingAssessments, color: "text-blue-700" },
          { label: "Confirmed Appointments", val: ov.confirmedAppointments, color: "text-emerald-700" },
          { label: "Pending Outcomes", val: ov.pendingConsultationOutcomes, color: "text-purple-700" },
          { label: "Assigned Staff Tasks", val: ov.assignedStaffTasks, color: "text-ridoh-navy" },
          { label: "Overdue Tasks", val: ov.overdueTasks, color: ov.overdueTasks > 0 ? "text-red-700" : "text-emerald-700" },
          { label: "Follow-Up Completion", val: `${ov.followUpCompletionRatePct}%`, color: "text-emerald-700" },
          { label: "Pending Jobs", val: ov.pendingJobsCount, color: "text-blue-700" },
          {
            label: "Failed / Ambiguous Jobs",
            val: ov.failedAutomationsCount + ov.ambiguousExternalJobsCount,
            color: ov.failedAutomationsCount + ov.ambiguousExternalJobsCount > 0 ? "text-red-700" : "text-emerald-700",
          },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-white p-4 rounded-xl border border-slate-200">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
              {kpi.label}
            </span>
            <span className={`text-2xl font-extrabold mt-1 block ${kpi.color}`}>{kpi.val}</span>
          </div>
        ))}
      </div>

      <div className="bg-white px-4 py-3 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <span className="flex items-center gap-1.5">
          <Clock className="w-4 h-4 text-slate-400" />
          <strong>Last Worker Run:</strong>{" "}
          {ov.lastSuccessfulProcessingAt
            ? `${new Date(ov.lastSuccessfulProcessingAt).toLocaleString("en-GB", { timeZone: "Africa/Lagos" })} WAT (${cfg.lastWorkerStatus || "OK"})`
            : "Not yet executed in this session"}
        </span>
        <span>
          <strong>Unassigned Queue:</strong> {ov.unassignedTasks} ·{" "}
          <strong>Pending Reconciliations:</strong> {ov.pendingReconciliations} ·{" "}
          <strong>Storage:</strong> {ov.storageMode}
        </span>
      </div>

      {/* Operational Settings Form (DB-backed, no rebuild required) */}
      <form onSubmit={handleSaveConfig} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-ridoh-navy flex items-center gap-2">
            <Settings className="w-4 h-4 text-emerald-700" />
            Configurable Clinic Schedules, Reminders &amp; Escalation Defaults
          </h3>
          <span className="text-[11px] text-slate-500">Timezone: Africa/Lagos (WAT)</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs items-end">
          <label className="flex flex-col justify-between gap-1">
            <span className="font-bold text-slate-600 block">Reminder Hours (CSV)</span>
            <input
              value={reminderInput}
              onChange={(e) => setReminderInput(e.target.value)}
              disabled={!canModifyConfig}
              className="w-full px-3 py-2 rounded-lg border border-slate-300"
            />
          </label>
          <label className="flex flex-col justify-between gap-1">
            <span className="font-bold text-slate-600 block">Worker Interval (min)</span>
            <input
              type="number"
              min={5}
              value={intervalInput}
              onChange={(e) => setIntervalInput(e.target.value)}
              disabled={!canModifyConfig}
              className="w-full px-3 py-2 rounded-lg border border-slate-300"
            />
          </label>
          <label className="flex flex-col justify-between gap-1">
            <span className="font-bold text-slate-600 block">Overdue Grace (min)</span>
            <input
              type="number"
              min={5}
              value={overdueGraceInput}
              onChange={(e) => setOverdueGraceInput(e.target.value)}
              disabled={!canModifyConfig}
              className="w-full px-3 py-2 rounded-lg border border-slate-300"
            />
          </label>
          <label className="flex flex-col justify-between gap-1">
            <span className="font-bold text-slate-600 block">Open Hour (WAT)</span>
            <input
              type="number"
              min={0}
              max={22}
              value={startHourInput}
              onChange={(e) => setStartHourInput(e.target.value)}
              disabled={!canModifyConfig}
              className="w-full px-3 py-2 rounded-lg border border-slate-300"
            />
          </label>
          <label className="flex flex-col justify-between gap-1">
            <span className="font-bold text-slate-600 block">Close Hour (WAT)</span>
            <input
              type="number"
              min={1}
              max={23}
              value={endHourInput}
              onChange={(e) => setEndHourInput(e.target.value)}
              disabled={!canModifyConfig}
              className="w-full px-3 py-2 rounded-lg border border-slate-300"
            />
          </label>
          <label className="flex flex-col justify-between gap-1">
            <span className="font-bold text-slate-600 block">Holidays (YYYY-MM-DD)</span>
            <input
              value={holidaysInput}
              onChange={(e) => setHolidaysInput(e.target.value)}
              placeholder="2026-12-25, 2027-01-01"
              disabled={!canModifyConfig}
              className="w-full px-3 py-2 rounded-lg border border-slate-300"
            />
          </label>
        </div>
        {canModifyConfig && (
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={busyKey === "save_config"}
              className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
            >
              {busyKey === "save_config" ? "Saving..." : "Save Operational Configuration"}
            </button>
          </div>
        )}
      </form>

      {/* Individual Automation Rules Matrix */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-ridoh-navy flex items-center gap-2">
            <Sliders className="w-4 h-4 text-blue-700" />
            Workflow Automation Rules ({rules.length})
          </h3>
          <span className="text-[11px] text-slate-500">All clinical &amp; payment approvals remain human-gated</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px]">
              <tr>
                <th className="px-4 py-2.5">Rule</th>
                <th className="px-4 py-2.5">Trigger</th>
                <th className="px-4 py-2.5">Role</th>
                <th className="px-4 py-2.5">SLA (min)</th>
                <th className="px-4 py-2.5">Outbound</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rules.map((r: any) => (
                <tr key={r.ruleKey} className="hover:bg-slate-50/70">
                  <td className="px-4 py-2.5 font-bold text-ridoh-navy">{r.name}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-slate-600">{r.triggerEvent}</td>
                  <td className="px-4 py-2.5">{r.responsibleRole}</td>
                  <td className="px-4 py-2.5">{r.slaMinutes}</td>
                  <td className="px-4 py-2.5">
                    {r.requiresOutboundComms ? (
                      <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 font-bold text-[10px]">
                        Simulated / Gated
                      </span>
                    ) : (
                      <span className="text-slate-400">Internal</span>
                    )}
                  </td>
                  <td className="px-4 py-2.5">
                    <button
                      disabled={!canModifyConfig || busyKey === r.ruleKey}
                      onClick={() =>
                        callAutomationPost(
                          r.ruleKey,
                          {
                            action: "update_rule",
                            ruleKey: r.ruleKey,
                            enabled: !r.enabled,
                            reason: `Toggled ${r.ruleKey} from Management Automation Centre`,
                          },
                          `Rule "${r.name}" ${!r.enabled ? "enabled" : "disabled"}.`
                        )
                      }
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                        r.enabled
                          ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                          : "bg-slate-200 text-slate-600 hover:bg-slate-300"
                      }`}
                    >
                      {r.enabled ? "Enabled" : "Disabled"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Failed / Ambiguous Job Queue + Authorized Retry */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-ridoh-navy">
            Failed &amp; Ambiguous External Jobs ({failedOrAmbiguous.length}) · Total Jobs ({jobs.length})
          </h3>
        </div>
        {jobs.length === 0 ? (
          <p className="p-5 text-xs text-slate-500">No automation jobs queued yet.</p>
        ) : (
          <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
            {jobs.slice(0, 25).map((j: any) => (
              <div key={j.jobId} className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-mono font-bold text-ridoh-navy">{j.triggerEvent}</span>{" "}
                  <span className="text-slate-500">({j.entityType}: {j.entityId})</span>
                  {j.lastError && <p className="text-[11px] text-red-700 mt-0.5">{j.lastError}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      j.status === "SUCCEEDED"
                        ? "bg-emerald-100 text-emerald-800"
                        : j.status === "PENDING" || j.status === "CLAIMED"
                        ? "bg-blue-100 text-blue-800"
                        : j.status === "CANCELLED"
                        ? "bg-slate-100 text-slate-600"
                        : "bg-red-100 text-red-800"
                    }`}
                  >
                    {j.status} (att {j.attempts}/{j.maxAttempts})
                  </span>
                  {canModifyConfig &&
                    ["FAILED", "DEAD_LETTER", "AMBIGUOUS_EXTERNAL"].includes(j.status) && (
                      <button
                        disabled={busyKey === `retry_${j.jobId}`}
                        onClick={() =>
                          callAutomationPost(
                            `retry_${j.jobId}`,
                            {
                              action: "retry_job",
                              jobId: j.jobId,
                              reason: "Authorized manual retry after verification",
                            },
                            `Job ${j.jobId} re-queued for execution.`
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-[11px] cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" /> Retry
                      </button>
                    )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
