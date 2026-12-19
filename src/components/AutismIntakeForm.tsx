"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import {
  FileText,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ChevronRight,
  ChevronLeft,
  Upload,
  X,
  FileCheck,
  ShieldCheck,
  Calendar,
  AlertTriangle,
  RotateCcw,
} from "lucide-react";
import { AutismIntakeData, IntakeSubmissionResult } from "@/lib/autism-intake-types";
import { OFFICIAL_CLINIC_ADDRESS } from "@/lib/clinic-info";

const INITIAL_FORM_DATA: AutismIntakeData = {
  parentFullName: "",
  relationshipToChild: "",
  whatsappNumber: "",
  altPhoneNumber: "",
  emailAddress: "",
  countryOfResidence: "Nigeria",
  stateCity: "",
  preferredConsultation: "Online",

  childFullName: "",
  dateOfBirth: "",
  currentAge: "",
  sex: "",
  currentWeight: "",
  currentHeight: "",
  attendsSchool: "",
  primaryCaregiver: "",

  autismDiagnosis: "No",
  diagnosingProfessional: "",
  supportLevelCommunicated: "",
  ageFirstNoticedDifferences: "",
  previouslyMeetingMilestones: "",
  lostSkills: "",
  lostSkillsExplanation: "",
  otherDiagnosedConditions: "",

  speechPatterns: [],
  speechDetails: "",
  socialPatterns: [],
  socialDetails: "",
  behaviourPatterns: [],
  behaviourDetails: "",

  medicalConditions: [],
  medicalDetails: "",
  currentMedications: "",
  currentSupplements: "",
  knownAllergies: "",
  primaryDoctorDetails: "",

  typicalMeals: "",
  preferredFoods: "",
  refusedFoods: "",
  selectiveDietExplanation: "",
  dailyWaterIntake: "",
  bowelHabits: "",
  sleepRoutine: "",
  screenTimeRoutine: "",

  interventionsReceived: [],
  currentInterventionsDetails: "",
  helpfulInterventions: "",
  unhelpfulInterventions: "",
  previousAssessmentsList: "",

  priorityAreas: [],
  greatestConcern: "",
  threeMonthGoals: "",
  meaningfulProgressDefinition: "",

  planImplementer: "",
  canParticipateInCoaching: "Yes",
  preferredReviewTimes: "",
  hasReliableInternet: "Yes",
  culturalPracticalConsiderations: "",
  additionalCareNotes: "",

  selectedDocumentTypes: [],

  coreHolisticComponents: [
    "Assessment & initial support",
    "Personalized ongoing support",
    "Review & maintenance",
    "RIDOH three-phase herbal package",
    "Nutrition guidance",
    "Scheduled reviews",
  ],
  termsAcknowledged: false,
  ackParentFullName: "",
  typedSignature: "",
  signatureDate: new Date().toISOString().slice(0, 10),

  selectedProgram: "Premium Personalized Autism Care Program",
  programPackage: "3 Months",
};

const CORE_HOLISTIC_COMPONENT_OPTIONS = [
  "Assessment & initial support",
  "Personalized ongoing support",
  "Review & maintenance",
  "RIDOH three-phase herbal package",
  "Nutrition guidance",
  "Scheduled reviews",
];

// Concise 5-Page Clinical Assessment for both Premium & Core Holistic plans
const FORM_STEPS = [
  "1. Parent & Child",
  "2. Diagnosis & Development",
  "3. Health, Meds & Diet",
  "4. Goals & Files",
  "5. Review & Sign",
];

const SPEECH_OPTIONS = [
  "Non-verbal / No spoken words",
  "Single words only",
  "Short phrases (2–3 words)",
  "Repeats words / echolalia",
  "Difficulty responding to name",
  "Communicates mostly by gestures / pulling hand",
];

const BEHAVIOUR_OPTIONS = [
  "Limited eye contact",
  "Frequent meltdowns or irritability",
  "Hyperactivity / restlessness",
  "Repetitive movements (stimming / flapping)",
  "Sensory sensitivity (sound, touch, light)",
  "Difficulty playing or interacting with peers",
];

const MEDICAL_OPTIONS = [
  "Constipation / bloating / gut issues",
  "Sleep difficulties / waking at night",
  "Seizures / epilepsy history",
  "Frequent ear, throat, or chest infections",
  "Eczema / skin rashes / allergies",
  "Picky eating / food aversions",
];

const INTERVENTION_OPTIONS = [
  "Speech therapy",
  "Occupational therapy (OT)",
  "Behavioural therapy (ABA)",
  "Special education / school support",
  "Dietary / nutritional changes",
  "Previous herbal or naturopathic support",
];

const PRIORITY_OPTIONS = [
  "Speech & communication",
  "Calmness & emotional regulation",
  "Attention, focus & learning",
  "Sleep quality",
  "Gut health & digestion",
  "Social interaction & eye contact",
];

interface AutismIntakeFormProps {
  programType?: "premium-autism" | "core-holistic";
}

export default function AutismIntakeForm({
  programType = "premium-autism",
}: AutismIntakeFormProps) {
  const isCoreHolistic = programType === "core-holistic";
  const activeSections = FORM_STEPS;
  const finalStepIndex = activeSections.length - 1;
  const DRAFT_SESSION_KEY = isCoreHolistic
    ? "ridoh_core_holistic_draft_session_v2"
    : "ridoh_autism_draft_session_v2";
  const DRAFT_OPTIN_KEY = isCoreHolistic
    ? "ridoh_core_holistic_draft_optin_v2"
    : "ridoh_autism_draft_optin_v2";

  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState<AutismIntakeData>({
    ...INITIAL_FORM_DATA,
    selectedProgram: isCoreHolistic
      ? "Core Holistic Program"
      : "Premium Personalized Autism Care Program",
    programPackage: isCoreHolistic
      ? "Three-Phase Package Structured Support"
      : "3 Months",
  });
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [submissionResult, setSubmissionResult] = useState<IntakeSubmissionResult | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [draftOptIn, setDraftOptIn] = useState(false);
  const [draftLoaded, setDraftLoaded] = useState(false);

  useEffect(() => {
    try {
      const optIn = sessionStorage.getItem(DRAFT_OPTIN_KEY) === "true";
      setDraftOptIn(optIn);
      if (optIn) {
        const saved = sessionStorage.getItem(DRAFT_SESSION_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          setFormData((prev) => ({
            ...prev,
            ...parsed,
            selectedProgram: isCoreHolistic
              ? "Core Holistic Program"
              : "Premium Personalized Autism Care Program",
            programPackage: isCoreHolistic
              ? "Three-Phase Package Structured Support"
              : "3 Months",
          }));
          setDraftLoaded(true);
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, [DRAFT_OPTIN_KEY, DRAFT_SESSION_KEY, isCoreHolistic]);

  const saveDraft = (next: AutismIntakeData) => {
    setFormData(next);
    if (draftOptIn) {
      try {
        sessionStorage.setItem(DRAFT_SESSION_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
    }
  };

  const toggleDraftOptIn = (enabled: boolean) => {
    setDraftOptIn(enabled);
    try {
      if (enabled) {
        sessionStorage.setItem(DRAFT_OPTIN_KEY, "true");
        sessionStorage.setItem(DRAFT_SESSION_KEY, JSON.stringify(formData));
      } else {
        sessionStorage.removeItem(DRAFT_OPTIN_KEY);
        sessionStorage.removeItem(DRAFT_SESSION_KEY);
      }
    } catch {
      // Ignore
    }
  };

  const clearDraft = () => {
    try {
      sessionStorage.removeItem(DRAFT_SESSION_KEY);
      sessionStorage.removeItem(DRAFT_OPTIN_KEY);
    } catch {
      // Ignore
    }
    setDraftLoaded(false);
    setDraftOptIn(false);
    setFormData({
      ...INITIAL_FORM_DATA,
      selectedProgram: isCoreHolistic
        ? "Core Holistic Program"
        : "Premium Personalized Autism Care Program",
      programPackage: isCoreHolistic
        ? "Three-Phase Package Structured Support"
        : "3 Months",
    });
    setCurrentStep(0);
  };

  const toggleArrayValue = (field: keyof AutismIntakeData, value: string) => {
    const current = (formData[field] as string[]) || [];
    const updated = current.includes(value)
      ? current.filter((item) => item !== value)
      : [...current, value];
    saveDraft({ ...formData, [field]: updated });
  };

  const formatDisplayPhone = (raw: string): string => {
    const digits = raw.replace(/\D/g, "");
    if (digits.startsWith("0") && digits.length === 11) {
      return `+234 ${digits.slice(1, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
    }
    if (digits.startsWith("234") && digits.length === 13) {
      return `+234 ${digits.slice(3, 6)} ${digits.slice(6, 9)} ${digits.slice(9)}`;
    }
    return raw.trim();
  };

  const validateTextName = (name: string, label: string): string | null => {
    const clean = name.trim();
    if (!clean || clean.length < 2) return `${label} is required.`;
    if (!/^[A-Za-zÀ-ÿ\s'.,-]+$/.test(clean)) {
      return `${label} contains invalid special characters.`;
    }
    return null;
  };

  const validatePhoneInput = (phone: string): string | null => {
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) {
      return "Please enter a complete WhatsApp/phone number (at least 10 digits).";
    }
    return null;
  };

  const validateEmailInput = (email?: string): string | null => {
    if (!email || !email.trim()) return "Email address is required for confirmation receipts.";
    const clean = email.trim();
    if (/[\r\n,;<>]/.test(clean) || !/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(clean)) {
      return "Please enter a valid email address (e.g. parent@example.com).";
    }
    return null;
  };

  const validateCurrentStep = (): boolean => {
    const errors: Record<string, string> = {};

    if (currentStep === 0) {
      const parentErr = validateTextName(formData.parentFullName, "Parent / Guardian full name");
      if (parentErr) errors.parentFullName = parentErr;

      if (!formData.relationshipToChild.trim()) {
        errors.relationshipToChild = "Relationship to child is required.";
      }

      const phoneErr = validatePhoneInput(formData.whatsappNumber);
      if (phoneErr) errors.whatsappNumber = phoneErr;

      const emailErr = validateEmailInput(formData.emailAddress);
      if (emailErr) errors.emailAddress = emailErr;

      const childErr = validateTextName(formData.childFullName, "Child's full name");
      if (childErr) errors.childFullName = childErr;

      if (!formData.currentAge.trim()) {
        errors.currentAge = "Child's current age is required.";
      }
    }

    if (currentStep === finalStepIndex) {
      if (!formData.termsAcknowledged) {
        errors.termsAcknowledged = "You must acknowledge the clinical boundaries and privacy notice.";
      }
      if (!formData.typedSignature.trim()) {
        errors.typedSignature = "Typed confirmation signature is required.";
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNext = () => {
    if (validateCurrentStep()) {
      setCurrentStep((prev) => Math.min(prev + 1, finalStepIndex));
      window.scrollTo({
        top: document.getElementById("autism-intake-container")?.offsetTop || 0,
        behavior: "smooth",
      });
    }
  };

  const handlePrev = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 0));
    window.scrollTo({
      top: document.getElementById("autism-intake-container")?.offsetTop || 0,
      behavior: "smooth",
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedList = Array.from(e.target.files);
      const oversized = selectedList.filter((f) => f.size > 4 * 1024 * 1024);
      if (oversized.length > 0) {
        alert(
          `Attachment "${oversized[0].name}" exceeds the 4MB limit. Please share larger files directly via WhatsApp.`
        );
      }
      const validFiles = selectedList.filter((f) => f.size <= 4 * 1024 * 1024);
      setFiles((prev) => {
        const combined = [...prev, ...validFiles];
        const totalSize = combined.reduce((acc, f) => acc + f.size, 0);
        if (totalSize > 4.5 * 1024 * 1024) {
          alert("Total attachment size exceeds 4.5MB. Please remove a file or share via WhatsApp.");
          return prev;
        }
        return combined;
      });
    }
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateCurrentStep()) return;

    setLoading(true);
    setSubmissionResult(null);

    try {
      const submitPayload = new FormData();
      const finalData: AutismIntakeData = {
        ...formData,
        ackParentFullName: formData.ackParentFullName || formData.parentFullName,
        selectedProgram: isCoreHolistic
          ? "Core Holistic Program"
          : "Premium Personalized Autism Care Program",
        programPackage: isCoreHolistic
          ? "Three-Phase Package Structured Support"
          : "3 Months",
      };
      submitPayload.append("data", JSON.stringify(finalData));

      files.forEach((file) => {
        submitPayload.append("files", file);
      });

      const res = await fetch("/api/intake/autism", {
        method: "POST",
        body: submitPayload,
      });

      let data: IntakeSubmissionResult;
      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        data = await res.json();
      } else {
        const rawText = await res.text();
        data = {
          success: false,
          message:
            rawText && rawText.length < 250 && !rawText.includes("<!DOCTYPE")
              ? rawText
              : `Server returned HTTP ${res.status}. Please retry or contact RIDOH via WhatsApp.`,
          code: `HTTP_${res.status}`,
        };
      }

      setSubmissionResult(data);

      if (data.success && typeof window !== "undefined") {
        sessionStorage.removeItem(DRAFT_SESSION_KEY);
        sessionStorage.removeItem(DRAFT_OPTIN_KEY);
        localStorage.removeItem("ridoh_autism_intake_draft");
      }
    } catch (err: any) {
      setSubmissionResult({
        success: false,
        message:
          err?.message && !err.message.includes("JSON")
            ? `Submission error: ${err.message}. Please retry or reach RIDOH via WhatsApp.`
            : "Network error. Please check your connection and retry or reach RIDOH on WhatsApp.",
        code: "NETWORK_ERROR",
      });
    } finally {
      setLoading(false);
    }
  };

  // SUCCESS CONFIRMATION SCREEN (No customer download buttons; clean reference & confirmation)
  if (submissionResult && submissionResult.success) {
    const formattedPhone = formatDisplayPhone(formData.whatsappNumber);

    return (
      <div className="bg-white rounded-3xl border border-emerald-200 shadow-xl p-8 sm:p-12 text-center max-w-3xl mx-auto space-y-6 animate-fadeIn">
        <div className="w-16 h-16 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto shadow-sm">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <div className="space-y-2">
          <span className="inline-block px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold uppercase tracking-wider border border-emerald-200">
            Assessment Submitted Successfully
          </span>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-ridoh-navy">
            Thank You, {formData.parentFullName}
          </h3>
          <p className="text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
            Your clinical assessment for <strong>{formData.childFullName}</strong> has been securely
            recorded and queued for consultation review. Our care team will contact you via{" "}
            <span className="font-semibold text-slate-900">{formattedPhone}</span> and your email{" "}
            <span className="font-semibold text-slate-900">{formData.emailAddress}</span> to
            confirm your consultation date and time.
          </p>
        </div>

        {submissionResult.intakeId && (
          <div className="inline-flex flex-col items-center bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Your Clinical Reference ID
            </span>
            <span className="text-lg font-mono font-extrabold text-ridoh-navy mt-1">
              {submissionResult.intakeId}
            </span>
          </div>
        )}

        <div className="pt-2">
          <button
            type="button"
            onClick={() => {
              setSubmissionResult(null);
              clearDraft();
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Submit Another Assessment</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      id="autism-intake-container"
      className="bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden max-w-4xl mx-auto"
    >
      {/* Header Banner */}
      <div className="bg-ridoh-navy text-white p-6 sm:p-8 border-b border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white p-1.5 shadow-md flex items-center justify-center shrink-0">
              <Image
                src="/ridoh-logo.png"
                alt="RIDOH Logo"
                width={40}
                height={40}
                className="object-contain"
              />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">
                {isCoreHolistic
                  ? "RIDOH Core Holistic — Clinical Assessment"
                  : "RIDOH Premium Autism Care — Clinical Assessment"}
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                {isCoreHolistic ? (
                  <>
                    Package:{" "}
                    <span className="font-semibold text-white">
                      Three-Phase Package Structured Support
                    </span>{" "}
                    •{" "}
                    <span className="text-emerald-300 font-semibold">
                      Quick 5-Page Clinical Review Form (~4 mins)
                    </span>
                  </>
                ) : (
                  <>
                    Duration: <span className="font-semibold text-white">3 Months</span> •{" "}
                    <span className="text-emerald-300 font-semibold">
                      Quick 5-Page Clinical Review Form (~4 mins)
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="text-right text-xs text-emerald-300 font-bold">
            Page {currentStep + 1} of {activeSections.length}
          </div>
        </div>

        {/* Step Pills */}
        <div className="mt-5 flex flex-wrap gap-1.5">
          {activeSections.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => {
                if (idx <= currentStep || validateCurrentStep()) {
                  setCurrentStep(idx);
                }
              }}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                idx === currentStep
                  ? "bg-emerald-500 text-slate-950 shadow-sm"
                  : idx < currentStep
                  ? "bg-white/15 text-emerald-200 hover:bg-white/25"
                  : "bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Optional Draft Save Bar */}
        <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={draftOptIn}
              onChange={(e) => toggleDraftOptIn(e.target.checked)}
              className="rounded text-emerald-500"
            />
            <span>Save draft in this browser tab while typing</span>
          </label>
          {draftLoaded && (
            <button
              type="button"
              onClick={clearDraft}
              className="text-amber-300 hover:underline font-semibold cursor-pointer"
            >
              Reset saved draft
            </button>
          )}
        </div>
      </div>

      {/* Form Body */}
      <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">
        {submissionResult && !submissionResult.success && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
            <span>{submissionResult.message}</span>
          </div>
        )}

        {/* ================================================================ */}
        {/* PAGE 1: PARENT / GUARDIAN & CHILD DETAILS                        */}
        {/* ================================================================ */}
        {currentStep === 0 && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-extrabold text-ridoh-navy">
                Page 1: Parent / Guardian &amp; Child Details
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Essential contact and child details so our clinical team can review your file and
                schedule your consultation.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Parent / Guardian Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.parentFullName}
                  onChange={(e) => saveDraft({ ...formData, parentFullName: e.target.value })}
                  placeholder="e.g. Mrs. Amina Okafor"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
                {fieldErrors.parentFullName && (
                  <p className="text-xs text-red-600 mt-1">{fieldErrors.parentFullName}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Relationship to Child <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={formData.relationshipToChild}
                  onChange={(e) => saveDraft({ ...formData, relationshipToChild: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="">Select relationship...</option>
                  <option value="Mother">Mother</option>
                  <option value="Father">Father</option>
                  <option value="Guardian">Guardian / Family Caregiver</option>
                </select>
                {fieldErrors.relationshipToChild && (
                  <p className="text-xs text-red-600 mt-1">{fieldErrors.relationshipToChild}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  WhatsApp / Phone Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={formData.whatsappNumber}
                  onChange={(e) => saveDraft({ ...formData, whatsappNumber: e.target.value })}
                  placeholder="e.g. +234 803 123 4567"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
                {fieldErrors.whatsappNumber && (
                  <p className="text-xs text-red-600 mt-1">{fieldErrors.whatsappNumber}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Email Address <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={formData.emailAddress}
                  onChange={(e) => saveDraft({ ...formData, emailAddress: e.target.value })}
                  placeholder="For consultation confirmation & reminders"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
                {fieldErrors.emailAddress && (
                  <p className="text-xs text-red-600 mt-1">{fieldErrors.emailAddress}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  City / State &amp; Country
                </label>
                <input
                  type="text"
                  value={formData.stateCity}
                  onChange={(e) => saveDraft({ ...formData, stateCity: e.target.value })}
                  placeholder="e.g. Lagos, Nigeria"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Preferred Consultation Format
                </label>
                <select
                  value={formData.preferredConsultation}
                  onChange={(e) =>
                    saveDraft({
                      ...formData,
                      preferredConsultation: e.target.value as AutismIntakeData["preferredConsultation"],
                    })
                  }
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="Online">Online (Google Meet / WhatsApp Video)</option>
                  <option value="Physical">Physical (In-Clinic Visit)</option>
                </select>
              </div>
            </div>

            {formData.preferredConsultation === "Physical" && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 flex items-start gap-2">
                <Calendar className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">In-Clinic Consultation Location:</p>
                  <p className="mt-0.5">{OFFICIAL_CLINIC_ADDRESS}</p>
                </div>
              </div>
            )}

            <hr className="border-slate-200" />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Child&apos;s Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.childFullName}
                  onChange={(e) => saveDraft({ ...formData, childFullName: e.target.value })}
                  placeholder="Child's full name"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
                {fieldErrors.childFullName && (
                  <p className="text-xs text-red-600 mt-1">{fieldErrors.childFullName}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Current Age <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.currentAge}
                    onChange={(e) => saveDraft({ ...formData, currentAge: e.target.value })}
                    placeholder="e.g. 5 years"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  />
                  {fieldErrors.currentAge && (
                    <p className="text-xs text-red-600 mt-1">{fieldErrors.currentAge}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Sex</label>
                  <select
                    value={formData.sex}
                    onChange={(e) =>
                      saveDraft({ ...formData, sex: e.target.value as AutismIntakeData["sex"] })
                    }
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="">Select...</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Date of Birth (optional)
                </label>
                <input
                  type="date"
                  value={formData.dateOfBirth}
                  onChange={(e) => saveDraft({ ...formData, dateOfBirth: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  School / Care Status
                </label>
                <select
                  value={formData.attendsSchool}
                  onChange={(e) => saveDraft({ ...formData, attendsSchool: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="">Select...</option>
                  <option value="Mainstream school">Mainstream school</option>
                  <option value="Special needs / therapy school">Special needs / therapy school</option>
                  <option value="Home-schooled / At home">Home-schooled / At home</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* PAGE 2: DIAGNOSIS & DEVELOPMENTAL PROFILE                        */}
        {/* ================================================================ */}
        {currentStep === 1 && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-extrabold text-ridoh-navy">
                Page 2: Diagnosis &amp; Developmental Profile
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Select what best describes your child today so the clinician can prepare before your
                session.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Formal Autism / Neurodevelopmental Diagnosis?
                </label>
                <select
                  value={formData.autismDiagnosis}
                  onChange={(e) =>
                    saveDraft({
                      ...formData,
                      autismDiagnosis: e.target.value as AutismIntakeData["autismDiagnosis"],
                    })
                  }
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="No">No formal diagnosis yet</option>
                  <option value="Assessment pending">Suspected / Assessment pending</option>
                  <option value="Yes">Yes — Formally diagnosed</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Age Differences Were First Noticed
                </label>
                <input
                  type="text"
                  value={formData.ageFirstNoticedDifferences}
                  onChange={(e) =>
                    saveDraft({ ...formData, ageFirstNoticedDifferences: e.target.value })
                  }
                  placeholder="e.g. 18 months / 2 years"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            {formData.autismDiagnosis !== "No" && (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Diagnosing Specialist / Support Level (if known)
                </label>
                <input
                  type="text"
                  value={formData.supportLevelCommunicated}
                  onChange={(e) =>
                    saveDraft({ ...formData, supportLevelCommunicated: e.target.value })
                  }
                  placeholder="e.g. Paediatric neurologist, Level 1/2"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
                />
              </div>
            )}

            {/* Developmental Regression — Always visible regardless of formal diagnosis */}
            <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200/80 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <label className="text-xs font-bold text-slate-800">
                  Developmental Regression: Has your child ever lost speech, eye contact, or skills
                  they previously had?
                </label>
                <select
                  value={formData.lostSkills}
                  onChange={(e) =>
                    saveDraft({
                      ...formData,
                      lostSkills: e.target.value as AutismIntakeData["lostSkills"],
                    })
                  }
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="">Select...</option>
                  <option value="No">No — No loss of skills noticed</option>
                  <option value="Yes">Yes — Lost previously gained speech or skills</option>
                </select>
              </div>
              {formData.lostSkills === "Yes" && (
                <div>
                  <label className="block text-xs font-bold text-amber-900 mb-1">
                    Briefly describe what skills were lost and at what age
                  </label>
                  <textarea
                    rows={2}
                    value={formData.lostSkillsExplanation}
                    onChange={(e) =>
                      saveDraft({ ...formData, lostSkillsExplanation: e.target.value })
                    }
                    placeholder="e.g. Stopped saying 'mama' and making eye contact around 18 months"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-amber-300 bg-white"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                Speech &amp; Communication (select all that apply)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SPEECH_OPTIONS.map((opt) => (
                  <label
                    key={opt}
                    className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer text-xs text-slate-800"
                  >
                    <input
                      type="checkbox"
                      checked={formData.speechPatterns.includes(opt)}
                      onChange={() => toggleArrayValue("speechPatterns", opt)}
                      className="rounded text-emerald-600"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                Social, Sensory &amp; Behavioural Patterns (select all that apply)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {BEHAVIOUR_OPTIONS.map((opt) => (
                  <label
                    key={opt}
                    className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer text-xs text-slate-800"
                  >
                    <input
                      type="checkbox"
                      checked={formData.behaviourPatterns.includes(opt)}
                      onChange={() => toggleArrayValue("behaviourPatterns", opt)}
                      className="rounded text-emerald-600"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Brief Note on Main Triggers or Daily Challenges (optional)
              </label>
              <textarea
                rows={2}
                value={formData.behaviourDetails}
                onChange={(e) => saveDraft({ ...formData, behaviourDetails: e.target.value })}
                placeholder="e.g. Gets overwhelmed in noisy places, struggles with transitions..."
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* PAGE 3: HEALTH, MEDICATIONS, DIET & THERAPIES                    */}
        {/* ================================================================ */}
        {currentStep === 2 && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-extrabold text-ridoh-navy">
                Page 3: Health, Medications, Diet &amp; Therapies
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Critical safety information so Dr Ridoh can review medications, allergies, gut/sleep
                patterns, and ongoing therapies.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                Current Health or Physical Concerns (select all that apply)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {MEDICAL_OPTIONS.map((opt) => (
                  <label
                    key={opt}
                    className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer text-xs text-slate-800"
                  >
                    <input
                      type="checkbox"
                      checked={formData.medicalConditions.includes(opt)}
                      onChange={() => toggleArrayValue("medicalConditions", opt)}
                      className="rounded text-emerald-600"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>

            {formData.medicalConditions.length > 0 && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Brief Details on Selected Health Concerns
                </label>
                <textarea
                  rows={2}
                  value={formData.medicalDetails}
                  onChange={(e) => saveDraft({ ...formData, medicalDetails: e.target.value })}
                  placeholder="Frequency, severity, or doctor notes..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 bg-slate-50"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Current Medications &amp; Supplements
                </label>
                <textarea
                  rows={2}
                  value={formData.currentMedications}
                  onChange={(e) => saveDraft({ ...formData, currentMedications: e.target.value })}
                  placeholder="List any prescribed drugs, vitamins, or herbs (or write 'None')"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Known Allergies / Food Sensitivities
                </label>
                <textarea
                  rows={2}
                  value={formData.knownAllergies}
                  onChange={(e) => saveDraft({ ...formData, knownAllergies: e.target.value })}
                  placeholder="e.g. Dairy, gluten, nuts, medication allergies (or 'None')"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Typical Diet / Eating
                </label>
                <input
                  type="text"
                  value={formData.typicalMeals}
                  onChange={(e) => saveDraft({ ...formData, typicalMeals: e.target.value })}
                  placeholder="e.g. Rice, snacks, picky eater"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Sleep Quality</label>
                <input
                  type="text"
                  value={formData.sleepRoutine}
                  onChange={(e) => saveDraft({ ...formData, sleepRoutine: e.target.value })}
                  placeholder="e.g. Sleeps late / wakes 2x"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Bowel Habits</label>
                <input
                  type="text"
                  value={formData.bowelHabits}
                  onChange={(e) => saveDraft({ ...formData, bowelHabits: e.target.value })}
                  placeholder="e.g. Daily / constipated"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                Previous or Current Therapies (select all that apply)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {INTERVENTION_OPTIONS.map((opt) => (
                  <label
                    key={opt}
                    className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer text-xs text-slate-800"
                  >
                    <input
                      type="checkbox"
                      checked={formData.interventionsReceived.includes(opt)}
                      onChange={() => toggleArrayValue("interventionsReceived", opt)}
                      className="rounded text-emerald-600"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>

            {formData.interventionsReceived.length > 0 && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  What Has Helped or Not Helped So Far?
                </label>
                <textarea
                  rows={2}
                  value={formData.currentInterventionsDetails}
                  onChange={(e) =>
                    saveDraft({ ...formData, currentInterventionsDetails: e.target.value })
                  }
                  placeholder="Briefly share therapy results or current schedule..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 bg-slate-50"
                />
              </div>
            )}
          </div>
        )}

        {/* ================================================================ */}
        {/* PAGE 4: GOALS, CORE SCOPE & SUPPORTING FILES                     */}
        {/* ================================================================ */}
        {currentStep === 3 && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-extrabold text-ridoh-navy">
                Page 4: Care Priorities &amp; Supporting Documents
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Tell us your top goals and optionally upload any medical reports or lab results.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                Top Priority Areas (select up to 3–4)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {PRIORITY_OPTIONS.map((opt) => (
                  <label
                    key={opt}
                    className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer text-xs text-slate-800"
                  >
                    <input
                      type="checkbox"
                      checked={formData.priorityAreas.includes(opt)}
                      onChange={() => toggleArrayValue("priorityAreas", opt)}
                      className="rounded text-emerald-600"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Your Greatest Concern &amp; Goals for the Next 3 Months
              </label>
              <textarea
                rows={3}
                value={formData.threeMonthGoals}
                onChange={(e) => saveDraft({ ...formData, threeMonthGoals: e.target.value })}
                placeholder="What improvements would mean the most to your child and family?"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {isCoreHolistic && (
              <div className="p-4 rounded-2xl bg-purple-50/70 border border-purple-200 space-y-2.5">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-purple-900">
                  Core Holistic Three-Phase Support Components
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {CORE_HOLISTIC_COMPONENT_OPTIONS.map((comp) => (
                    <label key={comp} className="flex items-center gap-2 text-xs text-purple-950">
                      <input
                        type="checkbox"
                        checked={(formData.coreHolisticComponents || []).includes(comp)}
                        onChange={() => toggleArrayValue("coreHolisticComponents", comp)}
                        className="rounded text-purple-700"
                      />
                      <span>{comp}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Supporting Documents Upload */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-extrabold text-ridoh-navy">
                    Optional Supporting Documents (PDF, JPG, PNG)
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Diagnostic reports, lab tests, or medication lists (max 4MB/file, 4.5MB total).
                  </p>
                </div>
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-emerald-50 border border-slate-300 text-xs font-bold text-ridoh-navy cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Add File</span>
                  <input
                    type="file"
                    multiple
                    accept=".pdf,image/jpeg,image/png,image/webp"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {files.length > 0 && (
                <div className="space-y-1.5">
                  {files.map((file, idx) => (
                    <div
                      key={`${file.name}-${idx}`}
                      className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    >
                      <span className="inline-flex items-center gap-2 truncate text-slate-800 font-medium">
                        <FileCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span className="truncate">{file.name}</span>
                        <span className="text-[10px] text-slate-400">
                          ({(file.size / 1024).toFixed(0)} KB)
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFile(idx)}
                        className="text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* PAGE 5: REVIEW SUMMARY & ACKNOWLEDGEMENT                         */}
        {/* ================================================================ */}
        {currentStep === finalStepIndex && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-extrabold text-ridoh-navy">
                Page 5: Review &amp; Parent / Guardian Acknowledgement
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Confirm your summary below and sign to submit your assessment for clinical review.
              </p>
            </div>

            {/* Pre-Signature Review Summary */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-ridoh-navy flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Review Your Assessment Summary Before Signing</span>
                </h4>
                <span className="text-[11px] text-slate-500">Click any page tab above to edit</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-700">
                <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Parent / Contact</span>
                  <strong>{formData.parentFullName || "—"}</strong> ({formData.relationshipToChild || "—"})
                  <br />
                  {formData.whatsappNumber} · {formData.emailAddress}
                </div>
                <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Child &amp; Format</span>
                  <strong>{formData.childFullName || "—"}</strong> ({formData.currentAge || "—"})
                  <br />
                  {formData.preferredConsultation} · {formData.selectedProgram}
                </div>
                <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Diagnosis &amp; Meds</span>
                  Diagnosis: <strong>{formData.autismDiagnosis || "No"}</strong>
                  <br />
                  Medications: {formData.currentMedications || "None listed"}
                </div>
                <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Priorities &amp; Files</span>
                  {formData.priorityAreas.length > 0
                    ? formData.priorityAreas.join(", ")
                    : "General review"}{" "}
                  · {files.length} file(s) attached
                </div>
              </div>
            </div>

            {/* No Upfront Payment & Clinical Boundaries Notice */}
            <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 text-xs text-amber-950 space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                <span>Clinical Boundaries &amp; Assessment Notice</span>
              </div>
              <p className="text-[11px] leading-relaxed">
                No upfront payment is required to complete, sign, and submit this clinical assessment.
                RIDOH provides integrative naturopathic and holistic support and does not replace
                emergency medical care or licensed paediatric psychiatric/neurological treatment.
              </p>
            </div>

            {/* Privacy Notice */}
            <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 text-xs text-blue-950 space-y-1">
              <div className="flex items-center gap-2 font-bold text-blue-900">
                <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0" />
                <span>Clinical Privacy &amp; Data Handling Notice</span>
              </div>
              <p className="text-[11px] text-blue-900 leading-relaxed">
                Your submitted clinical answers and attached records are restricted strictly to
                authorized RIDOH Naturopathic Healthcare staff for clinical review. They are never
                sold or added to public marketing spreadsheets.
              </p>
            </div>

            <div>
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={formData.termsAcknowledged}
                  onChange={(e) => saveDraft({ ...formData, termsAcknowledged: e.target.checked })}
                  className="mt-1 w-4 h-4 rounded text-emerald-600 cursor-pointer"
                />
                <span className="text-xs font-medium text-slate-800 leading-relaxed">
                  I confirm that the information provided is accurate and I acknowledge the clinical
                  boundaries and privacy notice above. <span className="text-red-500">*</span>
                </span>
              </label>
              {fieldErrors.termsAcknowledged && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.termsAcknowledged}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Typed Signature (Full Name) <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.typedSignature}
                  onChange={(e) => saveDraft({ ...formData, typedSignature: e.target.value })}
                  placeholder="Type your full name to sign"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 font-serif italic focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
                {fieldErrors.typedSignature && (
                  <p className="text-xs text-red-600 mt-1">{fieldErrors.typedSignature}</p>
                )}
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Date</label>
                <input
                  type="date"
                  value={formData.signatureDate}
                  onChange={(e) => saveDraft({ ...formData, signatureDate: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300"
                />
              </div>
            </div>
          </div>
        )}

        {/* Navigation Footer */}
        <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={currentStep === 0}
            onClick={handlePrev}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Previous</span>
          </button>

          {currentStep < finalStepIndex ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-ridoh-navy hover:bg-slate-800 shadow-sm cursor-pointer"
            >
              <span>Next Page</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-extrabold text-white bg-emerald-700 hover:bg-emerald-800 shadow-md cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Submitting Assessment...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Submit Clinical Assessment</span>
                </>
              )}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
