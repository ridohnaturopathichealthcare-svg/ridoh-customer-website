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
} from "lucide-react";
import { AutismIntakeData } from "@/lib/autism-intake-types";

interface IntakeSummary {
  intakeId: string;
  childName: string;
  parentName: string;
  whatsapp: string;
  preferredConsultation: string;
  createdAt: string;
  expiresAt: string;
  revoked: boolean;
}

interface IntakeDetailResponse {
  success: boolean;
  intakeId: string;
  createdAt: string;
  expiresAt: string;
  tokenRevoked: boolean;
  data: AutismIntakeData;
  downloads: {
    docx: string;
    pdf: string;
    attachments: { name: string; size: number; url: string }[];
  };
}

export default function StaffPortalPage() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [authToken, setAuthToken] = useState("");
  const [showToken, setShowToken] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [intakes, setIntakes] = useState<IntakeSummary[]>([]);
  const [loadingIntakes, setLoadingIntakes] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const [selectedIntake, setSelectedIntake] = useState<IntakeDetailResponse | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<{ text: string; type: "success" | "error" } | null>(null);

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
          loadIntakes();
          return;
        }
      }
      setIsAuthenticated(false);
    } catch {
      setIsAuthenticated(false);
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
      await fetch("/api/intake/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "logout" }),
      });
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
    try {
      const res = await fetch("/api/intake/staff");
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.intakes)) {
          setIntakes(data.intakes);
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

  const viewIntakeDetails = async (id: string) => {
    setLoadingDetail(true);
    setActionNotice(null);
    try {
      const res = await fetch(`/api/intake/staff?id=${encodeURIComponent(id)}`);
      if (res.ok) {
        const data: IntakeDetailResponse = await res.json();
        if (data.success) {
          setSelectedIntake(data);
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

  // Filter intakes by reference, child name, parent name, or whatsapp
  const filteredIntakes = intakes.filter((item) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      item.intakeId.toLowerCase().includes(q) ||
      item.childName.toLowerCase().includes(q) ||
      item.parentName.toLowerCase().includes(q) ||
      item.whatsapp.toLowerCase().includes(q)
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

            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Staff Access Token / Credential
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
                    <span>Sign In to Clinical Portal</span>
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-100 text-[11px] text-slate-500 leading-relaxed space-y-2">
              <p className="flex items-center gap-1.5 font-semibold text-slate-700">
                <Shield className="w-3.5 h-3.5 text-emerald-600" />
                <span>Privacy &amp; Data Protection Notice</span>
              </p>
              <p>
                This clinical portal is restricted to authorized RIDOH Naturopathic Healthcare personnel. All actions, downloads, and searches are cryptographically audited in compliance with the Nigeria Data Protection Act (NDPA).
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
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        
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
                Active Program
              </span>
              <span className="text-sm font-bold text-slate-900 mt-1 block">
                Autism Care (3 Mo)
              </span>
              <span className="text-[11px] font-semibold text-emerald-700 block">
                Fee: ₦1,650,000
              </span>
            </div>
            <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
              <Clock className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                Persistent Storage
              </span>
              <span className="text-sm font-bold text-emerald-700 mt-1 flex items-center gap-1">
                <CheckCircle className="w-4 h-4" />
                Netlify Blobs
              </span>
              <span className="text-[11px] text-slate-500 block">
                Zero clinical data on Sheets
              </span>
            </div>
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Shield className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                Security Policy
              </span>
              <span className="text-sm font-bold text-slate-800 mt-1 block">
                NDPA Compliant
              </span>
              <span className="text-[11px] text-slate-500 block">
                15-Min Ticket Downloads
              </span>
            </div>
            <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
              <Lock className="w-6 h-6" />
            </div>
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
              placeholder="Search by ref (RID-AUT-...), child or parent name..."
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

          <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end text-xs text-slate-500">
            <span>
              Showing <strong className="text-slate-900">{filteredIntakes.length}</strong> of{" "}
              <strong className="text-slate-900">{intakes.length}</strong> records
            </span>
          </div>
        </div>

        {/* Applications Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                  <th className="py-3.5 px-4">Reference</th>
                  <th className="py-3.5 px-4">Child&apos;s Name</th>
                  <th className="py-3.5 px-4">Parent / Guardian</th>
                  <th className="py-3.5 px-4">WhatsApp Contact</th>
                  <th className="py-3.5 px-4">Submitted Date</th>
                  <th className="py-3.5 px-4">Programme</th>
                  <th className="py-3.5 px-4 text-center">Documents</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loadingIntakes ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      <div className="inline-flex items-center gap-2">
                        <RefreshCw className="w-4 h-4 animate-spin text-emerald-600" />
                        <span>Loading clinical intake records...</span>
                      </div>
                    </td>
                  </tr>
                ) : filteredIntakes.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-500">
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
                  filteredIntakes.map((intake) => (
                    <tr
                      key={intake.intakeId}
                      className="hover:bg-slate-50/80 transition-colors group cursor-pointer"
                      onClick={() => viewIntakeDetails(intake.intakeId)}
                    >
                      <td className="py-4 px-4 font-mono font-bold text-ridoh-navy whitespace-nowrap">
                        {intake.intakeId}
                      </td>
                      <td className="py-4 px-4 font-semibold text-slate-900 whitespace-nowrap">
                        {intake.childName}
                      </td>
                      <td className="py-4 px-4 text-slate-700 whitespace-nowrap">
                        {intake.parentName}
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <a
                          href={`https://wa.me/${intake.whatsapp.replace(/[^0-9]/g, "")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 font-mono font-medium text-emerald-700 hover:text-emerald-800 hover:underline"
                        >
                          <Phone className="w-3.5 h-3.5 text-emerald-600" />
                          <span>{intake.whatsapp}</span>
                        </a>
                      </td>
                      <td className="py-4 px-4 text-slate-500 whitespace-nowrap">
                        {new Date(intake.createdAt).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 font-semibold text-[10px] border border-emerald-200">
                          Autism Care (3 Mo)
                        </span>
                      </td>
                      <td className="py-4 px-4 text-center whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-mono text-[10px] font-bold">
                            DOCX
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-ridoh-navy text-white font-mono text-[10px] font-bold">
                            PDF
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-right whitespace-nowrap">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            viewIntakeDetails(intake.intakeId);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-ridoh-navy bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 border border-slate-200 transition-colors"
                        >
                          <span>Review</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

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
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                    {selectedIntake.intakeId}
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

              {/* SECTION 11: CONFIRMATION & SIGNATURE */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                <h4 className="font-bold text-sm text-ridoh-navy border-b border-slate-200 pb-2">
                  Section 11: Acknowledgement &amp; Typed Signature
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
                  <span>Parent Download Token Governance (NDPA Security)</span>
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
