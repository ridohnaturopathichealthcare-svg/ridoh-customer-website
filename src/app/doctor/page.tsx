"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Stethoscope,
  Calendar,
  Clock,
  Phone,
  MessageCircle,
  Video,
  FileText,
  Paperclip,
  CheckCircle2,
  AlertTriangle,
  ClipboardList,
  LogOut,
  RefreshCw,
  Lock,
  ShieldCheck,
  User,
  Send,
  XCircle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

type DoctorTab =
  | "TODAY"
  | "UPCOMING"
  | "PAST"
  | "OUTSTANDING"
  | "BRIEF_QUEUE"
  | "FOLLOWUPS";

interface DoctorProfile {
  userId: string;
  fullName: string;
  email: string;
  canApproveBriefs: boolean;
}

interface ApprovedBrief {
  briefId: string;
  version: number;
  status: string;
  summary: string;
  keyConcerns?: string;
  caregiverGoals?: string;
  clinicalFlags?: string;
  authorName: string;
  reviewerName?: string | null;
  approvedAt?: string | null;
}

interface OutcomeEntry {
  outcomeId: string;
  outcome: "COMPLETED" | "NO_ANSWER" | "FOLLOW_UP_NEEDED";
  updatedByName: string;
  recordedAt: string;
}

interface PrivateNoteEntry {
  noteId: string;
  noteBody: string;
  authorName: string;
  createdAt: string;
}

interface FollowUpItem {
  taskId: string;
  customerReference: string;
  appointmentId: string;
  instruction: string;
  assignedStaffId: string;
  assignedStaffName: string;
  dueDateUtc: string;
  dueLagos: string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  status: "PENDING" | "IN_PROGRESS" | "COMPLETED";
  overdue: boolean;
  completionNote?: string | null;
  completedAt?: string | null;
}

interface DoctorAppointment {
  appointmentId: string;
  customerReference: string;
  referenceType: "CLINICAL_INTAKE" | "GENERAL_ENQUIRY";
  patientName: string;
  caregiverName?: string;
  caregiverRelationship?: string;
  contactPhone: string;
  contactWhatsapp?: string;
  contactEmail?: string;
  programme: string;
  consultationType: "Physical" | "Online";
  scheduledStartUtc: string;
  scheduledEndUtc: string;
  bookingStatus: "SCHEDULED" | "CONFIRMED" | "RESCHEDULED" | "CANCELLED";
  scheduleBucket: "TODAY" | "UPCOMING" | "PAST";
  lagosDateTime: string;
  lagosTimeRange: string;
  actions: {
    callHref: string | null;
    whatsappHref: string | null;
    meetHref: string | null;
  };
  approvedBrief: ApprovedBrief | null;
  briefAwaitingApproval: boolean;
  briefReturnedForCorrection: boolean;
  latestOutcome: OutcomeEntry | null;
  outcomes: OutcomeEntry[];
  isOutstandingOutcome: boolean;
  privateNotes: PrivateNoteEntry[];
  attachments: { name: string; size: number; url: string }[];
  intakeDownloads: { pdf: string; docx: string } | null;
  followUpTasks: FollowUpItem[];
}

interface ReviewQueueBrief {
  briefId: string;
  appointmentId: string;
  customerReference: string;
  version: number;
  status: string;
  summary: string;
  keyConcerns?: string;
  caregiverGoals?: string;
  clinicalFlags?: string;
  authorName: string;
  submittedAt?: string | null;
  appointment: {
    appointmentId: string;
    patientName: string;
    caregiverName?: string;
    programme: string;
    consultationType: string;
    bookingStatus: string;
    assignedDoctorName: string;
    lagosDateTime: string;
  } | null;
  revisionHistory: {
    briefId: string;
    version: number;
    status: string;
    authorName: string;
    reviewerName?: string | null;
    reviewNote?: string | null;
    updatedAt: string;
  }[];
}

interface AssignableStaff {
  userId: string;
  fullName: string;
  role: string;
}

export default function DoctorPortalPage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [doctor, setDoctor] = useState<DoctorProfile | null>(null);
  const [doctorLoginMode, setDoctorLoginMode] = useState<"token" | "email">("token");
  const [accessCode, setAccessCode] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginBusy, setLoginBusy] = useState(false);

  const [activeTab, setActiveTab] = useState<DoctorTab>("TODAY");
  const [loading, setLoading] = useState(false);
  const [appointments, setAppointments] = useState<DoctorAppointment[]>([]);
  const [followUps, setFollowUps] = useState<FollowUpItem[]>([]);
  const [assignableStaff, setAssignableStaff] = useState<AssignableStaff[]>([]);
  const [reviewQueue, setReviewQueue] = useState<ReviewQueueBrief[]>([]);
  const [summary, setSummary] = useState({
    todayCount: 0,
    upcomingCount: 0,
    pastCount: 0,
    outstandingOutcomesCount: 0,
    briefsAwaitingApprovalCount: 0,
    openFollowUpsCount: 0,
    overdueFollowUpsCount: 0,
  });

  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Per-appointment UI state
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [outcomeDrafts, setOutcomeDrafts] = useState<
    Record<string, { outcome: "COMPLETED" | "NO_ANSWER" | "FOLLOW_UP_NEEDED"; note: string }>
  >({});
  const [followUpDrafts, setFollowUpDrafts] = useState<
    Record<string, { instruction: string; assignedStaffId: string; dueDate: string; priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT" }>
  >({});
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [savingKey, setSavingKey] = useState<string | null>(null);

  const loadDoctorWorkspace = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/doctor/appointments", { cache: "no-store" });
      if (res.status === 401 || res.status === 403) {
        setDoctor(null);
        setAuthChecked(true);
        return;
      }
      const data = await res.json();
      if (res.ok && data.success) {
        setDoctor(data.doctor);
        setAppointments(data.appointments || []);
        setFollowUps(data.followUps || []);
        setAssignableStaff(data.assignableStaff || []);
        setSummary(data.summary || summary);

        if (data.doctor?.canApproveBriefs) {
          const qRes = await fetch("/api/doctor/briefs", { cache: "no-store" });
          if (qRes.ok) {
            const qData = await qRes.json();
            setReviewQueue(qData.briefs || []);
          }
        }
      }
    } catch {
      setNotice({ type: "error", text: "Unable to refresh doctor workspace. Please retry." });
    } finally {
      setLoading(false);
      setAuthChecked(true);
    }
  }, []);

  useEffect(() => {
    void loadDoctorWorkspace();
  }, [loadDoctorWorkspace]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginBusy(true);
    setLoginError(null);
    try {
      const res = await fetch("/api/crm/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          doctorLoginMode === "token"
            ? { action: "login_token", accessCode: accessCode.trim() }
            : { action: "login", email: email.trim(), password }
        ),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setLoginError(data.message || "Invalid credentials.");
        return;
      }
      if (data.actor?.role !== "DOCTOR") {
        setLoginError("This portal is restricted to authorized Doctor accounts.");
        await fetch("/api/crm/auth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "logout" }),
        });
        return;
      }
      setPassword("");
      await loadDoctorWorkspace();
    } catch {
      setLoginError("Network error while signing in.");
    } finally {
      setLoginBusy(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/crm/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    }).catch(() => {});
    setDoctor(null);
    setAppointments([]);
    setReviewQueue([]);
  };

  const handleRecordOutcome = async (apt: DoctorAppointment) => {
    const draft = outcomeDrafts[apt.appointmentId] || {
      outcome: "COMPLETED" as const,
      note: "",
    };
    setSavingKey(`out:${apt.appointmentId}`);
    setNotice(null);
    try {
      const res = await fetch("/api/doctor/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appointmentId: apt.appointmentId,
          outcome: draft.outcome,
          privateNote: draft.note,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setNotice({ type: "error", text: data.message || "Failed to save outcome." });
        return;
      }
      setOutcomeDrafts((prev) => ({
        ...prev,
        [apt.appointmentId]: { outcome: draft.outcome, note: "" },
      }));
      setNotice({ type: "success", text: data.message });
      await loadDoctorWorkspace();
    } finally {
      setSavingKey(null);
    }
  };

  const handleIssueFollowUp = async (apt: DoctorAppointment) => {
    const draft = followUpDrafts[apt.appointmentId];
    if (!draft || !draft.instruction.trim() || !draft.assignedStaffId || !draft.dueDate) {
      setNotice({
        type: "error",
        text: "Please enter the administrative instruction, select a staff member, and choose a due date.",
      });
      return;
    }
    setSavingKey(`tsk:${apt.appointmentId}`);
    setNotice(null);
    try {
      const dueDateUtc = new Date(`${draft.dueDate}T16:00:00+01:00`).toISOString();
      const res = await fetch("/api/doctor/followups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appointmentId: apt.appointmentId,
          customerReference: apt.customerReference,
          instruction: draft.instruction.trim(),
          assignedStaffId: draft.assignedStaffId,
          dueDateUtc,
          priority: draft.priority || "MEDIUM",
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setNotice({ type: "error", text: data.message || "Unable to create follow-up task." });
        return;
      }
      setFollowUpDrafts((prev) => ({
        ...prev,
        [apt.appointmentId]: {
          instruction: "",
          assignedStaffId: draft.assignedStaffId,
          dueDate: draft.dueDate,
          priority: "MEDIUM",
        },
      }));
      setNotice({ type: "success", text: data.message });
      await loadDoctorWorkspace();
    } finally {
      setSavingKey(null);
    }
  };

  const handleReviewBrief = async (
    briefId: string,
    decision: "APPROVED" | "RETURNED_FOR_CORRECTION"
  ) => {
    const note = (reviewNotes[briefId] || "").trim();
    if (decision === "RETURNED_FOR_CORRECTION" && !note) {
      setNotice({
        type: "error",
        text: "Please enter a correction note before returning the brief.",
      });
      return;
    }
    setSavingKey(`brf:${briefId}`);
    setNotice(null);
    try {
      const res = await fetch("/api/doctor/briefs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ briefId, decision, reviewNote: note }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setNotice({ type: "error", text: data.message || "Unable to complete brief review." });
        return;
      }
      setNotice({ type: "success", text: data.message });
      await loadDoctorWorkspace();
    } finally {
      setSavingKey(null);
    }
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <p className="text-sm font-semibold text-ridoh-navy">Verifying clinical session...</p>
      </div>
    );
  }

  if (!doctor) {
    return (
      <div className="min-h-screen bg-[#f4f7f5] flex items-center justify-center p-3 sm:p-6">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-slate-200 p-5 sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-ridoh-navy text-emerald-300 flex items-center justify-center mx-auto">
              <Stethoscope className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-extrabold text-ridoh-navy">
              RIDOH Doctor&apos;s Portal
            </h1>
            <p className="text-xs text-slate-600">
              Private clinical workspace for Dr Ridoh &amp; authorized clinicians. Individual account sign-in required.
            </p>
          </div>

          {loginError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 font-medium">
              {loginError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setDoctorLoginMode("token");
                setLoginError(null);
              }}
              className={`py-2 rounded-lg transition-colors cursor-pointer ${
                doctorLoginMode === "token"
                  ? "bg-white text-ridoh-navy shadow-xs"
                  : "text-slate-600"
              }`}
            >
              Doctor Token Code
            </button>
            <button
              type="button"
              onClick={() => {
                setDoctorLoginMode("email");
                setLoginError(null);
              }}
              className={`py-2 rounded-lg transition-colors cursor-pointer ${
                doctorLoginMode === "email"
                  ? "bg-white text-ridoh-navy shadow-xs"
                  : "text-slate-600"
              }`}
            >
              Email &amp; Password
            </button>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            {doctorLoginMode === "token" ? (
              <div>
                <label htmlFor="doctor-token" className="block text-xs font-bold text-slate-700 mb-1">
                  Personal Clinician Token Code
                </label>
                <input
                  id="doctor-token"
                  type="password"
                  required
                  value={accessCode}
                  onChange={(e) => setAccessCode(e.target.value)}
                  placeholder="e.g. RIDOH-DOC-RIDOH-2026"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            ) : (
              <>
                <div>
                  <label htmlFor="doctor-email" className="block text-xs font-bold text-slate-700 mb-1">
                    Clinician Email Address
                  </label>
                  <input
                    id="doctor-email"
                    type="email"
                    required
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="doctor@ridohhealthcare.com.ng"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label htmlFor="doctor-password" className="block text-xs font-bold text-slate-700 mb-1">
                    Password
                  </label>
                  <input
                    id="doctor-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </>
            )}
            <button
              type="submit"
              disabled={loginBusy}
              className="w-full min-h-[44px] rounded-xl bg-ridoh-navy hover:bg-ridoh-navy-light text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
            >
              <Lock className="w-4 h-4 text-emerald-300" />
              <span>{loginBusy ? "Signing in..." : "Sign In to Doctor's Portal"}</span>
            </button>
          </form>

          <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Role-enforced access</span>
            </span>
            <Link href="/" className="text-emerald-800 hover:underline font-semibold">
              Return Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const filteredAppointments = appointments.filter((apt) => {
    if (activeTab === "TODAY") return apt.scheduleBucket === "TODAY";
    if (activeTab === "UPCOMING") return apt.scheduleBucket === "UPCOMING";
    if (activeTab === "PAST") return apt.scheduleBucket === "PAST";
    if (activeTab === "OUTSTANDING") return apt.isOutstandingOutcome;
    return false;
  });

  const tabs: { id: DoctorTab; label: string; count: number; highlight?: boolean }[] = [
    { id: "TODAY", label: "Today", count: summary.todayCount },
    { id: "UPCOMING", label: "Upcoming", count: summary.upcomingCount },
    { id: "PAST", label: "Past", count: summary.pastCount },
    {
      id: "OUTSTANDING",
      label: "Outcomes",
      count: summary.outstandingOutcomesCount,
      highlight: summary.outstandingOutcomesCount > 0,
    },
    ...(doctor.canApproveBriefs
      ? [
          {
            id: "BRIEF_QUEUE" as const,
            label: "Brief Review",
            count: reviewQueue.length,
            highlight: reviewQueue.length > 0,
          },
        ]
      : []),
    {
      id: "FOLLOWUPS",
      label: "Follow-Ups",
      count: summary.openFollowUpsCount,
      highlight: summary.overdueFollowUpsCount > 0,
    },
  ];

  return (
    <div className="min-h-screen bg-[#f4f7f5] text-slate-900 overflow-x-hidden">
      {/* Mobile-First Header */}
      <header className="bg-ridoh-navy text-white sticky top-0 z-30 shadow-sm">
        <div className="max-w-4xl mx-auto px-3 sm:px-6 py-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <Stethoscope className="w-4 h-4 text-emerald-300 flex-shrink-0" />
              <h1 className="text-sm sm:text-base font-extrabold truncate">
                {doctor.fullName}
              </h1>
            </div>
            <p className="text-[11px] text-emerald-200 truncate">
              Doctor&apos;s Portal • Africa/Lagos (WAT)
            </p>
          </div>
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              type="button"
              onClick={() => void loadDoctorWorkspace()}
              disabled={loading}
              aria-label="Refresh schedule"
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-3 sm:px-6 py-4 space-y-4">
        {/* Notice Banner */}
        {notice && (
          <div
            role="status"
            className={`p-3 rounded-xl text-xs font-medium border ${
              notice.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                : "bg-red-50 border-red-200 text-red-900"
            }`}
          >
            {notice.text}
          </div>
        )}

        {/* Mobile-First Wrapped Tab Navigation (No Horizontal Overflow at 320px) */}
        <nav
          aria-label="Doctor workspace views"
          className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-1.5"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[42px] px-2.5 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-1 border transition-colors ${
                  active
                    ? "bg-ridoh-navy text-white border-ridoh-navy shadow-xs"
                    : "bg-white text-slate-700 border-slate-200 hover:border-emerald-400"
                }`}
              >
                <span className="truncate">{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                    active
                      ? "bg-emerald-400 text-slate-950"
                      : tab.highlight
                      ? "bg-amber-100 text-amber-900"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </nav>

        {/* TAB: BRIEF REVIEW QUEUE (Separate from Normal Consultation Schedule) */}
        {activeTab === "BRIEF_QUEUE" && (
          <section className="space-y-3" aria-label="Briefs awaiting clinical review">
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 text-xs text-amber-950">
              <strong>Protected Brief Review Queue:</strong> Draft briefs submitted by clinical coordinators appear here for review before becoming visible on the consultation schedule.
            </div>
            {reviewQueue.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-500">
                No clinical briefs are currently awaiting approval.
              </div>
            ) : (
              reviewQueue.map((brief) => (
                <article
                  key={brief.briefId}
                  className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-emerald-800 break-all">
                        {brief.customerReference} • Brief v{brief.version}
                      </p>
                      <h2 className="text-sm font-extrabold text-ridoh-navy break-words">
                        {brief.appointment?.patientName || "Patient"}
                      </h2>
                      <p className="text-[11px] text-slate-600">
                        Drafted by {brief.authorName}
                        {brief.appointment ? ` • ${brief.appointment.lagosDateTime}` : ""}
                      </p>
                    </div>
                    <span className="px-2 py-1 rounded-full bg-amber-100 text-amber-900 text-[10px] font-extrabold uppercase">
                      Awaiting Approval
                    </span>
                  </div>

                  <div className="space-y-2 text-xs text-slate-700 bg-slate-50 rounded-xl p-3 border border-slate-200/80">
                    <div>
                      <strong className="text-ridoh-navy">Clinical Summary:</strong>
                      <p className="mt-0.5 whitespace-pre-wrap break-words">{brief.summary}</p>
                    </div>
                    {brief.keyConcerns && (
                      <div>
                        <strong className="text-ridoh-navy">Key Concerns:</strong>
                        <p className="mt-0.5 break-words">{brief.keyConcerns}</p>
                      </div>
                    )}
                    {brief.caregiverGoals && (
                      <div>
                        <strong className="text-ridoh-navy">Caregiver Goals:</strong>
                        <p className="mt-0.5 break-words">{brief.caregiverGoals}</p>
                      </div>
                    )}
                    {brief.clinicalFlags && (
                      <div className="p-2 rounded-lg bg-red-50 border border-red-200 text-red-900">
                        <strong>Clinical Flags:</strong> {brief.clinicalFlags}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor={`review-note-${brief.briefId}`}
                      className="block text-[11px] font-bold text-slate-700"
                    >
                      Clinician Review / Correction Note
                    </label>
                    <textarea
                      id={`review-note-${brief.briefId}`}
                      rows={2}
                      value={reviewNotes[brief.briefId] || ""}
                      onChange={(e) =>
                        setReviewNotes((prev) => ({ ...prev, [brief.briefId]: e.target.value }))
                      }
                      placeholder="Optional approval note, or required correction details if returning..."
                      className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={savingKey === `brf:${brief.briefId}`}
                        onClick={() => void handleReviewBrief(brief.briefId, "APPROVED")}
                        className="min-h-[42px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Approve Brief v{brief.version}</span>
                      </button>
                      <button
                        type="button"
                        disabled={savingKey === `brf:${brief.briefId}`}
                        onClick={() =>
                          void handleReviewBrief(brief.briefId, "RETURNED_FOR_CORRECTION")
                        }
                        className="min-h-[42px] rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 text-xs font-bold flex items-center justify-center gap-1.5"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>Return for Correction</span>
                      </button>
                    </div>
                  </div>
                </article>
              ))
            )}
          </section>
        )}

        {/* TAB: FOLLOW-UP OVERVIEW */}
        {activeTab === "FOLLOWUPS" && (
          <section className="space-y-3" aria-label="Doctor follow-up instructions overview">
            {followUps.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-500">
                No administrative follow-up instructions issued yet. Open any appointment card to assign one to staff.
              </div>
            ) : (
              followUps.map((task) => (
                <article
                  key={task.taskId}
                  className={`bg-white rounded-2xl border p-4 space-y-2 shadow-xs ${
                    task.overdue ? "border-red-300 bg-red-50/30" : "border-slate-200"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-mono font-bold text-ridoh-navy break-all">
                      {task.taskId} • {task.customerReference}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {task.overdue && (
                        <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold">
                          OVERDUE
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 text-[10px] font-bold">
                        {task.status}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-800 font-medium break-words">
                    {task.instruction}
                  </p>
                  <div className="text-[11px] text-slate-600 space-y-0.5">
                    <p>
                      <strong>Assigned to:</strong> {task.assignedStaffName} •{" "}
                      <strong>Priority:</strong> {task.priority}
                    </p>
                    <p>
                      <strong>Due:</strong> {task.dueLagos}
                    </p>
                    {task.completionNote && (
                      <p className="text-emerald-800">
                        <strong>Completion Note:</strong> {task.completionNote}
                      </p>
                    )}
                  </div>
                </article>
              ))
            )}
          </section>
        )}

        {/* TABS: TODAY / UPCOMING / PAST / OUTSTANDING OUTCOMES */}
        {activeTab !== "BRIEF_QUEUE" && activeTab !== "FOLLOWUPS" && (
          <section className="space-y-3" aria-label="Doctor consultation appointments">
            {filteredAppointments.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-500">
                No appointments in this view.
              </div>
            ) : (
              filteredAppointments.map((apt) => {
                const isExpanded = expandedId === apt.appointmentId;
                const outcomeDraft = outcomeDrafts[apt.appointmentId] || {
                  outcome: apt.latestOutcome?.outcome || "COMPLETED",
                  note: "",
                };
                const followDraft = followUpDrafts[apt.appointmentId] || {
                  instruction: "",
                  assignedStaffId: assignableStaff[0]?.userId || "",
                  dueDate: new Date(Date.now() + 24 * 3600 * 1000).toISOString().slice(0, 10),
                  priority: "MEDIUM" as const,
                };

                return (
                  <article
                    key={apt.appointmentId}
                    className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-3"
                  >
                    {/* Header: Patient, Ref, Time, Booking vs Outcome Status */}
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="text-[11px] font-mono font-bold text-emerald-800 break-all">
                          {apt.appointmentId} • {apt.customerReference}
                        </span>
                        <div className="flex flex-wrap items-center gap-1">
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 text-[10px] font-bold">
                            Booking: {apt.bookingStatus}
                          </span>
                          {apt.latestOutcome ? (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-bold">
                              Outcome: {apt.latestOutcome.outcome.replace(/_/g, " ")}
                            </span>
                          ) : apt.isOutstandingOutcome ? (
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                              Outcome Pending
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <h2 className="text-base font-extrabold text-ridoh-navy break-words">
                        {apt.patientName}
                      </h2>

                      {apt.caregiverName && (
                        <p className="text-xs text-slate-600 flex items-center gap-1 break-words">
                          <User className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                          <span>
                            {apt.caregiverName}
                            {apt.caregiverRelationship ? ` (${apt.caregiverRelationship})` : ""}
                          </span>
                        </p>
                      )}

                      <div className="text-xs text-slate-700 space-y-1 pt-1">
                        <p className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-emerald-700 flex-shrink-0" />
                          <span className="font-semibold">{apt.lagosDateTime}</span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-emerald-700 flex-shrink-0" />
                          <span>
                            {apt.lagosTimeRange} • {apt.consultationType} • {apt.programme}
                          </span>
                        </p>
                      </div>
                    </div>

                    {/* One-Tap Call, WhatsApp & Google Meet Actions */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                      {apt.actions.callHref && (
                        <a
                          href={apt.actions.callHref}
                          className="min-h-[42px] px-3 py-2 rounded-xl bg-ridoh-navy hover:bg-ridoh-navy-light text-white text-xs font-bold flex items-center justify-center gap-1.5"
                        >
                          <Phone className="w-3.5 h-3.5 text-emerald-300" />
                          <span>Call</span>
                        </a>
                      )}
                      {apt.actions.whatsappHref && (
                        <a
                          href={apt.actions.whatsappHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[42px] px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                      )}
                      {apt.actions.meetHref && (
                        <a
                          href={apt.actions.meetHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[42px] px-3 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                        >
                          <Video className="w-3.5 h-3.5" />
                          <span>Google Meet</span>
                        </a>
                      )}
                    </div>

                    {/* Clinical Brief Status — Approved Only on Schedule */}
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="font-bold text-ridoh-navy flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-emerald-700" />
                          <span>Clinical Brief</span>
                        </span>
                        {apt.briefAwaitingApproval && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                            <AlertTriangle className="w-3 h-3" />
                            <span>Brief Awaiting Approval</span>
                          </span>
                        )}
                      </div>

                      {apt.approvedBrief ? (
                        <div className="space-y-1 text-slate-700">
                          <p className="text-[11px] text-emerald-800 font-semibold">
                            Approved v{apt.approvedBrief.version} by{" "}
                            {apt.approvedBrief.reviewerName || "Lead Clinician"}
                          </p>
                          <p className="whitespace-pre-wrap break-words">
                            {apt.approvedBrief.summary}
                          </p>
                          {apt.approvedBrief.clinicalFlags && (
                            <p className="text-red-800 font-medium">
                              Flags: {apt.approvedBrief.clinicalFlags}
                            </p>
                          )}
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-500">
                          {apt.briefAwaitingApproval
                            ? "Draft brief is in the protected Brief Review Queue awaiting approval."
                            : "No approved clinical brief available yet."}
                        </p>
                      )}
                    </div>

                    {/* Private Authorized Attachments & Intake Downloads */}
                    {(apt.intakeDownloads || apt.attachments.length > 0) && (
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {apt.intakeDownloads && (
                          <>
                            <a
                              href={apt.intakeDownloads.pdf}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-ridoh-navy font-semibold"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>Intake PDF</span>
                            </a>
                            <a
                              href={apt.intakeDownloads.docx}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-ridoh-navy font-semibold"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>Intake DOCX</span>
                            </a>
                          </>
                        )}
                        {apt.attachments.map((att, idx) => (
                          <a
                            key={idx}
                            href={att.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 font-semibold max-w-full"
                          >
                            <Paperclip className="w-3.5 h-3.5 flex-shrink-0" />
                            <span className="truncate">{att.name}</span>
                          </a>
                        ))}
                      </div>
                    )}

                    {/* Expand / Collapse Clinical Outcome & Staff Follow-Up Controls */}
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId(isExpanded ? null : apt.appointmentId)
                      }
                      className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-ridoh-navy flex items-center justify-between"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <ClipboardList className="w-4 h-4 text-emerald-700" />
                        <span>Record Outcome, Private Notes &amp; Staff Follow-Up</span>
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>

                    {isExpanded && (
                      <div className="space-y-4 pt-2 border-t border-slate-200">
                        {/* Consultation Outcome + Private Clinical Notes */}
                        <div className="space-y-2.5">
                          <h3 className="text-xs font-extrabold text-ridoh-navy uppercase tracking-wide">
                            Consultation Outcome (Separate from Booking Status)
                          </h3>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                            {(
                              [
                                { id: "COMPLETED", label: "Completed" },
                                { id: "NO_ANSWER", label: "No answer" },
                                { id: "FOLLOW_UP_NEEDED", label: "Follow-up needed" },
                              ] as const
                            ).map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() =>
                                  setOutcomeDrafts((prev) => ({
                                    ...prev,
                                    [apt.appointmentId]: {
                                      outcome: opt.id,
                                      note: outcomeDraft.note,
                                    },
                                  }))
                                }
                                className={`min-h-[40px] px-2.5 py-2 rounded-xl text-xs font-bold border ${
                                  outcomeDraft.outcome === opt.id
                                    ? "bg-ridoh-navy text-white border-ridoh-navy"
                                    : "bg-white text-slate-700 border-slate-300"
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                          <div>
                            <label
                              htmlFor={`private-note-${apt.appointmentId}`}
                              className="block text-[11px] font-bold text-slate-700 mb-1"
                            >
                              Private Clinical Note (Doctor-only — hidden from Admin &amp; Management)
                            </label>
                            <textarea
                              id={`private-note-${apt.appointmentId}`}
                              rows={2}
                              value={outcomeDraft.note}
                              onChange={(e) =>
                                setOutcomeDrafts((prev) => ({
                                  ...prev,
                                  [apt.appointmentId]: {
                                    outcome: outcomeDraft.outcome,
                                    note: e.target.value,
                                  },
                                }))
                              }
                              placeholder="Confidential clinical observation..."
                              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
                            />
                          </div>
                          <button
                            type="button"
                            disabled={savingKey === `out:${apt.appointmentId}`}
                            onClick={() => void handleRecordOutcome(apt)}
                            className="w-full sm:w-auto min-h-[40px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold"
                          >
                            {savingKey === `out:${apt.appointmentId}`
                              ? "Saving Outcome..."
                              : "Save Consultation Outcome"}
                          </button>

                          {/* Outcome & Private Note History */}
                          {apt.outcomes.length > 0 && (
                            <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-200 space-y-1 text-[11px]">
                              <p className="font-bold text-ridoh-navy">Outcome History</p>
                              {apt.outcomes.map((o) => (
                                <p key={o.outcomeId} className="text-slate-700">
                                  <strong>{o.outcome.replace(/_/g, " ")}</strong> — {o.updatedByName} (
                                  {new Date(o.recordedAt).toLocaleString("en-GB", {
                                    timeZone: "Africa/Lagos",
                                  })}{" "}
                                  WAT)
                                </p>
                              ))}
                            </div>
                          )}

                          {apt.privateNotes.length > 0 && (
                            <div className="bg-emerald-50/50 rounded-xl p-2.5 border border-emerald-200 space-y-1 text-[11px]">
                              <p className="font-bold text-emerald-950">Private Clinical Notes</p>
                              {apt.privateNotes.map((n) => (
                                <p key={n.noteId} className="text-emerald-900 break-words">
                                  {n.noteBody}{" "}
                                  <span className="text-slate-500">
                                    — {n.authorName}
                                  </span>
                                </p>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Separate Administrative Staff Follow-Up Instruction */}
                        <div className="space-y-2.5 pt-3 border-t border-slate-200">
                          <h3 className="text-xs font-extrabold text-ridoh-navy uppercase tracking-wide">
                            Issue Administrative Staff Follow-Up Task
                          </h3>
                          <textarea
                            rows={2}
                            value={followDraft.instruction}
                            onChange={(e) =>
                              setFollowUpDrafts((prev) => ({
                                ...prev,
                                [apt.appointmentId]: {
                                  ...followDraft,
                                  instruction: e.target.value,
                                },
                              }))
                            }
                            placeholder="Administrative instruction for staff (do not put confidential clinical notes here)..."
                            className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
                          />
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <select
                              aria-label="Assign staff member"
                              value={followDraft.assignedStaffId}
                              onChange={(e) =>
                                setFollowUpDrafts((prev) => ({
                                  ...prev,
                                  [apt.appointmentId]: {
                                    ...followDraft,
                                    assignedStaffId: e.target.value,
                                  },
                                }))
                              }
                              className="min-h-[40px] rounded-xl border border-slate-300 px-2.5 text-xs bg-white"
                            >
                              <option value="">Select Staff</option>
                              {assignableStaff.map((s) => (
                                <option key={s.userId} value={s.userId}>
                                  {s.fullName} ({s.role})
                                </option>
                              ))}
                            </select>
                            <input
                              type="date"
                              aria-label="Due date"
                              value={followDraft.dueDate}
                              onChange={(e) =>
                                setFollowUpDrafts((prev) => ({
                                  ...prev,
                                  [apt.appointmentId]: {
                                    ...followDraft,
                                    dueDate: e.target.value,
                                  },
                                }))
                              }
                              className="min-h-[40px] rounded-xl border border-slate-300 px-2.5 text-xs bg-white"
                            />
                            <select
                              aria-label="Priority"
                              value={followDraft.priority}
                              onChange={(e) =>
                                setFollowUpDrafts((prev) => ({
                                  ...prev,
                                  [apt.appointmentId]: {
                                    ...followDraft,
                                    priority: e.target.value as any,
                                  },
                                }))
                              }
                              className="min-h-[40px] rounded-xl border border-slate-300 px-2.5 text-xs bg-white"
                            >
                              <option value="LOW">Low Priority</option>
                              <option value="MEDIUM">Medium Priority</option>
                              <option value="HIGH">High Priority</option>
                              <option value="URGENT">Urgent</option>
                            </select>
                          </div>
                          <button
                            type="button"
                            disabled={savingKey === `tsk:${apt.appointmentId}`}
                            onClick={() => void handleIssueFollowUp(apt)}
                            className="w-full sm:w-auto min-h-[40px] px-4 py-2 rounded-xl bg-ridoh-navy hover:bg-ridoh-navy-light text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                          >
                            <Send className="w-3.5 h-3.5 text-emerald-300" />
                            <span>Assign Administrative Task</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </section>
        )}
      </main>
    </div>
  );
}
