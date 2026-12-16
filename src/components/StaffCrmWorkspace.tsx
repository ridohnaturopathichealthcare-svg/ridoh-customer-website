"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Calendar,
  FileText,
  ClipboardList,
  PlusCircle,
  CheckCircle2,
  AlertTriangle,
  Video,
  RefreshCw,
} from "lucide-react";

type StaffWorkspaceSection = "APPOINTMENTS" | "BRIEFS" | "FOLLOWUPS";

interface StaffWorkspaceProps {
  section: StaffWorkspaceSection;
  actorRole: string;
  authMode: string;
}

export default function StaffCrmWorkspace({
  section,
  actorRole,
  authMode,
}: StaffWorkspaceProps) {
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [appointments, setAppointments] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [briefs, setBriefs] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [taskOverview, setTaskOverview] = useState<any>(null);

  // Schedule form state
  const [refType, setRefType] = useState<"CLINICAL_INTAKE" | "GENERAL_ENQUIRY">("CLINICAL_INTAKE");
  const [customerRef, setCustomerRef] = useState("");
  const [patientName, setPatientName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [programme, setProgramme] = useState("Premium Personalized Autism Care Program");
  const [consultationType, setConsultationType] = useState<"Online" | "Physical">("Online");
  const [assignedDoctorId, setAssignedDoctorId] = useState("");
  const [startLocal, setStartLocal] = useState("");
  const [endLocal, setEndLocal] = useState("");
  const [meetingUrl, setMeetingUrl] = useState("");
  const [confirmNow, setConfirmNow] = useState(true);

  // Brief draft form state
  const [briefAptId, setBriefAptId] = useState("");
  const [briefSummary, setBriefSummary] = useState("");
  const [briefConcerns, setBriefConcerns] = useState("");
  const [briefGoals, setBriefGoals] = useState("");
  const [briefFlags, setBriefFlags] = useState("");

  // Task completion notes
  const [completionNotes, setCompletionNotes] = useState<Record<string, string>>({});

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [aptRes, tskRes] = await Promise.all([
        fetch("/api/staff/appointments", { cache: "no-store" }),
        fetch("/api/staff/followups", { cache: "no-store" }),
      ]);
      if (aptRes.ok) {
        const d = await aptRes.json();
        setAppointments(d.appointments || []);
        setDoctors(d.doctors || []);
        if (!assignedDoctorId && d.doctors?.[0]?.userId) {
          setAssignedDoctorId(d.doctors[0].userId);
        }
      }
      if (tskRes.ok) {
        const d = await tskRes.json();
        setTasks(d.tasks || []);
        setTaskOverview(d.overview || null);
      }
      if (actorRole === "CLINICAL_COORDINATOR" && authMode !== "LEGACY_SHARED_TOKEN") {
        const bRes = await fetch("/api/staff/briefs", { cache: "no-store" });
        if (bRes.ok) {
          const d = await bRes.json();
          setBriefs(d.briefs || []);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [actorRole, authMode, assignedDoctorId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    try {
      const res = await fetch("/api/staff/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "schedule",
          referenceType: refType,
          customerReference: customerRef.trim(),
          patientName: patientName.trim(),
          contactPhone: contactPhone.trim(),
          programme: programme.trim(),
          consultationType,
          assignedDoctorId,
          scheduledStartUtc: new Date(`${startLocal}:00+01:00`).toISOString(),
          scheduledEndUtc: new Date(`${endLocal}:00+01:00`).toISOString(),
          meetingUrl: meetingUrl.trim() || undefined,
          confirmImmediately: confirmNow,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setNotice({ type: "error", text: data.message || "Failed to schedule appointment." });
        return;
      }
      setNotice({ type: "success", text: `${data.message} (${data.appointment.appointmentId})` });
      setCustomerRef("");
      setPatientName("");
      setContactPhone("");
      setMeetingUrl("");
      await loadData();
    } catch {
      setNotice({ type: "error", text: "Error scheduling appointment." });
    }
  };

  const handleBookingAction = async (
    apt: any,
    action: "confirm" | "cancel" | "update_meet_link",
    extra: Record<string, unknown> = {}
  ) => {
    setNotice(null);
    const res = await fetch("/api/staff/appointments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action,
        appointmentId: apt.appointmentId,
        expectedVersion: apt.version,
        ...extra,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      setNotice({ type: "error", text: data.message || "Unable to update appointment." });
      return;
    }
    setNotice({ type: "success", text: data.message });
    await loadData();
  };

  const handleSaveBrief = async (submitForApproval: boolean) => {
    setNotice(null);
    const res = await fetch("/api/staff/briefs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: submitForApproval ? "submit_for_approval" : "save_draft",
        appointmentId: briefAptId,
        summary: briefSummary,
        keyConcerns: briefConcerns,
        caregiverGoals: briefGoals,
        clinicalFlags: briefFlags,
        submitForApproval,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      setNotice({ type: "error", text: data.message || "Unable to save clinical brief." });
      return;
    }
    setNotice({ type: "success", text: data.message });
    setBriefSummary("");
    setBriefConcerns("");
    setBriefGoals("");
    setBriefFlags("");
    await loadData();
  };

  const handleUpdateTask = async (
    taskId: string,
    status: "IN_PROGRESS" | "COMPLETED"
  ) => {
    setNotice(null);
    const res = await fetch("/api/staff/followups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        taskId,
        status,
        completionNote: completionNotes[taskId] || "",
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      setNotice({ type: "error", text: data.message || "Unable to update follow-up task." });
      return;
    }
    setNotice({ type: "success", text: data.message });
    await loadData();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-slate-600">
          Signed in role: <strong>{actorRole}</strong> ({authMode})
        </p>
        <button
          type="button"
          onClick={() => void loadData()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-ridoh-navy hover:bg-slate-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      {notice && (
        <div
          className={`p-3 rounded-xl text-xs font-medium border ${
            notice.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
              : "bg-red-50 border-red-200 text-red-900"
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* APPOINTMENTS & BOOKING PANEL */}
      {section === "APPOINTMENTS" && (
        <div className="space-y-5">
          <form
            onSubmit={handleSchedule}
            className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4 shadow-xs"
          >
            <h2 className="text-sm font-extrabold text-ridoh-navy flex items-center gap-2">
              <PlusCircle className="w-4 h-4 text-emerald-700" />
              <span>Schedule Consultation Appointment (Africa/Lagos WAT)</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Reference Type</label>
                <select
                  value={refType}
                  onChange={(e) => setRefType(e.target.value as any)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
                >
                  <option value="CLINICAL_INTAKE">Clinical Intake (RID-AUT-...)</option>
                  <option value="GENERAL_ENQUIRY">General Enquiry (RID-REG-...)</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Customer Reference *</label>
                <input
                  required
                  value={customerRef}
                  onChange={(e) => setCustomerRef(e.target.value)}
                  placeholder={refType === "CLINICAL_INTAKE" ? "RID-AUT-..." : "RID-REG-..."}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Assign Doctor *</label>
                <select
                  required
                  value={assignedDoctorId}
                  onChange={(e) => setAssignedDoctorId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
                >
                  <option value="">Select Doctor</option>
                  {doctors.map((d) => (
                    <option key={d.userId} value={d.userId}>
                      {d.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Patient Name</label>
                <input
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder="Auto-filled for linked RID-AUT"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Contact Phone</label>
                <input
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="+234..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Consultation Format</label>
                <select
                  value={consultationType}
                  onChange={(e) => setConsultationType(e.target.value as any)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
                >
                  <option value="Online">Online (Virtual / Meet)</option>
                  <option value="Physical">Physical (Ipaja Clinic)</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Start Time (WAT) *</label>
                <input
                  type="datetime-local"
                  required
                  value={startLocal}
                  onChange={(e) => setStartLocal(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">End Time (WAT) *</label>
                <input
                  type="datetime-local"
                  required
                  value={endLocal}
                  onChange={(e) => setEndLocal(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Manual Google Meet URL</label>
                <input
                  type="url"
                  value={meetingUrl}
                  onChange={(e) => setMeetingUrl(e.target.value)}
                  placeholder="https://meet.google.com/..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={confirmNow}
                  onChange={(e) => setConfirmNow(e.target.checked)}
                />
                <span>Confirm appointment immediately</span>
              </label>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold"
              >
                Schedule Appointment
              </button>
            </div>
          </form>

          <div className="space-y-3">
            {appointments.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-500">
                No CRM appointments scheduled yet.
              </div>
            ) : (
              appointments.map((apt) => (
                <div
                  key={apt.appointmentId}
                  className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-bold text-emerald-800">
                      {apt.appointmentId} • {apt.customerReference} ({apt.referenceType})
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 font-bold text-slate-800">
                        Booking: {apt.bookingStatus}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-900 font-bold">
                        Brief: {apt.briefSummaryStatus}
                      </span>
                      {apt.latestOutcome && (
                        <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-900 font-bold">
                          Outcome: {apt.latestOutcome.outcome}
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="font-bold text-ridoh-navy text-sm">
                    {apt.patientName} — {apt.assignedDoctorName}
                  </p>
                  <p className="text-slate-600 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-emerald-700" />
                    <span>
                      {apt.lagosDateTime} ({apt.lagosTimeRange}) • {apt.consultationType}
                    </span>
                  </p>
                  {apt.meetingUrl && (
                    <p className="text-sky-800 flex items-center gap-1 break-all">
                      <Video className="w-3.5 h-3.5" />
                      <span>{apt.meetingUrl}</span>
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2 pt-1">
                    {apt.bookingStatus === "SCHEDULED" && (
                      <button
                        type="button"
                        onClick={() => void handleBookingAction(apt, "confirm")}
                        className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white font-bold"
                      >
                        Confirm
                      </button>
                    )}
                    {apt.bookingStatus !== "CANCELLED" && (
                      <button
                        type="button"
                        onClick={() =>
                          void handleBookingAction(apt, "cancel", {
                            note: "Cancelled by staff",
                          })
                        }
                        className="px-3 py-1.5 rounded-lg bg-red-50 text-red-800 border border-red-200 font-bold"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* CLINICAL BRIEFS PANEL (Clinical Coordinators) */}
      {section === "BRIEFS" && (
        <div className="space-y-4">
          {actorRole !== "CLINICAL_COORDINATOR" || authMode === "LEGACY_SHARED_TOKEN" ? (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-950">
              Individual <strong>Clinical Coordinator</strong> authentication is required to prepare or submit clinical briefs for Dr Ridoh&apos;s approval.
            </div>
          ) : (
            <>
              <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3 text-xs">
                <h2 className="text-sm font-extrabold text-ridoh-navy flex items-center gap-2">
                  <FileText className="w-4 h-4 text-emerald-700" />
                  <span>Prepare or Revise Clinical Brief</span>
                </h2>
                <select
                  value={briefAptId}
                  onChange={(e) => setBriefAptId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
                >
                  <option value="">Select Appointment</option>
                  {appointments.map((apt) => (
                    <option key={apt.appointmentId} value={apt.appointmentId}>
                      {apt.appointmentId} — {apt.patientName} ({apt.customerReference})
                    </option>
                  ))}
                </select>
                <textarea
                  rows={3}
                  value={briefSummary}
                  onChange={(e) => setBriefSummary(e.target.value)}
                  placeholder="Structured clinical brief summary..."
                  className="w-full rounded-xl border border-slate-300 p-2.5"
                />
                <input
                  value={briefConcerns}
                  onChange={(e) => setBriefConcerns(e.target.value)}
                  placeholder="Key concerns (optional)"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
                <input
                  value={briefGoals}
                  onChange={(e) => setBriefGoals(e.target.value)}
                  placeholder="Caregiver goals (optional)"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
                <input
                  value={briefFlags}
                  onChange={(e) => setBriefFlags(e.target.value)}
                  placeholder="Clinical safety flags / allergies (optional)"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void handleSaveBrief(false)}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-ridoh-navy font-bold"
                  >
                    Save Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSaveBrief(true)}
                    className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold"
                  >
                    Submit for Clinician Approval
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                {briefs.map((b) => (
                  <div
                    key={b.briefId}
                    className="bg-white rounded-2xl border border-slate-200 p-4 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-ridoh-navy">
                        {b.appointmentId} • v{b.version}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 font-bold">
                        {b.status}
                      </span>
                    </div>
                    <p className="text-slate-700">{b.summary}</p>
                    {b.reviewNote && (
                      <p className="text-amber-800 font-semibold">
                        Clinician Note: {b.reviewNote}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* FOLLOW-UP ACCOUNTABILITY PANEL */}
      {section === "FOLLOWUPS" && (
        <div className="space-y-4">
          {taskOverview && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="bg-white rounded-xl border border-slate-200 p-3">
                <p className="text-slate-500">Pending</p>
                <p className="text-lg font-extrabold text-ridoh-navy">{taskOverview.pending}</p>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-3">
                <p className="text-slate-500">In Progress</p>
                <p className="text-lg font-extrabold text-sky-700">{taskOverview.inProgress}</p>
              </div>
              <div className="bg-white rounded-xl border border-red-200 p-3">
                <p className="text-red-700 font-semibold">Overdue</p>
                <p className="text-lg font-extrabold text-red-700">{taskOverview.overdue}</p>
              </div>
              <div className="bg-white rounded-xl border border-emerald-200 p-3">
                <p className="text-emerald-700 font-semibold">Completed</p>
                <p className="text-lg font-extrabold text-emerald-700">{taskOverview.completed}</p>
              </div>
            </div>
          )}

          {tasks.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-500">
              No administrative follow-up tasks assigned.
            </div>
          ) : (
            tasks.map((task) => (
              <div
                key={task.taskId}
                className={`bg-white rounded-2xl border p-4 space-y-2.5 text-xs ${
                  task.overdue ? "border-red-300 bg-red-50/20" : "border-slate-200"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-bold text-ridoh-navy">
                    {task.taskId} • {task.customerReference}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {task.overdue && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold">
                        <AlertTriangle className="w-3 h-3" />
                        <span>OVERDUE</span>
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 font-bold">
                      {task.status}
                    </span>
                  </div>
                </div>
                <p className="font-semibold text-slate-800 flex items-start gap-1.5">
                  <ClipboardList className="w-4 h-4 text-emerald-700 flex-shrink-0 mt-0.5" />
                  <span>{task.instruction}</span>
                </p>
                <p className="text-slate-600">
                  Assigned to <strong>{task.assignedStaffName}</strong> by {task.createdByName} •{" "}
                  Due: <strong>{task.dueLagos}</strong> • Priority: <strong>{task.priority}</strong>
                </p>
                {task.status !== "COMPLETED" && authMode !== "LEGACY_SHARED_TOKEN" && (
                  <div className="space-y-2 pt-1">
                    <input
                      value={completionNotes[task.taskId] || ""}
                      onChange={(e) =>
                        setCompletionNotes((prev) => ({ ...prev, [task.taskId]: e.target.value }))
                      }
                      placeholder="Completion note (required to mark Completed)..."
                      className="w-full rounded-xl border border-slate-300 px-3 py-2"
                    />
                    <div className="flex flex-wrap gap-2">
                      {task.status === "PENDING" && (
                        <button
                          type="button"
                          onClick={() => void handleUpdateTask(task.taskId, "IN_PROGRESS")}
                          className="px-3 py-1.5 rounded-lg bg-sky-700 text-white font-bold"
                        >
                          Mark In Progress
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleUpdateTask(task.taskId, "COMPLETED")}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-700 text-white font-bold"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Mark Completed</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
