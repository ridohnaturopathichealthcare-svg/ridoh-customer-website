"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Lock,
  Search,
  FileText,
  Download,
  LogOut,
  RefreshCw,
  Eye,
  EyeOff,
  CheckCircle,
  AlertCircle,
  Shield,
  Phone,
  Calendar,
  User,
  Paperclip,
  X,
  ExternalLink,
  ChevronRight,
  Clock,
  RotateCw,
  Ban,
  ArrowLeft,
  CheckSquare,
  Square,
  Check,
  Pencil,
  Trash2,
  Save,
  Tag,
} from "lucide-react";
import { AutismIntakeData } from "@/lib/autism-intake-types";
import StaffCrmWorkspace from "@/components/StaffCrmWorkspace";
import ManagementAutomationCentre from "@/components/ManagementAutomationCentre";

type AssessmentWorkflowStatus =
  | "ASSESSMENT_REPORT_SUBMITTED"
  | "UNDER_CLINICAL_REVIEW"
  | "CARE_BOOKED"
  | "MEDICATION_PROTOCOL_SENT"
  | "FOLLOW_UP_IN_PROGRESS"
  | "COMPLETED"
  | "ARCHIVED";

const ASSESSMENT_STATUS_OPTIONS: Array<{
  value: AssessmentWorkflowStatus;
  label: string;
  badgeClass: string;
}> = [
  {
    value: "ASSESSMENT_REPORT_SUBMITTED",
    label: "Assessment Report Submitted",
    badgeClass: "bg-blue-50 text-blue-800 border-blue-200",
  },
  {
    value: "UNDER_CLINICAL_REVIEW",
    label: "Under Clinical Review",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  {
    value: "CARE_BOOKED",
    label: "Care Booked",
    badgeClass: "bg-purple-50 text-purple-800 border-purple-200",
  },
  {
    value: "MEDICATION_PROTOCOL_SENT",
    label: "Medication Protocol Sent",
    badgeClass: "bg-teal-50 text-teal-800 border-teal-200",
  },
  {
    value: "FOLLOW_UP_IN_PROGRESS",
    label: "Follow-Up In Progress",
    badgeClass: "bg-indigo-50 text-indigo-800 border-indigo-200",
  },
  {
    value: "COMPLETED",
    label: "Completed",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  {
    value: "ARCHIVED",
    label: "Archived / Closed",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-300",
  },
];

function getStatusMeta(status?: string) {
  return (
    ASSESSMENT_STATUS_OPTIONS.find((o) => o.value === status) ||
    ASSESSMENT_STATUS_OPTIONS[0]
  );
}

interface IntakeSummary {
  intakeId: string;
  childName: string;
  childAge?: string;
  parentName: string;
  whatsapp: string;
  preferredConsultation: string;
  selectedProgram?: string;
  attachmentsCount?: number;
  createdAt: string;
  expiresAt: string;
  revoked: boolean;
  workflowStatus?: AssessmentWorkflowStatus;
  workflowStatusNote?: string;
  workflowStatusUpdatedAt?: string;
  workflowStatusUpdatedBy?: string;
}

interface IntakeDetailResponse {
  success: boolean;
  intakeId: string;
  createdAt: string;
  expiresAt: string;
  tokenRevoked: boolean;
  workflowStatus?: AssessmentWorkflowStatus;
  workflowStatusNote?: string;
  workflowStatusUpdatedAt?: string | null;
  workflowStatusUpdatedBy?: string | null;
  workflowStatusHistory?: Array<{
    status: AssessmentWorkflowStatus;
    note?: string;
    updatedBy: string;
    updatedAt: string;
  }>;
  lastEditedAt?: string | null;
  lastEditedBy?: string | null;
  data: AutismIntakeData;
  downloads: {
    docx: string;
    pdf: string;
    attachments: { name: string; size: number; url: string }[];
  };
}

export default function StaffPortalPage() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [actorRole, setActorRole] = useState<string>("CLINICAL_STAFF");
  const [actorName, setActorName] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<string>("LEGACY_SHARED_TOKEN");
  const [loginMode, setLoginMode] = useState<"personal_token" | "individual" | "legacy">("personal_token");
  const [personalTokenCode, setPersonalTokenCode] = useState("");
  const [staffEmail, setStaffEmail] = useState("");
  const [staffPassword, setStaffPassword] = useState("");
  const [portalTab, setPortalTab] = useState<
    "INTAKES" | "APPOINTMENTS" | "BRIEFS" | "FOLLOWUPS" | "JOURNEYS" | "AUTOMATION"
  >("INTAKES");
  const [authToken, setAuthToken] = useState("");
  const [showToken, setShowToken] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [intakes, setIntakes] = useState<IntakeSummary[]>([]);
  const [loadingIntakes, setLoadingIntakes] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | AssessmentWorkflowStatus>("ALL");
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  const [modalStatus, setModalStatus] = useState<AssessmentWorkflowStatus>("ASSESSMENT_REPORT_SUBMITTED");
  const [modalStatusNote, setModalStatusNote] = useState("");
  const [isEditingFile, setIsEditingFile] = useState(false);
  const [editForm, setEditForm] = useState<Record<string, string>>({});
  const [storageBackend, setStorageBackend] = useState<{
    mode: string;
    label: string;
    detail: string;
  }>({
    mode: "supabase",
    label: "Supabase PostgreSQL & Storage",
    detail: "Zero clinical data on Sheets",
  });

  const [selectedIntake, setSelectedIntake] = useState<IntakeDetailResponse | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<{ text: string; type: "success" | "error" } | null>(null);

  // Batch selection and download states
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isDownloadingBatch, setIsDownloadingBatch] = useState(false);
  const [batchProgress, setBatchProgress] = useState<{
    current: number;
    total: number;
    name: string;
    format: string;
  } | null>(null);

  // Check existing session on mount
  useEffect(() => {
    checkSession();
  }, []);

  const checkSession = async () => {
    try {
      const res = await fetch("/api/intake/staff?action=session");
      if (res.ok) {
        const data = await res.json();
        if (data.authenticated) {
          setIsAuthenticated(true);
          setActorRole(data.role || "CLINICAL_STAFF");
          setActorName(data.actorName || null);
          setAuthMode(data.authMode || "LEGACY_SHARED_TOKEN");
          loadIntakes();
          return;
        }
      }
      setIsAuthenticated(false);
    } catch {
      setIsAuthenticated(false);
    }
  };

  const handlePersonalTokenLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!personalTokenCode.trim()) {
      setLoginError("Please enter your personal staff token code.");
      return;
    }
    setLoginLoading(true);
    setLoginError(null);
    try {
      const res = await fetch("/api/crm/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "login_token",
          accessCode: personalTokenCode.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (data.actor?.role === "DOCTOR") {
          setLoginError("Doctor token codes should sign in via the dedicated /doctor portal.");
          return;
        }
        setPersonalTokenCode("");
        setIsAuthenticated(true);
        setActorRole(data.actor?.role || "CLINICAL_STAFF");
        setActorName(data.actor?.fullName || null);
        setAuthMode(data.actor?.authMode || "SUPABASE_AUTH");
        loadIntakes();
      } else {
        setLoginError(data.message || "Invalid personal staff token code.");
      }
    } catch {
      setLoginError("Communication error while verifying token code. Please retry.");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleIndividualLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffEmail.trim() || !staffPassword) {
      setLoginError("Please enter your staff email address and password.");
      return;
    }
    setLoginLoading(true);
    setLoginError(null);
    try {
      const res = await fetch("/api/crm/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "login",
          email: staffEmail.trim(),
          password: staffPassword,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (data.actor?.role === "DOCTOR") {
          setLoginError("Doctor accounts should sign in via the dedicated /doctor portal.");
          return;
        }
        setStaffPassword("");
        setIsAuthenticated(true);
        setActorRole(data.actor?.role || "CLINICAL_STAFF");
        setActorName(data.actor?.fullName || null);
        setAuthMode(data.actor?.authMode || "SUPABASE_AUTH");
        loadIntakes();
      } else {
        setLoginError(data.message || "Invalid email or password.");
      }
    } catch {
      setLoginError("Communication error while verifying credentials. Please retry.");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken.trim()) {
      setLoginError("Please enter your staff access credential.");
      return;
    }

    setLoginLoading(true);
    setLoginError(null);

    try {
      const res = await fetch("/api/intake/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "login", token: authToken.trim() }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setIsAuthenticated(true);
        setActorRole("LEGACY_STAFF");
        setActorName("Legacy Shared Staff Session");
        setAuthMode("LEGACY_SHARED_TOKEN");
        setAuthToken("");
        loadIntakes();
      } else {
        setLoginError(data.message || "Invalid staff access credentials.");
      }
    } catch {
      setLoginError("Communication error while verifying credentials. Please retry.");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await Promise.all([
        fetch("/api/intake/staff", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "logout" }),
        }),
        fetch("/api/crm/auth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "logout" }),
        }),
      ]);
    } catch {
      // Ignored
    }
    setIsAuthenticated(false);
    setIntakes([]);
    setSelectedIntake(null);
  };

  const loadIntakes = async () => {
    setLoadingIntakes(true);
    setActionNotice(null);
    setSelectedIds([]);
    try {
      const res = await fetch("/api/intake/staff");
      if (res.ok) {
        const data = await res.json();
        if (data.diagnostics?.storageBackend) {
          setStorageBackend(data.diagnostics.storageBackend);
        }
        if (data.success && Array.isArray(data.intakes)) {
          setIntakes(data.intakes);
          if (typeof window !== "undefined") {
            const params = new URLSearchParams(window.location.search);
            const refParam = params.get("ref");
            if (refParam && refParam.startsWith("RID-AUT-")) {
              setSearchQuery(refParam);
              viewIntakeDetails(refParam);
            }
          }
        }
      } else if (res.status === 401) {
        setIsAuthenticated(false);
      }
    } catch (err: any) {
      console.error("Failed to load intakes:", err);
    } finally {
      setLoadingIntakes(false);
    }
  };

  const populateEditForm = (d: AutismIntakeData) => {
    setEditForm({
      childFullName: d.childFullName || "",
      currentAge: d.currentAge || "",
      parentFullName: d.parentFullName || "",
      relationshipToChild: d.relationshipToChild || "",
      whatsappNumber: d.whatsappNumber || "",
      emailAddress: d.emailAddress || "",
      cityState: (d as any).cityState || "",
      selectedProgram: d.selectedProgram || "Premium Personalized Autism Care Program",
      preferredConsultation: d.preferredConsultation || "Online",
      mainConcerns: (d as any).mainConcerns || "",
      currentMedications: (d as any).currentMedications || "",
      allergies: (d as any).allergies || "",
      goals3Months: (d as any).goals3Months || "",
    });
  };

  const viewIntakeDetails = async (id: string, openInEditMode = false) => {
    setLoadingDetail(true);
    setActionNotice(null);
    setIsEditingFile(false);
    try {
      const res = await fetch(`/api/intake/staff?id=${encodeURIComponent(id)}`);
      if (res.ok) {
        const data: IntakeDetailResponse = await res.json();
        if (data.success) {
          setSelectedIntake(data);
          setModalStatus(data.workflowStatus || "ASSESSMENT_REPORT_SUBMITTED");
          setModalStatusNote(data.workflowStatusNote || "");
          if (openInEditMode) {
            populateEditForm(data.data);
            setIsEditingFile(true);
          }
        }
      } else if (res.status === 401) {
        setIsAuthenticated(false);
      }
    } catch (err) {
      console.error("Failed to load intake details:", err);
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleUpdateStatus = async (
    intakeId: string,
    newStatus: AssessmentWorkflowStatus,
    note?: string
  ) => {
    setUpdatingStatusId(intakeId);
    setActionNotice(null);
    try {
      const res = await fetch("/api/intake/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_status",
          intakeId,
          status: newStatus,
          note: note ?? "",
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setIntakes((prev) =>
          prev.map((item) =>
            item.intakeId === intakeId
              ? {
                  ...item,
                  workflowStatus: data.workflowStatus || newStatus,
                  workflowStatusNote: data.workflowStatusNote,
                  workflowStatusUpdatedAt: data.workflowStatusUpdatedAt,
                  workflowStatusUpdatedBy: data.workflowStatusUpdatedBy,
                }
              : item
          )
        );
        if (selectedIntake && selectedIntake.intakeId === intakeId) {
          setSelectedIntake({
            ...selectedIntake,
            workflowStatus: data.workflowStatus || newStatus,
            workflowStatusNote: data.workflowStatusNote || "",
            workflowStatusUpdatedAt: data.workflowStatusUpdatedAt,
            workflowStatusUpdatedBy: data.workflowStatusUpdatedBy,
            workflowStatusHistory: data.workflowStatusHistory || selectedIntake.workflowStatusHistory,
          });
        }
        setActionNotice({
          text: `Status for ${intakeId} updated to "${getStatusMeta(newStatus).label}".`,
          type: "success",
        });
      } else {
        setActionNotice({
          text: data.message || "Failed to update assessment status.",
          type: "error",
        });
      }
    } catch {
      setActionNotice({ text: "Network error while updating status.", type: "error" });
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handleSaveEdit = async () => {
    if (!selectedIntake) return;
    setActionLoading("edit");
    setActionNotice(null);
    try {
      const res = await fetch("/api/intake/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "edit_record",
          intakeId: selectedIntake.intakeId,
          patch: editForm,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSelectedIntake({
          ...selectedIntake,
          data: data.data || { ...selectedIntake.data, ...editForm },
          lastEditedAt: data.lastEditedAt,
          lastEditedBy: data.lastEditedBy,
        });
        setIsEditingFile(false);
        setActionNotice({
          text: `Assessment file ${selectedIntake.intakeId} updated and saved.`,
          type: "success",
        });
        await loadIntakes();
      } else {
        setActionNotice({ text: data.message || "Failed to save edits.", type: "error" });
      }
    } catch {
      setActionNotice({ text: "Network error while saving edits.", type: "error" });
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteRecord = async (intakeId: string, childName?: string) => {
    const confirmed = window.confirm(
      `Permanently delete assessment file ${intakeId}${childName ? ` (${childName})` : ""} and all associated attachments? This cannot be undone.`
    );
    if (!confirmed) return;

    setActionLoading(`delete:${intakeId}`);
    setActionNotice(null);
    try {
      const res = await fetch("/api/intake/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "delete_record",
          intakeId,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setIntakes((prev) => prev.filter((item) => item.intakeId !== intakeId));
        setSelectedIds((prev) => prev.filter((id) => id !== intakeId));
        if (selectedIntake?.intakeId === intakeId) {
          setSelectedIntake(null);
          setIsEditingFile(false);
        }
        setActionNotice({
          text: `Assessment file ${intakeId} permanently deleted.`,
          type: "success",
        });
      } else {
        setActionNotice({
          text: data.message || "Failed to delete assessment file.",
          type: "error",
        });
      }
    } catch {
      setActionNotice({ text: "Network error while deleting file.", type: "error" });
    } finally {
      setActionLoading(null);
    }
  };

  const handleRevokeToken = async (intakeId: string) => {
    if (!confirm(`Are you sure you want to revoke parent download access for ${intakeId}?`)) return;

    setActionLoading("revoke");
    setActionNotice(null);
    try {
      const res = await fetch("/api/intake/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "revoke_token", intakeId }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setActionNotice({ text: "Parent download access revoked successfully.", type: "success" });
        viewIntakeDetails(intakeId);
        loadIntakes();
      } else {
        setActionNotice({ text: data.message || "Failed to revoke token.", type: "error" });
      }
    } catch {
      setActionNotice({ text: "Error communicating with server.", type: "error" });
    } finally {
      setActionLoading(null);
    }
  };

  const handleRotateToken = async (intakeId: string) => {
    if (!confirm(`Generate a fresh 7-day download link for ${intakeId}?`)) return;

    setActionLoading("rotate");
    setActionNotice(null);
    try {
      const res = await fetch("/api/intake/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "rotate_token", intakeId }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setActionNotice({ text: "New 7-day parent download link generated.", type: "success" });
        viewIntakeDetails(intakeId);
        loadIntakes();
      } else {
        setActionNotice({ text: data.message || "Failed to rotate token.", type: "error" });
      }
    } catch {
      setActionNotice({ text: "Error communicating with server.", type: "error" });
    } finally {
      setActionLoading(null);
    }
  };

  const handleToggleSelect = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAll = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (selectedIds.length === filteredIntakes.length && filteredIntakes.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredIntakes.map((item) => item.intakeId));
    }
  };

  const handleDownloadSingle = (
    id: string,
    format: "pdf" | "docx",
    e?: React.MouseEvent
  ) => {
    if (e) e.stopPropagation();
    const link = document.createElement("a");
    link.href = `/api/intake/download?id=${encodeURIComponent(id)}&format=${format}&download=true`;
    link.setAttribute("download", `${id}-RIDOH-Autism-Intake.${format}`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setActionNotice({
      text: `Downloading ${format.toUpperCase()} packet for ${id}...`,
      type: "success",
    });
  };

  const handleDownloadBatch = async (format: "pdf" | "docx") => {
    const idsToDownload =
      selectedIds.length > 0
        ? selectedIds
        : filteredIntakes.map((i) => i.intakeId);

    if (idsToDownload.length === 0) return;

    setIsDownloadingBatch(true);
    const fmt = format.toUpperCase();

    for (let i = 0; i < idsToDownload.length; i++) {
      const id = idsToDownload[i];
      setBatchProgress({
        current: i + 1,
        total: idsToDownload.length,
        name: id,
        format: fmt,
      });

      const link = document.createElement("a");
      link.href = `/api/intake/download?id=${encodeURIComponent(id)}&format=${format}&download=true`;
      link.setAttribute("download", `${id}-RIDOH-Autism-Intake.${format}`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      if (i < idsToDownload.length - 1) {
        await new Promise((r) => setTimeout(r, 650));
      }
    }

    setTimeout(() => {
      setIsDownloadingBatch(false);
      setBatchProgress(null);
      setActionNotice({
        text: `Initiated download for ${idsToDownload.length} ${fmt} packet(s). Check your downloads folder.`,
        type: "success",
      });
    }, 800);
  };

  // Filter intakes by workflow status + reference, child name, parent name, whatsapp, or submission date
  const filteredIntakes = intakes.filter((item) => {
    const itemStatus = item.workflowStatus || "ASSESSMENT_REPORT_SUBMITTED";
    if (statusFilter !== "ALL" && itemStatus !== statusFilter) return false;

    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;

    const formattedDate = new Date(item.createdAt)
      .toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
      .toLowerCase();

    return (
      item.intakeId.toLowerCase().includes(q) ||
      item.childName.toLowerCase().includes(q) ||
      item.parentName.toLowerCase().includes(q) ||
      item.whatsapp.toLowerCase().includes(q) ||
      item.createdAt.toLowerCase().includes(q) ||
      formattedDate.includes(q)
    );
  });

  // INITIAL LOADING STATE
  if (isAuthenticated === null) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="w-8 h-8 text-emerald-600 animate-spin" />
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest">
            Connecting to RIDOH Clinical Portal...
          </p>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // 1. STAFF LOGIN SCREEN
  // -------------------------------------------------------------
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 via-ridoh-navy to-slate-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
          <div className="inline-flex p-3 bg-white rounded-2xl shadow-xl mb-4">
            <Image
              src="/ridoh-logo.png"
              alt="RIDOH Logo"
              width={54}
              height={54}
              className="object-contain"
            />
          </div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight">
            RIDOH Clinical Staff Portal
          </h2>
          <p className="mt-1 text-xs text-slate-300 font-medium">
            Personalized Autism Care &amp; Clinical Intake Administration
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
          <div className="bg-white py-8 px-6 shadow-2xl rounded-3xl sm:px-10 border border-slate-100">
            <div className="flex items-center gap-2 pb-4 mb-5 border-b border-slate-100 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              <Shield className="w-4 h-4 text-emerald-600" />
              <span>Authorized Personnel Authentication</span>
            </div>

            {loginError && (
              <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900 flex items-start gap-2.5 animate-fadeIn">
                <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                <span>{loginError}</span>
              </div>
            )}

            <div className="grid grid-cols-3 gap-1 mb-5 p-1 rounded-xl bg-slate-100 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => {
                  setLoginMode("personal_token");
                  setLoginError(null);
                }}
                className={`py-2 rounded-lg transition-colors cursor-pointer ${
                  loginMode === "personal_token"
                    ? "bg-white text-ridoh-navy shadow-xs"
                    : "text-slate-600"
                }`}
              >
                Staff Token Code
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginMode("individual");
                  setLoginError(null);
                }}
                className={`py-2 rounded-lg transition-colors cursor-pointer ${
                  loginMode === "individual"
                    ? "bg-white text-ridoh-navy shadow-xs"
                    : "text-slate-600"
                }`}
              >
                Email &amp; Password
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginMode("legacy");
                  setLoginError(null);
                }}
                className={`py-2 rounded-lg transition-colors cursor-pointer ${
                  loginMode === "legacy"
                    ? "bg-white text-ridoh-navy shadow-xs"
                    : "text-slate-600"
                }`}
              >
                Legacy Token
              </button>
            </div>

            {loginMode === "personal_token" ? (
              <form onSubmit={handlePersonalTokenLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Personal Staff Token Code
                  </label>
                  <div className="relative">
                    <input
                      type={showToken ? "text" : "password"}
                      required
                      value={personalTokenCode}
                      onChange={(e) => setPersonalTokenCode(e.target.value)}
                      placeholder="e.g. RIDOH-STF-COORD-2026"
                      className="w-full pl-4 pr-11 py-3 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-mono text-slate-900 placeholder:font-sans placeholder:text-slate-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowToken(!showToken)}
                      className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 transition-colors"
                      title={showToken ? "Hide code" : "Show code"}
                    >
                      {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1.5">
                    Each staff member has a unique revocable token code tied to their individual role.
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={loginLoading}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold text-white bg-ridoh-navy hover:bg-ridoh-navy-light shadow-md transition-all disabled:opacity-60 cursor-pointer"
                >
                  <Lock className="w-4 h-4 text-emerald-400" />
                  <span>{loginLoading ? "Authenticating..." : "Sign In with Staff Token Code"}</span>
                </button>
              </form>
            ) : loginMode === "individual" ? (
              <form onSubmit={handleIndividualLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Staff Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={staffEmail}
                    onChange={(e) => setStaffEmail(e.target.value)}
                    placeholder="coordinator@ridohhealthcare.com.ng"
                    className="w-full px-4 py-3 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    value={staffPassword}
                    onChange={(e) => setStaffPassword(e.target.value)}
                    placeholder="Enter your individual password"
                    className="w-full px-4 py-3 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 text-slate-900"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loginLoading}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold text-white bg-ridoh-navy hover:bg-ridoh-navy-light shadow-md transition-all disabled:opacity-60 cursor-pointer"
                >
                  <Lock className="w-4 h-4 text-emerald-400" />
                  <span>{loginLoading ? "Authenticating..." : "Sign In with Staff Account"}</span>
                </button>
              </form>
            ) : (
            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Staff Access Token / Credential (Transition Only)
                </label>
                <div className="relative">
                  <input
                    type={showToken ? "text" : "password"}
                    required
                    value={authToken}
                    onChange={(e) => setAuthToken(e.target.value)}
                    placeholder="Enter configured staff token"
                    className="w-full pl-4 pr-11 py-3 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-mono text-slate-900 placeholder:font-sans placeholder:text-slate-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowToken(!showToken)}
                    className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 transition-colors"
                    title={showToken ? "Hide secret" : "Show secret"}
                  >
                    {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loginLoading}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold text-white bg-ridoh-navy hover:bg-ridoh-navy-light shadow-md transition-all disabled:opacity-60 cursor-pointer"
              >
                {loginLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Authenticating...</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4 text-emerald-400" />
                    <span>Sign In with Transition Token</span>
                  </>
                )}
              </button>
            </form>
            )}

            <div className="mt-6 pt-5 border-t border-slate-100 text-[11px] text-slate-500 leading-relaxed space-y-2">
              <p className="flex items-center gap-1.5 font-semibold text-slate-700">
                <Shield className="w-3.5 h-3.5 text-emerald-600" />
                <span>Privacy &amp; Data Protection Notice</span>
              </p>
              <p>
                This clinical portal is restricted to authorized RIDOH Naturopathic Healthcare personnel. Access, downloads, and searches are logged for security and privacy governance (formal NDPA compliance review pending).
              </p>
            </div>
          </div>

          <div className="text-center mt-6">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Public Website</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // 2. STAFF DASHBOARD & INTAKE RETRIEVAL VIEW
  // -------------------------------------------------------------
  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 pb-20">
      
      {/* Top Header */}
      <header className="bg-ridoh-navy border-b border-slate-800 text-white sticky top-0 z-30 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white rounded-xl p-1 flex items-center justify-center flex-shrink-0">
              <Image
                src="/ridoh-logo.png"
                alt="RIDOH Logo"
                width={32}
                height={32}
                className="object-contain"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-base tracking-tight text-white">
                  RIDOH Clinical Portal
                </span>
                <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-emerald-600 text-[10px] font-bold uppercase tracking-wider text-white">
                  Staff Access
                </span>
              </div>
              <p className="text-[11px] text-slate-300">
                Premium Personalized Autism Care Intake Administration
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={loadIntakes}
              disabled={loadingIntakes}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/15 text-slate-200 transition-colors cursor-pointer"
              title="Refresh submissions"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingIntakes ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold text-red-200 bg-red-950/60 hover:bg-red-900/80 border border-red-800/40 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* Staff Workspace Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "INTAKES", label: "Clinical Intakes" },
                { id: "JOURNEYS", label: "Customer Journeys" },
                { id: "APPOINTMENTS", label: "Appointments & Booking" },
                { id: "BRIEFS", label: "Clinical Briefs" },
                { id: "FOLLOWUPS", label: "Follow-Up Tasks" },
                { id: "AUTOMATION", label: "Automation Centre" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setPortalTab(t.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  portalTab === t.id
                    ? "bg-ridoh-navy text-white shadow-xs"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 text-[11px] text-slate-600 px-2">
            {actorName && <span className="font-semibold text-ridoh-navy">{actorName}</span>}
            <Link href="/doctor" className="text-emerald-800 hover:underline font-bold">
              Doctor&apos;s Portal →
            </Link>
          </div>
        </div>

        {(portalTab === "APPOINTMENTS" || portalTab === "BRIEFS" || portalTab === "FOLLOWUPS") && (
          <StaffCrmWorkspace
            section={portalTab}
            actorRole={actorRole}
            authMode={authMode}
          />
        )}

        {(portalTab === "JOURNEYS" || portalTab === "AUTOMATION") && (
          <ManagementAutomationCentre
            activeSection={portalTab}
            actorRole={actorRole}
          />
        )}

        {portalTab === "INTAKES" && (
        <>
        {/* Metric Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                Total Submissions
              </span>
              <span className="text-2xl font-extrabold text-ridoh-navy mt-1 block">
                {intakes.length}
              </span>
            </div>
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <FileText className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                Active Programmes
              </span>
              <span className="text-sm font-bold text-slate-900 mt-1 block">
                Autism, Core Holistic &amp; CP
              </span>
              <span className="text-[11px] font-semibold text-emerald-700 block">
                3-Month &amp; 3-Phase Protocols
              </span>
            </div>
            <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
              <Clock className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                Authoritative Storage
              </span>
              <span
                className={`text-sm font-bold mt-1 flex items-center gap-1 ${
                  storageBackend.mode === "isolated-local"
                    ? "text-amber-700"
                    : "text-emerald-700"
                }`}
              >
                <CheckCircle className="w-4 h-4 shrink-0" />
                {storageBackend.label}
              </span>
              <span className="text-[11px] text-slate-500 block">
                {storageBackend.detail}
              </span>
            </div>
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                storageBackend.mode === "isolated-local"
                  ? "bg-amber-50 text-amber-700"
                  : "bg-emerald-50 text-emerald-700"
              }`}
            >
              <Shield className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                Access Controls
              </span>
              <span className="text-sm font-bold text-slate-800 mt-1 block">
                RBAC &amp; Audit Logged
              </span>
              <span className="text-[11px] text-slate-500 block">
                15-Min Ticket Downloads · Formal NDPA Review Pending
              </span>
            </div>
            <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
              <Lock className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Assessment Status Overview & Filter Strip */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-ridoh-navy flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-emerald-700" />
              Assessment Status Overview
            </span>
            <span className="text-[11px] text-slate-500">
              Click a status to filter · Change any assessment status inline below
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setStatusFilter("ALL")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                statusFilter === "ALL"
                  ? "bg-ridoh-navy text-white border-ridoh-navy"
                  : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
              }`}
            >
              All ({intakes.length})
            </button>
            {ASSESSMENT_STATUS_OPTIONS.map((opt) => {
              const count = intakes.filter(
                (i) => (i.workflowStatus || "ASSESSMENT_REPORT_SUBMITTED") === opt.value
              ).length;
              const active = statusFilter === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setStatusFilter(opt.value)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    active
                      ? "bg-ridoh-navy text-white border-ridoh-navy"
                      : `${opt.badgeClass} hover:opacity-85`
                  }`}
                >
                  {opt.label} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Search & Actions Bar */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="relative w-full md:w-96">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by ref (RID-AUT-...), name, phone, or date..."
              className="w-full pl-10 pr-9 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 text-slate-900 placeholder:text-slate-400"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end text-xs text-slate-500 flex-wrap">
            <span>
              Showing <strong className="text-slate-900">{filteredIntakes.length}</strong> of{" "}
              <strong className="text-slate-900">{intakes.length}</strong> submissions
            </span>

            {filteredIntakes.length > 0 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-colors cursor-pointer"
                >
                  <CheckSquare className="w-3.5 h-3.5 text-slate-600" />
                  <span>
                    {selectedIds.length === filteredIntakes.length
                      ? "Deselect All"
                      : "Select All"}
                  </span>
                </button>

                {selectedIds.length === 0 && (
                  <button
                    type="button"
                    onClick={() => handleDownloadBatch("pdf")}
                    disabled={isDownloadingBatch}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold text-white bg-ridoh-navy hover:bg-ridoh-navy-light shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-300" />
                    <span>Download All PDFs ({filteredIntakes.length})</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Batch Selection Action Bar */}
        {selectedIds.length > 0 && (
          <div className="bg-emerald-950 text-white p-4 rounded-2xl shadow-lg border border-emerald-800 flex flex-col sm:flex-row items-center justify-between gap-3 animate-fadeIn">
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-emerald-500 text-slate-950 font-extrabold text-xs">
                {selectedIds.length}
              </span>
              <div>
                <p className="text-xs font-bold text-white">
                  {selectedIds.length === 1
                    ? "1 submission selected"
                    : `${selectedIds.length} submissions selected`}
                </p>
                <p className="text-[11px] text-emerald-300">
                  Ready to download completed patient intake documents
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end flex-wrap">
              <button
                type="button"
                onClick={() => handleDownloadBatch("pdf")}
                disabled={isDownloadingBatch}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-sm transition-all cursor-pointer disabled:opacity-50"
              >
                <FileText className="w-4 h-4 text-emerald-950" />
                <span>
                  {isDownloadingBatch
                    ? "Downloading..."
                    : `Download ${selectedIds.length} Selected PDF${selectedIds.length > 1 ? "s" : ""}`}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleDownloadBatch("docx")}
                disabled={isDownloadingBatch}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-all cursor-pointer disabled:opacity-50"
              >
                <Download className="w-4 h-4 text-emerald-300" />
                <span>Download Selected Word (.DOCX)</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Clear Selection</span>
              </button>
            </div>
          </div>
        )}

        {/* Batch Downloading Progress Banner */}
        {batchProgress && (
          <div className="bg-ridoh-navy text-white px-5 py-3 rounded-2xl text-xs flex items-center justify-between shadow-md border border-slate-700 animate-fadeIn">
            <div className="flex items-center gap-3">
              <RefreshCw className="w-4 h-4 animate-spin text-emerald-400" />
              <span>
                Downloading <strong>{batchProgress.format}</strong> for submission{" "}
                <strong>{batchProgress.current}</strong> of <strong>{batchProgress.total}</strong> (
                <span className="font-mono text-emerald-300">{batchProgress.name}</span>)...
              </span>
            </div>
            <span className="text-xs text-emerald-300 font-mono font-bold">
              {Math.round((batchProgress.current / batchProgress.total) * 100)}%
            </span>
          </div>
        )}

        {/* Applications Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                  <th className="py-3.5 px-3 text-center w-10">
                    <button
                      type="button"
                      onClick={handleSelectAll}
                      className="text-slate-400 hover:text-slate-600 focus:outline-hidden"
                      title={
                        selectedIds.length === filteredIntakes.length && filteredIntakes.length > 0
                          ? "Deselect all"
                          : "Select all"
                      }
                    >
                      {selectedIds.length === filteredIntakes.length && filteredIntakes.length > 0 ? (
                        <CheckSquare className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>
                  </th>
                  <th className="py-3.5 px-4">Reference</th>
                  <th className="py-3.5 px-4">Child&apos;s Name</th>
                  <th className="py-3.5 px-4">Assessment Status</th>
                  <th className="py-3.5 px-4">Parent / Guardian</th>
                  <th className="py-3.5 px-4">WhatsApp Contact</th>
                  <th className="py-3.5 px-4">Programme</th>
                  <th className="py-3.5 px-4">Submitted Date</th>
                  <th className="py-3.5 px-4 text-center">Download Packet</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loadingIntakes ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-slate-400">
                      <div className="inline-flex items-center gap-2">
                        <RefreshCw className="w-4 h-4 animate-spin text-emerald-600" />
                        <span>Loading clinical intake records...</span>
                      </div>
                    </td>
                  </tr>
                ) : filteredIntakes.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-slate-500">
                      {searchQuery ? (
                        <div>
                          <p className="font-semibold text-slate-700">No matching intake records found.</p>
                          <p className="text-xs text-slate-400 mt-1">Try searching by a different name or reference ID.</p>
                        </div>
                      ) : (
                        <div>
                          <p className="font-semibold text-slate-700">No clinical intake records in storage yet.</p>
                          <p className="text-xs text-slate-400 mt-1">Submitted forms will automatically appear here.</p>
                        </div>
                      )}
                    </td>
                  </tr>
                ) : (
                  filteredIntakes.map((intake) => {
                    const isSelected = selectedIds.includes(intake.intakeId);

                    return (
                      <tr
                        key={intake.intakeId}
                        className={`transition-colors group cursor-pointer ${
                          isSelected ? "bg-emerald-50/70" : "hover:bg-slate-50/80"
                        }`}
                        onClick={() => viewIntakeDetails(intake.intakeId)}
                      >
                        {/* Checkbox */}
                        <td
                          className="py-4 px-3 text-center"
                          onClick={(e) => handleToggleSelect(intake.intakeId, e)}
                        >
                          <button
                            type="button"
                            className="text-slate-400 hover:text-emerald-700 focus:outline-hidden"
                          >
                            {isSelected ? (
                              <CheckSquare className="w-4 h-4 text-emerald-600" />
                            ) : (
                              <Square className="w-4 h-4" />
                            )}
                          </button>
                        </td>

                        {/* Reference */}
                        <td className="py-4 px-4 font-mono font-bold text-ridoh-navy whitespace-nowrap">
                          {intake.intakeId}
                        </td>

                        {/* Child Name & Age */}
                        <td className="py-4 px-4 whitespace-nowrap">
                          <span className="font-semibold text-slate-900 block">
                            {intake.childName}
                          </span>
                          {intake.childAge && intake.childAge !== "N/A" && (
                            <span className="text-[11px] text-slate-400 block">
                              Age: {intake.childAge}
                            </span>
                          )}
                        </td>

                        {/* Inline Assessment Status Selector (Column 3 — always visible) */}
                        <td
                          className="py-4 px-4 whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <select
                            aria-label={`Assessment status for ${intake.intakeId}`}
                            value={intake.workflowStatus || "ASSESSMENT_REPORT_SUBMITTED"}
                            disabled={updatingStatusId === intake.intakeId}
                            onChange={(e) =>
                              handleUpdateStatus(
                                intake.intakeId,
                                e.target.value as AssessmentWorkflowStatus,
                                intake.workflowStatusNote
                              )
                            }
                            className={`text-[11px] font-bold px-2.5 py-1.5 rounded-lg border cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-emerald-500 ${
                              getStatusMeta(intake.workflowStatus).badgeClass
                            }`}
                          >
                            {ASSESSMENT_STATUS_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value} className="bg-white text-slate-900">
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </td>

                        {/* Parent Name */}
                        <td className="py-4 px-4 text-slate-700 whitespace-nowrap">
                          {intake.parentName}
                        </td>

                        {/* WhatsApp Contact */}
                        <td className="py-4 px-4 whitespace-nowrap">
                          <a
                            href={`https://wa.me/${intake.whatsapp.replace(/[^0-9]/g, "")}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 font-mono font-medium text-emerald-700 hover:text-emerald-800 hover:underline"
                            title="Open WhatsApp chat"
                          >
                            <Phone className="w-3.5 h-3.5 text-emerald-600" />
                            <span>{intake.whatsapp}</span>
                          </a>
                        </td>

                        {/* Programme */}
                        <td className="py-4 px-4 whitespace-nowrap">
                          {intake.selectedProgram === "Core Holistic Program" ? (
                            <span className="inline-block px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-800 font-semibold text-[10px] border border-purple-200">
                              Core Holistic (3-Phase)
                            </span>
                          ) : intake.selectedProgram === "Cerebral Palsy (CP) Care Program" ? (
                            <span className="inline-block px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 font-semibold text-[10px] border border-teal-200">
                              Cerebral Palsy (CP)
                            </span>
                          ) : (
                            <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 font-semibold text-[10px] border border-emerald-200">
                              Autism Care (3 Mo)
                            </span>
                          )}
                        </td>

                        {/* Submitted Date */}
                        <td className="py-4 px-4 text-slate-500 whitespace-nowrap">
                          {new Date(intake.createdAt).toLocaleDateString("en-GB", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>

                        {/* Direct One-Click Downloads for each patient */}
                        <td className="py-4 px-4 text-center whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={(e) => handleDownloadSingle(intake.intakeId, "pdf", e)}
                              title={`Generate and download lightweight clinical PDF for ${intake.intakeId}`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 shadow-xs transition-all cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5 text-emerald-200" />
                              <span>Download PDF</span>
                            </button>

                            <button
                              type="button"
                              onClick={(e) => handleDownloadSingle(intake.intakeId, "docx", e)}
                              title={`Download editable Word (.DOCX) packet for ${intake.intakeId}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-ridoh-navy bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-all cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5 text-slate-600" />
                              <span>Word</span>
                            </button>

                            {intake.attachmentsCount && intake.attachmentsCount > 0 ? (
                              <span
                                title={`${intake.attachmentsCount} clinical attachment(s) uploaded`}
                                className="inline-flex items-center gap-0.5 px-1.5 py-1 rounded-md text-[10px] font-semibold text-slate-600 bg-slate-100 border border-slate-200"
                              >
                                <Paperclip className="w-3 h-3 text-slate-500" />
                                <span>{intake.attachmentsCount}</span>
                              </span>
                            ) : null}
                          </div>
                        </td>

                        {/* Actions */}
                        <td
                          className="py-4 px-4 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => viewIntakeDetails(intake.intakeId, false)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-ridoh-navy bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 border border-slate-200 transition-colors cursor-pointer"
                            >
                              <span>Review</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              title={`Edit ${intake.intakeId}`}
                              onClick={() => viewIntakeDetails(intake.intakeId, true)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              title={`Delete ${intake.intakeId}`}
                              disabled={actionLoading === `delete:${intake.intakeId}`}
                              onClick={() => handleDeleteRecord(intake.intakeId, intake.childName)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
        </>
        )}

      </main>

      {/* ------------------------------------------------------------- */}
      {/* 3. CLINICAL SUBMISSION DETAIL MODAL                           */}
      {/* ------------------------------------------------------------- */}
      {selectedIntake && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8 max-h-[90vh] flex flex-col">
            
            {/* Modal Header */}
            <div className="p-6 bg-ridoh-navy text-white flex items-center justify-between border-b border-slate-800">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                    {selectedIntake.intakeId}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-200 border border-purple-400/30 text-[10px] font-bold">
                    {selectedIntake.data.selectedProgram || "Premium Personalized Autism Care Program"}
                  </span>
                  <span className="text-xs text-slate-300">
                    Submitted: {new Date(selectedIntake.createdAt).toLocaleString("en-GB")}
                  </span>
                </div>
                <h3 className="text-xl font-extrabold text-white mt-1">
                  {selectedIntake.data.childFullName || "Child Record"}
                </h3>
                <p className="text-xs text-slate-300">
                  Parent / Guardian: <strong className="text-white">{selectedIntake.data.parentFullName}</strong> • WhatsApp:{" "}
                  <strong className="text-emerald-300">{selectedIntake.data.whatsappNumber}</strong>
                </p>
              </div>

              <button
                onClick={() => setSelectedIntake(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Document Download Action Strip */}
            <div className="bg-emerald-50/70 p-4 border-b border-emerald-100 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-emerald-950 font-semibold flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                <span>Generated Documents Ready (Protected Staff Downloads):</span>
              </div>

              <div className="flex items-center gap-2.5">
                {selectedIntake.downloads.pdf && (
                  <a
                    href={selectedIntake.downloads.pdf}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-ridoh-navy hover:bg-ridoh-navy-light shadow-xs transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5 text-emerald-300" />
                    <span>Download PDF</span>
                  </a>
                )}

                {selectedIntake.downloads.docx && (
                  <a
                    href={selectedIntake.downloads.docx}
                    download
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-emerald-950 bg-white hover:bg-emerald-100 border border-emerald-300 shadow-xs transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-800" />
                    <span>Download Word (.DOCX)</span>
                  </a>
                )}
              </div>
            </div>

            {actionNotice && (
              <div
                className={`p-3 text-xs flex items-center gap-2 ${
                  actionNotice.type === "success"
                    ? "bg-emerald-100 text-emerald-900 border-b border-emerald-200"
                    : "bg-red-100 text-red-900 border-b border-red-200"
                }`}
              >
                {actionNotice.type === "success" ? (
                  <CheckCircle className="w-4 h-4 text-emerald-700" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-700" />
                )}
                <span>{actionNotice.text}</span>
              </div>
            )}

            {/* Modal Body: Complete 11 Sections Viewer */}
            <div className="p-6 overflow-y-auto space-y-6 text-xs text-slate-800 flex-1">

              {/* ASSESSMENT STATUS, EDIT & DELETE CONTROLS */}
              <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-extrabold text-xs uppercase tracking-wider text-ridoh-navy flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Assessment Status &amp; File Controls</span>
                  </h4>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (!isEditingFile) {
                          populateEditForm(selectedIntake.data);
                        }
                        setIsEditingFile(!isEditingFile);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-blue-800 bg-white hover:bg-blue-100 border border-blue-300 transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>{isEditingFile ? "Cancel Edit" : "Edit File"}</span>
                    </button>
                    <button
                      type="button"
                      disabled={actionLoading === `delete:${selectedIntake.intakeId}`}
                      onClick={() =>
                        handleDeleteRecord(
                          selectedIntake.intakeId,
                          selectedIntake.data.childFullName
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>
                        {actionLoading === `delete:${selectedIntake.intakeId}`
                          ? "Deleting..."
                          : "Delete File"}
                      </span>
                    </button>
                  </div>
                </div>

                {/* One-Click Quick Status Buttons */}
                <div className="space-y-1.5">
                  <span className="block text-[11px] font-bold text-slate-700">
                    Quick Update Status (1-Click):
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {ASSESSMENT_STATUS_OPTIONS.map((opt) => {
                      const isCurrent =
                        (selectedIntake.workflowStatus || "ASSESSMENT_REPORT_SUBMITTED") ===
                        opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          disabled={updatingStatusId === selectedIntake.intakeId}
                          onClick={() => {
                            setModalStatus(opt.value);
                            handleUpdateStatus(selectedIntake.intakeId, opt.value, modalStatusNote);
                          }}
                          className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer disabled:opacity-50 ${
                            isCurrent
                              ? "bg-ridoh-navy text-white border-ridoh-navy shadow-xs"
                              : `${opt.badgeClass} hover:opacity-85`
                          }`}
                        >
                          {isCurrent ? `✓ ${opt.label}` : opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Status Selector + Optional Note */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Current Assessment Status
                    </label>
                    <select
                      value={modalStatus}
                      onChange={(e) => setModalStatus(e.target.value as AssessmentWorkflowStatus)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                    >
                      {ASSESSMENT_STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Status Note (optional)
                    </label>
                    <input
                      type="text"
                      value={modalStatusNote}
                      onChange={(e) => setModalStatusNote(e.target.value)}
                      placeholder="e.g., Protocol sent via WhatsApp on Mon..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <button
                      type="button"
                      disabled={updatingStatusId === selectedIntake.intakeId}
                      onClick={() =>
                        handleUpdateStatus(selectedIntake.intakeId, modalStatus, modalStatusNote)
                      }
                      className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>
                        {updatingStatusId === selectedIntake.intakeId
                          ? "Saving Status..."
                          : "Save Status"}
                      </span>
                    </button>
                  </div>
                </div>

                {selectedIntake.workflowStatusUpdatedAt && (
                  <p className="text-[11px] text-slate-600">
                    Last status update:{" "}
                    <strong>{getStatusMeta(selectedIntake.workflowStatus).label}</strong> by{" "}
                    <strong>{selectedIntake.workflowStatusUpdatedBy || "Staff"}</strong> on{" "}
                    {new Date(selectedIntake.workflowStatusUpdatedAt).toLocaleString("en-GB", {
                      timeZone: "Africa/Lagos",
                    })}{" "}
                    WAT
                  </p>
                )}

                {selectedIntake.workflowStatusHistory &&
                  selectedIntake.workflowStatusHistory.length > 0 && (
                    <div className="pt-2 border-t border-blue-200/70 space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Status History
                      </span>
                      <div className="max-h-24 overflow-y-auto space-y-1">
                        {[...selectedIntake.workflowStatusHistory].reverse().map((h, idx) => (
                          <div
                            key={idx}
                            className="text-[11px] text-slate-700 flex flex-wrap items-center justify-between gap-2 bg-white/80 px-2.5 py-1 rounded-lg border border-blue-100"
                          >
                            <span>
                              <strong>{getStatusMeta(h.status).label}</strong>
                              {h.note ? ` — ${h.note}` : ""} ({h.updatedBy})
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {new Date(h.updatedAt).toLocaleString("en-GB", {
                                timeZone: "Africa/Lagos",
                              })}{" "}
                              WAT
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                {/* Inline Edit Form (when Edit File is active) */}
                {isEditingFile && (
                  <div className="pt-3 mt-2 border-t border-blue-200 space-y-3 bg-white p-4 rounded-xl border">
                    <h5 className="font-extrabold text-xs text-ridoh-navy uppercase tracking-wider">
                      Edit Assessment File Fields
                    </h5>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="space-y-1">
                        <span className="font-bold text-[11px] text-slate-600 block">
                          Child / Patient Full Name
                        </span>
                        <input
                          value={editForm.childFullName || ""}
                          onChange={(e) =>
                            setEditForm({ ...editForm, childFullName: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="font-bold text-[11px] text-slate-600 block">
                          Age
                        </span>
                        <input
                          value={editForm.currentAge || ""}
                          onChange={(e) =>
                            setEditForm({ ...editForm, currentAge: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="font-bold text-[11px] text-slate-600 block">
                          Parent / Guardian Name
                        </span>
                        <input
                          value={editForm.parentFullName || ""}
                          onChange={(e) =>
                            setEditForm({ ...editForm, parentFullName: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="font-bold text-[11px] text-slate-600 block">
                          Relationship
                        </span>
                        <input
                          value={editForm.relationshipToChild || ""}
                          onChange={(e) =>
                            setEditForm({ ...editForm, relationshipToChild: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="font-bold text-[11px] text-slate-600 block">
                          WhatsApp Number
                        </span>
                        <input
                          value={editForm.whatsappNumber || ""}
                          onChange={(e) =>
                            setEditForm({ ...editForm, whatsappNumber: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="font-bold text-[11px] text-slate-600 block">
                          Email Address
                        </span>
                        <input
                          value={editForm.emailAddress || ""}
                          onChange={(e) =>
                            setEditForm({ ...editForm, emailAddress: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="font-bold text-[11px] text-slate-600 block">
                          Programme
                        </span>
                        <select
                          value={editForm.selectedProgram || "Premium Personalized Autism Care Program"}
                          onChange={(e) =>
                            setEditForm({ ...editForm, selectedProgram: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                        >
                          <option value="Premium Personalized Autism Care Program">
                            Premium Personalized Autism Care Program
                          </option>
                          <option value="Core Holistic Program">Core Holistic Program</option>
                          <option value="Cerebral Palsy (CP) Care Program">
                            Cerebral Palsy (CP) Care Program
                          </option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="font-bold text-[11px] text-slate-600 block">
                          Preferred Consultation
                        </span>
                        <input
                          value={editForm.preferredConsultation || ""}
                          onChange={(e) =>
                            setEditForm({ ...editForm, preferredConsultation: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                        />
                      </label>
                      <label className="space-y-1 sm:col-span-2">
                        <span className="font-bold text-[11px] text-slate-600 block">
                          Current Medications / Supplements
                        </span>
                        <textarea
                          rows={2}
                          value={editForm.currentMedications || ""}
                          onChange={(e) =>
                            setEditForm({ ...editForm, currentMedications: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                        />
                      </label>
                      <label className="space-y-1 sm:col-span-2">
                        <span className="font-bold text-[11px] text-slate-600 block">
                          Allergies / Sensitivities
                        </span>
                        <textarea
                          rows={2}
                          value={editForm.allergies || ""}
                          onChange={(e) =>
                            setEditForm({ ...editForm, allergies: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                        />
                      </label>
                      <label className="space-y-1 sm:col-span-2">
                        <span className="font-bold text-[11px] text-slate-600 block">
                          3-Month Care Goals / Notes
                        </span>
                        <textarea
                          rows={2}
                          value={editForm.goals3Months || ""}
                          onChange={(e) =>
                            setEditForm({ ...editForm, goals3Months: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                        />
                      </label>
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setIsEditingFile(false)}
                        className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={actionLoading === "edit"}
                        onClick={handleSaveEdit}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-ridoh-navy hover:bg-slate-800 cursor-pointer disabled:opacity-50"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{actionLoading === "edit" ? "Saving..." : "Save File Changes"}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
              
              {/* SECTION 1 */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                <h4 className="font-bold text-sm text-ridoh-navy border-b border-slate-200 pb-2">
                  Section 1: Parent / Guardian Information
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <span className="text-slate-500 block">Full Name:</span>
                    <span className="font-semibold text-slate-900">{selectedIntake.data.parentFullName || "N/A"}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Relationship to Child:</span>
                    <span className="font-semibold text-slate-900">{selectedIntake.data.relationshipToChild || "N/A"}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">WhatsApp Number:</span>
                    <span className="font-mono font-semibold text-slate-900">{selectedIntake.data.whatsappNumber || "N/A"}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Alternative Phone:</span>
                    <span className="font-mono text-slate-900">{selectedIntake.data.altPhoneNumber || "N/A"}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Email Address:</span>
                    <span className="text-slate-900">{selectedIntake.data.emailAddress || "N/A"}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Country of Residence:</span>
                    <span className="text-slate-900">{selectedIntake.data.countryOfResidence || "N/A"}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">State / City:</span>
                    <span className="text-slate-900">{selectedIntake.data.stateCity || "N/A"}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Preferred Consultation Format:</span>
                    <span className="font-semibold text-emerald-800">{selectedIntake.data.preferredConsultation || "N/A"}</span>
                  </div>
                </div>
              </div>

              {/* SECTION 2 */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                <h4 className="font-bold text-sm text-ridoh-navy border-b border-slate-200 pb-2">
                  Section 2: Child&apos;s Information
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <span className="text-slate-500 block">Child&apos;s Full Name:</span>
                    <span className="font-semibold text-slate-900">{selectedIntake.data.childFullName || "N/A"}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Date of Birth:</span>
                    <span className="font-semibold text-slate-900">{selectedIntake.data.dateOfBirth || "N/A"}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Current Age:</span>
                    <span className="font-semibold text-slate-900">{selectedIntake.data.currentAge || "N/A"}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Sex:</span>
                    <span className="text-slate-900">{selectedIntake.data.sex || "N/A"}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Primary Caregiver:</span>
                    <span className="text-slate-900">{selectedIntake.data.primaryCaregiver || "N/A"}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">School Setting:</span>
                    <span className="text-slate-900">{selectedIntake.data.attendsSchool || "N/A"}</span>
                  </div>
                </div>
              </div>

              {/* SECTION 3 */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                <h4 className="font-bold text-sm text-ridoh-navy border-b border-slate-200 pb-2">
                  Section 3: Diagnosis &amp; Developmental History
                </h4>
                <div className="space-y-2">
                  <div>
                    <span className="text-slate-500 block">Formal Autism Diagnosis:</span>
                    <span className="font-semibold text-slate-900">{selectedIntake.data.autismDiagnosis || "N/A"}</span>
                    {selectedIntake.data.diagnosingProfessional && (
                      <p className="text-slate-600 mt-0.5">Diagnosed by: {selectedIntake.data.diagnosingProfessional}</p>
                    )}
                  </div>
                  <div>
                    <span className="text-slate-500 block">First Concerns Noticed:</span>
                    <span className="text-slate-900">{selectedIntake.data.ageFirstNoticedDifferences || "N/A"}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Previously Meeting Milestones:</span>
                    <span className="text-slate-900">{selectedIntake.data.previouslyMeetingMilestones || "N/A"}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Developmental Regression / Lost Skills:</span>
                    <span className="text-slate-900">{selectedIntake.data.lostSkills || "N/A"}</span>
                    {selectedIntake.data.lostSkillsExplanation && (
                      <p className="p-2.5 rounded-lg bg-white border border-slate-200 text-slate-700 mt-1">
                        {selectedIntake.data.lostSkillsExplanation}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* SECTION 4 */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                <h4 className="font-bold text-sm text-ridoh-navy border-b border-slate-200 pb-2">
                  Section 4: Current Developmental Profile
                </h4>
                <div className="space-y-2.5">
                  <div>
                    <span className="text-slate-500 block font-semibold mb-1">Speech &amp; Communication Patterns:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {(selectedIntake.data.speechPatterns || []).map((item, i) => (
                        <span key={i} className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-900 text-[11px] font-medium">
                          {item}
                        </span>
                      ))}
                    </div>
                    {selectedIntake.data.speechDetails && (
                      <p className="p-2.5 rounded-lg bg-white border border-slate-200 text-slate-700 mt-1">
                        {selectedIntake.data.speechDetails}
                      </p>
                    )}
                  </div>
                  <div>
                    <span className="text-slate-500 block font-semibold mb-1">Social Patterns:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {(selectedIntake.data.socialPatterns || []).map((item, i) => (
                        <span key={i} className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-900 text-[11px] font-medium">
                          {item}
                        </span>
                      ))}
                    </div>
                    {selectedIntake.data.socialDetails && (
                      <p className="p-2.5 rounded-lg bg-white border border-slate-200 text-slate-700 mt-1">
                        {selectedIntake.data.socialDetails}
                      </p>
                    )}
                  </div>
                  <div>
                    <span className="text-slate-500 block font-semibold mb-1">Behaviour &amp; Sensory Patterns:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {(selectedIntake.data.behaviourPatterns || []).map((item, i) => (
                        <span key={i} className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[11px] font-medium">
                          {item}
                        </span>
                      ))}
                    </div>
                    {selectedIntake.data.behaviourDetails && (
                      <p className="p-2.5 rounded-lg bg-white border border-slate-200 text-slate-700 mt-1">
                        {selectedIntake.data.behaviourDetails}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* SECTION 5 */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                <h4 className="font-bold text-sm text-ridoh-navy border-b border-slate-200 pb-2">
                  Section 5: Medical History &amp; Current Health
                </h4>
                <div className="space-y-2">
                  <div>
                    <span className="text-slate-500 block font-semibold mb-1">Medical Conditions:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {(selectedIntake.data.medicalConditions || []).map((item, i) => (
                        <span key={i} className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-900 text-[11px] font-medium">
                          {item}
                        </span>
                      ))}
                    </div>
                    {selectedIntake.data.medicalDetails && (
                      <p className="p-2.5 rounded-lg bg-white border border-slate-200 text-slate-700 mt-1">
                        {selectedIntake.data.medicalDetails}
                      </p>
                    )}
                  </div>
                  <div>
                    <span className="text-slate-500 block">Current Medications &amp; Supplements:</span>
                    <p className="p-2.5 rounded-lg bg-white border border-slate-200 text-slate-700 mt-1">
                      Medications: {selectedIntake.data.currentMedications || "None reported"} | Supplements: {selectedIntake.data.currentSupplements || "None reported"}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Allergies &amp; Food Intolerances:</span>
                    <p className="p-2.5 rounded-lg bg-white border border-slate-200 text-slate-700 mt-1">
                      {selectedIntake.data.knownAllergies || "None reported"}
                    </p>
                  </div>
                </div>
              </div>

              {/* SECTION 8: PARENT'S PRIORITIES & GOALS */}
              <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/80 space-y-3">
                <h4 className="font-bold text-sm text-emerald-950 border-b border-emerald-200 pb-2">
                  Section 8: Parent&apos;s Priorities &amp; Goals (3-Month Care Plan)
                </h4>
                <div className="space-y-2">
                  <div>
                    <span className="text-slate-600 font-semibold block">3-Month Program Goals:</span>
                    <p className="p-2.5 rounded-lg bg-white border border-emerald-200 text-slate-800 mt-1 whitespace-pre-wrap font-medium">
                      {selectedIntake.data.threeMonthGoals || "N/A"}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-600 block">Greatest Concern:</span>
                    <p className="p-2.5 rounded-lg bg-white border border-emerald-200 text-slate-800 mt-1">
                      {selectedIntake.data.greatestConcern || "N/A"}
                    </p>
                  </div>
                </div>
              </div>

              {/* SECTION 10: ATTACHMENTS */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                <h4 className="font-bold text-sm text-ridoh-navy border-b border-slate-200 pb-2 flex items-center justify-between">
                  <span>Section 10: Supporting Documents &amp; Uploads</span>
                  <span className="text-xs font-normal text-slate-500">
                    {selectedIntake.downloads.attachments.length} attached file(s)
                  </span>
                </h4>

                {selectedIntake.downloads.attachments.length === 0 ? (
                  <p className="text-xs text-slate-500 italic py-2">
                    No files were uploaded with this online submission.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {selectedIntake.downloads.attachments.map((att, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-white rounded-xl border border-slate-200 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2 text-xs truncate">
                          <Paperclip className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                          <span className="font-medium text-slate-900 truncate">{att.name}</span>
                          <span className="text-[11px] text-slate-400">({Math.round(att.size / 1024)} KB)</span>
                        </div>
                        <a
                          href={att.url}
                          download
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 transition-colors flex-shrink-0"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download</span>
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* CEREBRAL PALSY (CP) CLINICAL DETAILS */}
              {selectedIntake.data.selectedProgram === "Cerebral Palsy (CP) Care Program" && (
                <div className="p-4 rounded-2xl bg-teal-50/60 border border-teal-200/80 space-y-3 text-xs">
                  <h4 className="font-bold text-sm text-ridoh-navy border-b border-teal-200 pb-2">
                    Cerebral Palsy (CP) Assessment Summary
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <span className="font-bold text-slate-600 block">CP Diagnosis Status:</span>
                      <span className="text-slate-900">{selectedIntake.data.cpDiagnosisStatus || "Not specified"}</span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-600 block">Vaccination / Immunization Status:</span>
                      <span className="text-slate-900">{selectedIntake.data.vaccinationStatus || "Not specified"}</span>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="font-bold text-slate-600 block">Diagnosis Details:</span>
                      <span className="text-slate-900">{selectedIntake.data.cpDiagnosisDetails || "Not provided"}</span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-600 block">Birth &amp; Early Infancy History:</span>
                      <span className="text-slate-900">
                        {(selectedIntake.data.cpBirthHistory || []).join(", ") || "None ticked"}
                        {selectedIntake.data.cpBirthHistoryNotes ? ` — ${selectedIntake.data.cpBirthHistoryNotes}` : ""}
                      </span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-600 block">Vaccination Notes:</span>
                      <span className="text-slate-900">{selectedIntake.data.vaccinationNotes || "None"}</span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-600 block">Independent Movement Skills:</span>
                      <span className="text-slate-900">
                        {(selectedIntake.data.cpIndependentSkills || []).join(", ") || "None ticked"}
                      </span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-600 block">Communication Methods:</span>
                      <span className="text-slate-900">
                        {(selectedIntake.data.cpCommunicationMethods || []).join(", ") || "None ticked"}
                      </span>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="font-bold text-slate-600 block">Equipment / Help Needed:</span>
                      <span className="text-slate-900">{selectedIntake.data.cpEquipmentNeeded || "Not provided"}</span>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="font-bold text-slate-600 block">Stiffness, Spasms, Pain or Skill Loss:</span>
                      <span className="text-slate-900">{selectedIntake.data.cpStiffnessSpasmsPain || "Not provided"}</span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-600 block">Feeding / Drinking Methods:</span>
                      <span className="text-slate-900">
                        {(selectedIntake.data.cpFeedingMethods || []).join(", ") || "None ticked"}
                      </span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-600 block">Health Concerns:</span>
                      <span className="text-slate-900">
                        {(selectedIntake.data.cpHealthConcerns || []).join(", ") || "None ticked"}
                      </span>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="font-bold text-slate-600 block">Seizure History:</span>
                      <span className="text-slate-900">{selectedIntake.data.cpSeizureDetails || "Not provided"}</span>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="font-bold text-slate-600 block">Hospital Stays / Operations / Kidney or Liver:</span>
                      <span className="text-slate-900">{selectedIntake.data.cpHospitalHistory || "Not provided"}</span>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="font-bold text-slate-600 block">Current Care &amp; Therapies:</span>
                      <span className="text-slate-900">{selectedIntake.data.cpCurrentCare || "Not provided"}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION 11 (CORE HOLISTIC PROGRAM INFORMATION) */}
              {selectedIntake.data.selectedProgram === "Core Holistic Program" && (
                <div className="p-4 rounded-2xl bg-purple-50/60 border border-purple-200/80 space-y-3">
                  <h4 className="font-bold text-sm text-ridoh-navy border-b border-purple-200 pb-2">
                    Section 11: Core Holistic Program Information (Three-Phase Package)
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      selectedIntake.data.coreHolisticComponents &&
                      selectedIntake.data.coreHolisticComponents.length > 0
                        ? selectedIntake.data.coreHolisticComponents
                        : [
                            "Assessment & initial support",
                            "Personalized ongoing support",
                            "Review & maintenance",
                            "RIDOH three-phase herbal package",
                            "Nutrition guidance",
                            "Scheduled reviews",
                          ]
                    ).map((comp, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 bg-white border border-purple-200 rounded-lg text-[11px] font-medium text-purple-900"
                      >
                        ✓ {comp}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* SECTION 11 (PREMIUM) OR SECTION 12 (CORE HOLISTIC): CONFIRMATION & SIGNATURE */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                <h4 className="font-bold text-sm text-ridoh-navy border-b border-slate-200 pb-2">
                  {selectedIntake.data.selectedProgram === "Core Holistic Program"
                    ? "Section 12: Parent / Guardian Acknowledgement & Signature"
                    : "Section 11: Acknowledgement & Typed Signature"}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <span className="text-slate-500 block">Typed Signature:</span>
                    <span className="font-mono font-bold text-slate-900">{selectedIntake.data.typedSignature || "N/A"}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Submission Date:</span>
                    <span className="text-slate-900">{selectedIntake.data.signatureDate || selectedIntake.createdAt}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Program Terms Acknowledged:</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                      <CheckCircle className="w-3.5 h-3.5" />
                      Confirmed
                    </span>
                  </div>
                </div>
              </div>

              {/* Token Access Controls (Staff Admin) */}
              <div className="p-4 rounded-2xl bg-slate-100/80 border border-slate-300 space-y-3">
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center justify-between">
                  <span>Parent Download Token Governance &amp; Access Controls</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      selectedIntake.tokenRevoked
                        ? "bg-red-100 text-red-800"
                        : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    {selectedIntake.tokenRevoked ? "Access Link Revoked" : "Access Link Active"}
                  </span>
                </h4>
                <p className="text-[11px] text-slate-600">
                  Parent download links automatically expire 7 days after submission. If a customer reports their link was compromised or forwarded accidentally, staff can revoke it immediately or rotate to a fresh link.
                </p>
                <div className="flex items-center gap-2 pt-1">
                  {!selectedIntake.tokenRevoked ? (
                    <button
                      onClick={() => handleRevokeToken(selectedIntake.intakeId)}
                      disabled={actionLoading === "revoke"}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 transition-colors cursor-pointer"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      <span>{actionLoading === "revoke" ? "Revoking..." : "Revoke Parent Access"}</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => handleRotateToken(selectedIntake.intakeId)}
                      disabled={actionLoading === "rotate"}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-emerald-800 bg-emerald-100 hover:bg-emerald-200 border border-emerald-300 transition-colors cursor-pointer"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      <span>{actionLoading === "rotate" ? "Reissuing..." : "Reissue Fresh Parent Link"}</span>
                    </button>
                  )}
                </div>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <span className="text-[11px] text-slate-500 font-mono">
                Intake ID: {selectedIntake.intakeId}
              </span>
              <button
                onClick={() => setSelectedIntake(null)}
                className="px-5 py-2 rounded-xl text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 transition-colors cursor-pointer"
              >
                Close Review
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
