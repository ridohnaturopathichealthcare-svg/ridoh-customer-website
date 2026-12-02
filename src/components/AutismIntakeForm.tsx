"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import {
  FileText,
  Download,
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
  // Section 1
  parentFullName: "",
  relationshipToChild: "",
  whatsappNumber: "",
  altPhoneNumber: "",
  emailAddress: "",
  countryOfResidence: "Nigeria",
  stateCity: "",
  preferredConsultation: "Online",

  // Section 2
  childFullName: "",
  dateOfBirth: "",
  currentAge: "",
  sex: "",
  currentWeight: "",
  currentHeight: "",
  attendsSchool: "",
  primaryCaregiver: "",

  // Section 3
  autismDiagnosis: "",
  diagnosingProfessional: "",
  supportLevelCommunicated: "",
  ageFirstNoticedDifferences: "",
  previouslyMeetingMilestones: "",
  lostSkills: "",
  lostSkillsExplanation: "",
  otherDiagnosedConditions: "",

  // Section 4
  speechPatterns: [],
  speechDetails: "",
  socialPatterns: [],
  socialDetails: "",
  behaviourPatterns: [],
  behaviourDetails: "",

  // Section 5
  medicalConditions: [],
  medicalDetails: "",
  currentMedications: "",
  currentSupplements: "",
  knownAllergies: "",
  primaryDoctorDetails: "",

  // Section 6
  typicalMeals: "",
  preferredFoods: "",
  refusedFoods: "",
  selectiveDietExplanation: "",
  dailyWaterIntake: "",
  bowelHabits: "",
  sleepRoutine: "",
  screenTimeRoutine: "",

  // Section 7
  interventionsReceived: [],
  currentInterventionsDetails: "",
  helpfulInterventions: "",
  unhelpfulInterventions: "",
  previousAssessmentsList: "",

  // Section 8
  priorityAreas: [],
  greatestConcern: "",
  threeMonthGoals: "",
  meaningfulProgressDefinition: "",

  // Section 9
  planImplementer: "",
  canParticipateInCoaching: "Yes",
  preferredReviewTimes: "",
  hasReliableInternet: "Yes",
  culturalPracticalConsiderations: "",
  additionalCareNotes: "",

  // Section 10
  selectedDocumentTypes: [],

  // Section 11 / 12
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

const PREMIUM_SECTIONS = [
  "1. Parent Info",
  "2. Child Info",
  "3. Diagnosis & History",
  "4. Developmental Profile",
  "5. Medical History",
  "6. Nutrition & Routine",
  "7. Interventions",
  "8. Priorities & Goals",
  "9. Family Support",
  "10. Supporting Documents",
  "11. Acknowledgement",
];

const CORE_HOLISTIC_SECTIONS = [
  "1. Parent Details",
  "2. Child Details",
  "3. Diagnosis & History",
  "4. Developmental Profile",
  "5. Medical & Health",
  "6. Nutrition & Routine",
  "7. Support History",
  "8. Priorities & Goals",
  "9. Family Participation",
  "10. Supporting Documents",
  "11. Program Information",
  "12. Acknowledgement",
];

interface AutismIntakeFormProps {
  programType?: "premium-autism" | "core-holistic";
}

export default function AutismIntakeForm({
  programType = "premium-autism",
}: AutismIntakeFormProps) {
  const isCoreHolistic = programType === "core-holistic";
  const activeSections = isCoreHolistic ? CORE_HOLISTIC_SECTIONS : PREMIUM_SECTIONS;
  const finalStepIndex = activeSections.length - 1;
  const DRAFT_SESSION_KEY = isCoreHolistic
    ? "ridoh_core_holistic_draft_session"
    : "ridoh_autism_draft_session";
  const DRAFT_OPTIN_KEY = isCoreHolistic
    ? "ridoh_core_holistic_draft_optin"
    : "ridoh_autism_draft_optin";

  const [formData, setFormData] = useState<AutismIntakeData>({
    ...INITIAL_FORM_DATA,
    selectedProgram: isCoreHolistic
      ? "Core Holistic Program"
      : "Premium Personalized Autism Care Program",
    programPackage: isCoreHolistic
      ? "Three-Phase Package Structured Support"
      : "3 Months",
  });
  const [currentStep, setCurrentStep] = useState(0);
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [submissionResult, setSubmissionResult] = useState<IntakeSubmissionResult | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [allowSessionDraft, setAllowSessionDraft] = useState<boolean>(false);
  const [draftClearedNotice, setDraftClearedNotice] = useState(false);

  // Initialize: Default to in-memory state only (no browser persistence).
  // Only restore if user explicitly opted in during this session.
  useEffect(() => {
    try {
      if (typeof window !== "undefined") {
        // Clean up any legacy localStorage
        window.localStorage?.removeItem("ridoh_autism_intake_draft");

        const hasOptedIn = window.sessionStorage?.getItem(DRAFT_OPTIN_KEY) === "true";
        if (hasOptedIn) {
          setAllowSessionDraft(true);
          const saved = window.sessionStorage?.getItem(DRAFT_SESSION_KEY);
          if (saved) {
            const parsed = JSON.parse(saved);
            if (parsed) {
              setFormData((prev) => ({ ...prev, ...parsed }));
            }
          }
        }
      }
    } catch {}
  }, []);

  const saveDraft = (updated: AutismIntakeData) => {
    setFormData(updated);
    if (allowSessionDraft && typeof window !== "undefined") {
      try {
        window.sessionStorage?.setItem(DRAFT_SESSION_KEY, JSON.stringify(updated));
      } catch {}
    }
  };

  const toggleSessionDraft = (enabled: boolean) => {
    setAllowSessionDraft(enabled);
    if (typeof window !== "undefined") {
      try {
        if (enabled) {
          window.sessionStorage?.setItem(DRAFT_OPTIN_KEY, "true");
          window.sessionStorage?.setItem(DRAFT_SESSION_KEY, JSON.stringify(formData));
        } else {
          window.sessionStorage?.removeItem(DRAFT_OPTIN_KEY);
          window.sessionStorage?.removeItem(DRAFT_SESSION_KEY);
        }
      } catch {}
    }
  };

  const handleClearDraft = () => {
    if (confirm("Are you sure you want to clear your current form responses? All entered answers will be reset.")) {
      try {
        if (typeof window !== "undefined") {
          window.sessionStorage?.removeItem(DRAFT_SESSION_KEY);
          window.sessionStorage?.removeItem(DRAFT_OPTIN_KEY);
          window.localStorage?.removeItem("ridoh_autism_intake_draft");
        }
      } catch {}
      setFormData(INITIAL_FORM_DATA);
      setCurrentStep(0);
      setFiles([]);
      setFieldErrors({});
      setDraftClearedNotice(true);
      setTimeout(() => setDraftClearedNotice(false), 4000);
    }
  };

  const handleCheckboxToggle = (
    fieldKey: keyof AutismIntakeData,
    value: string
  ) => {
    const list = ((formData[fieldKey] as string[]) || []) as string[];
    const nextList = list.includes(value)
      ? list.filter((item) => item !== value)
      : [...list, value];
    saveDraft({ ...formData, [fieldKey]: nextList });
  };

  // Format WhatsApp numbers into international display representation
  const formatDisplayPhone = (raw: string): string => {
    if (!raw) return "";
    const trimmed = raw.trim();
    let digits = trimmed.replace(/[^\d+]/g, "");

    // Handle Nigerian local format e.g. 080... or 070... -> +234 80...
    if (digits.startsWith("0") && digits.length === 11) {
      digits = "+234" + digits.slice(1);
    } else if (!digits.startsWith("+") && (digits.length === 10 || digits.length === 11)) {
      digits = "+234" + (digits.startsWith("0") ? digits.slice(1) : digits);
    }

    if (digits.startsWith("+234") && digits.length === 14) {
      return `+234 ${digits.slice(4, 7)} ${digits.slice(7, 10)} ${digits.slice(10)}`;
    }
    return trimmed;
  };

  const validateTextName = (name: string, label: string): string | null => {
    if (!name || !name.trim()) return `${label} is required.`;
    const clean = name.trim();
    if (clean.length < 2) return `${label} must be at least 2 characters.`;
    if (!/[a-zA-ZÀ-ÿ]/.test(clean)) return `${label} must contain letters.`;
    if (/[\[\]<>{};=*_]/.test(clean)) return `${label} contains invalid special characters.`;
    return null;
  };

  const validatePhoneInput = (phone: string): string | null => {
    if (!phone || !phone.trim()) return "WhatsApp phone number is required.";
    const clean = phone.trim();
    const digits = clean.replace(/\D/g, "");
    if (digits.length < 10) {
      return "Please enter a complete phone number with area or country code (at least 10 digits).";
    }
    if (digits.length > 15) {
      return "Phone number exceeds maximum length (15 digits).";
    }
    if (!/^[+0-9\s().-]+$/.test(clean)) {
      return "Phone number contains invalid characters.";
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

      const phoneErr = validatePhoneInput(formData.whatsappNumber);
      if (phoneErr) errors.whatsappNumber = phoneErr;

      const emailErr = validateEmailInput(formData.emailAddress);
      if (emailErr) errors.emailAddress = emailErr;

      if (!formData.relationshipToChild.trim()) errors.relationshipToChild = "Relationship to child is required.";
    }

    if (currentStep === 1) {
      const childErr = validateTextName(formData.childFullName, "Child's full name");
      if (childErr) errors.childFullName = childErr;

      if (!formData.dateOfBirth) errors.dateOfBirth = "Child's date of birth is required.";
      if (!formData.currentAge.trim()) errors.currentAge = "Child's current age is required.";
    }

    if (currentStep === finalStepIndex) {
      if (!formData.termsAcknowledged) errors.termsAcknowledged = "You must acknowledge program terms.";
      if (!formData.typedSignature.trim()) errors.typedSignature = "Typed confirmation signature is required.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNext = () => {
    if (validateCurrentStep()) {
      setCurrentStep((prev) => Math.min(prev + 1, activeSections.length - 1));
      window.scrollTo({ top: document.getElementById("autism-intake-container")?.offsetTop || 0, behavior: "smooth" });
    }
  };

  const handlePrev = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 0));
    window.scrollTo({ top: document.getElementById("autism-intake-container")?.offsetTop || 0, behavior: "smooth" });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedList = Array.from(e.target.files);
      const oversized = selectedList.filter((f) => f.size > 4 * 1024 * 1024);
      if (oversized.length > 0) {
        alert(
          `Attachment "${oversized[0].name}" exceeds the 4MB limit. For larger evaluation files or video recordings, please share them directly with our clinical team via WhatsApp.`
        );
      }
      const validFiles = selectedList.filter((f) => f.size <= 4 * 1024 * 1024);
      setFiles((prev) => {
        const combined = [...prev, ...validFiles];
        const totalSize = combined.reduce((acc, f) => acc + f.size, 0);
        if (totalSize > 4.5 * 1024 * 1024) {
          alert("Total attachment size exceeds the 4.5MB batch limit. Please remove some attachments or send them via WhatsApp.");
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
              : `Server returned HTTP ${res.status}. Please check your connection or reach RIDOH via WhatsApp.`,
          code: `HTTP_${res.status}`,
        };
      }

      setSubmissionResult(data);

      if (data.success) {
        if (typeof window !== "undefined") {
          sessionStorage.removeItem(DRAFT_SESSION_KEY);
          sessionStorage.removeItem(DRAFT_OPTIN_KEY);
          localStorage.removeItem("ridoh_autism_intake_draft");
        }
      }
    } catch (err: any) {
      setSubmissionResult({
        success: false,
        message:
          err?.message && !err.message.includes("JSON")
            ? `Submission error: ${err.message}. Please check your connection or contact RIDOH via WhatsApp.`
            : "Network communication error. Please check your connection and retry or reach RIDOH on WhatsApp.",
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
          <CheckCircle2 className="w-10 h-10 stroke-[2.5]" />
        </div>

        <div className="space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
            Assessment Submitted &amp; Recorded
          </span>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-ridoh-navy">
            Assessment Successfully Submitted!
          </h3>
          <p className="text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
            Thank you for completing and signing the clinical assessment for the{" "}
            <span className="font-bold text-emerald-900">
              {isCoreHolistic ? "Core Holistic Program" : "Premium Personalized Autism Care Program"}
            </span>.
            Your submission has been securely saved for the RIDOH clinical team.
          </p>
        </div>

        {/* Reference details box */}
        <div className="p-5 rounded-2xl bg-[#fafcfa] border border-emerald-200 text-xs text-left max-w-lg mx-auto space-y-2">
          <div className="flex justify-between items-center py-1 border-b border-slate-100">
            <span className="text-slate-500 font-medium">Submission Reference:</span>
            <span className="font-mono font-bold text-ridoh-navy bg-slate-100 px-2 py-0.5 rounded">
              {submissionResult.intakeId}
            </span>
          </div>
          <div className="flex justify-between items-center py-1 border-b border-slate-100">
            <span className="text-slate-500 font-medium">Program Selected:</span>
            <span className="font-semibold text-slate-800">
              {isCoreHolistic ? "Core Holistic Program" : "Premium Personalized Autism Care Program"}
            </span>
          </div>
          <div className="flex justify-between items-center py-1 border-b border-slate-100">
            <span className="text-slate-500 font-medium">Child&apos;s Full Name:</span>
            <span className="font-semibold text-slate-800">{formData.childFullName}</span>
          </div>
          <div className="flex justify-between items-center py-1 border-b border-slate-100">
            <span className="text-slate-500 font-medium">Parent / Guardian:</span>
            <span className="font-semibold text-slate-800">{formData.parentFullName}</span>
          </div>
          <div className="flex justify-between items-center py-1">
            <span className="text-slate-500 font-medium">Registered WhatsApp:</span>
            <span className="font-mono font-semibold text-emerald-800">{formattedPhone}</span>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 text-xs text-slate-600 max-w-lg mx-auto leading-relaxed">
          Please keep your submission reference (<strong className="font-mono text-ridoh-navy">{submissionResult.intakeId}</strong>) for your records. Our dedicated clinical coordinator and doctor will review your submitted assessment and reach out via WhatsApp at{" "}
          <span className="font-semibold text-slate-900">{formattedPhone}</span> to discuss the next steps.
        </div>
      </div>
    );
  }

  return (
    <div
      id="autism-intake-container"
      className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden"
    >
      {/* Banner */}
      <div className="bg-ridoh-navy p-6 sm:p-8 text-white relative overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-25 pointer-events-none"
          style={{
            backgroundImage: isCoreHolistic
              ? "url('/images/programmes/core-holistic-program.jpg')"
              : "url('/images/programmes/premium-autism-care.jpg')",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-ridoh-navy/95 via-ridoh-navy/85 to-ridoh-navy/70 pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center md:text-left">
            <span className="inline-block px-3 py-0.5 rounded-full bg-emerald-600 text-[10px] font-bold uppercase tracking-wider text-white">
              {isCoreHolistic ? "Core Holistic Program Assessment" : "Clinical Digital Intake & Assessment"}
            </span>
            <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              {isCoreHolistic ? "Core Holistic Program" : "Premium Personalized Autism Care Program"}
            </h3>
            <p className="text-xs text-slate-300">
              {isCoreHolistic ? (
                <>
                  Package: <span className="font-semibold text-white">Three-Phase Package Structured Support</span> • <span className="text-emerald-300 font-semibold">12-Section Parent &amp; Child Assessment</span>
                </>
              ) : (
                <>
                  Duration: <span className="font-semibold text-white">3 Months</span> • <span className="text-emerald-300 font-semibold">Complete, Review, Sign &amp; Submit Online</span>
                </>
              )}
            </p>
          </div>

          <div className="text-right text-xs bg-white/10 px-4 py-2 rounded-xl backdrop-blur-xs border border-white/15">
            <span className="block text-slate-300">Progress</span>
            <span className="text-base font-bold text-emerald-300">
              Section {currentStep + 1} of {activeSections.length}
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="relative z-10 w-full bg-slate-700/60 rounded-full h-1.5 mt-6 overflow-hidden">
          <div
            className="bg-emerald-400 h-1.5 rounded-full transition-all duration-300"
            style={{ width: `${((currentStep + 1) / activeSections.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Step Pills Navigation */}
      <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 overflow-x-auto flex items-center gap-2 text-xs scrollbar-none">
        {activeSections.map((name, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => {
              if (idx < currentStep || validateCurrentStep()) {
                setCurrentStep(idx);
              }
            }}
            className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-all ${
              idx === currentStep
                ? "bg-ridoh-navy text-white font-bold shadow-xs"
                : idx < currentStep
                ? "bg-emerald-100 text-emerald-800"
                : "bg-white text-slate-500 border border-slate-200"
            }`}
          >
            {name}
          </button>
        ))}
      </div>

      {/* Session Security & Privacy Controls Strip */}
      <div className="px-6 py-2.5 bg-slate-50 border-b border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={allowSessionDraft}
            onChange={(e) => toggleSessionDraft(e.target.checked)}
            className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
          />
          <span className="text-[11px] text-slate-700">
            <strong>Save responses in browser session</strong> (Kept in memory while tab is open; do not enable on public or shared devices)
          </span>
        </label>
        <div className="flex items-center gap-3">
          {draftClearedNotice && (
            <span className="text-emerald-700 font-semibold text-[11px] animate-fadeIn">Form responses reset!</span>
          )}
          <button
            type="button"
            onClick={handleClearDraft}
            className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-red-600 transition-colors cursor-pointer"
            title="Reset all entered responses"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Clear Responses</span>
          </button>
        </div>
      </div>

      {/* Main Form Body */}
      <div className="p-6 sm:p-10">
        <form onSubmit={handleSubmit} className="space-y-6">

          {/* SECTION 1: PARENT / GUARDIAN INFORMATION */}
          {currentStep === 0 && (
            <div className="space-y-5 animate-fadeIn">
              <div className="border-b border-slate-100 pb-3">
                <h4 className="text-lg font-bold text-ridoh-navy">
                  Section 1: Parent / Guardian Information
                </h4>
                <p className="text-xs text-slate-500">
                  Please provide primary parent or legal guardian contact details.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    1. Parent / Guardian Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.parentFullName}
                    onChange={(e) => saveDraft({ ...formData, parentFullName: e.target.value })}
                    placeholder="e.g. Maryam Adeleke"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                  {fieldErrors.parentFullName && (
                    <p className="text-xs text-red-600 mt-1">{fieldErrors.parentFullName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    2. Relationship to Child <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.relationshipToChild}
                    onChange={(e) => saveDraft({ ...formData, relationshipToChild: e.target.value })}
                    placeholder="e.g. Mother, Father, Guardian"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    3. WhatsApp Number (Include Country Code) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={formData.whatsappNumber}
                    onChange={(e) => saveDraft({ ...formData, whatsappNumber: e.target.value })}
                    placeholder="+234 801 234 5678 or 0801 234 5678"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                  {fieldErrors.whatsappNumber ? (
                    <p className="text-xs text-red-600 mt-1">{fieldErrors.whatsappNumber}</p>
                  ) : (
                    <p className="text-[11px] text-slate-500 mt-1">
                      Enter complete mobile number (min. 10 digits). Nigerian local numbers (e.g. 080...) are automatically formatted.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    4. Alternative Phone Number
                  </label>
                  <input
                    type="tel"
                    value={formData.altPhoneNumber || ""}
                    onChange={(e) => saveDraft({ ...formData, altPhoneNumber: e.target.value })}
                    placeholder="e.g. 0814 225 1274"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    5. Email Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.emailAddress || ""}
                    onChange={(e) => saveDraft({ ...formData, emailAddress: e.target.value })}
                    placeholder="parent@example.com"
                    className={`w-full px-4 py-2.5 rounded-xl border text-sm focus:ring-2 focus:ring-emerald-500 ${
                      fieldErrors.emailAddress ? "border-red-400" : "border-slate-300"
                    }`}
                  />
                  {fieldErrors.emailAddress && (
                    <p className="text-xs text-red-600 mt-1">{fieldErrors.emailAddress}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    6. Country of Residence
                  </label>
                  <input
                    type="text"
                    value={formData.countryOfResidence}
                    onChange={(e) => saveDraft({ ...formData, countryOfResidence: e.target.value })}
                    placeholder="Nigeria"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    7. State / City
                  </label>
                  <input
                    type="text"
                    value={formData.stateCity}
                    onChange={(e) => saveDraft({ ...formData, stateCity: e.target.value })}
                    placeholder="e.g. Ikeja, Lagos"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    8. Preferred Consultation Mode
                  </label>
                  <div className="grid grid-cols-2 gap-3 mt-1">
                    {(["Physical", "Online"] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() =>
                          saveDraft({
                            ...formData,
                            preferredConsultation: mode,
                            preferredClinicLocation:
                              mode === "Physical"
                                ? OFFICIAL_CLINIC_ADDRESS
                                : "",
                          })
                        }
                        className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                          formData.preferredConsultation === mode
                            ? "bg-emerald-50 border-emerald-600 text-emerald-950"
                            : "bg-white border-slate-200 text-slate-600"
                        }`}
                      >
                        {mode === "Physical" ? "🏢 Physical (Lagos Clinic)" : "💻 Online (Virtual Call)"}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Conditional Follow-up: Clinic Location shown when Physical consultation is selected */}
              {formData.preferredConsultation === "Physical" && (
                <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-200 space-y-2 animate-fadeIn">
                  <label className="block text-xs font-bold text-ridoh-navy uppercase">
                    9. Physical Clinic Location
                  </label>
                  <div className="flex items-center gap-2.5 p-3 rounded-xl border bg-white border-emerald-600 text-emerald-950 shadow-2xs text-xs font-semibold">
                    <input
                      type="radio"
                      name="preferredClinicLocation"
                      checked
                      readOnly
                      className="text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>{OFFICIAL_CLINIC_ADDRESS}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SECTION 2: CHILD'S INFORMATION */}
          {currentStep === 1 && (
            <div className="space-y-5 animate-fadeIn">
              <div className="border-b border-slate-100 pb-3">
                <h4 className="text-lg font-bold text-ridoh-navy">
                  Section 2: Child’s Information
                </h4>
                <p className="text-xs text-slate-500">
                  Essential demographic details for clinical profiling.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    1. Child’s Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.childFullName}
                    onChange={(e) => saveDraft({ ...formData, childFullName: e.target.value })}
                    placeholder="e.g. Daniel Adeleke"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                  {fieldErrors.childFullName && (
                    <p className="text-xs text-red-600 mt-1">{fieldErrors.childFullName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    2. Date of Birth <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.dateOfBirth}
                    onChange={(e) => saveDraft({ ...formData, dateOfBirth: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    3. Current Age <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.currentAge}
                    onChange={(e) => saveDraft({ ...formData, currentAge: e.target.value })}
                    placeholder="e.g. 4 years 2 months"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    4. Sex
                  </label>
                  <select
                    value={formData.sex}
                    onChange={(e) => saveDraft({ ...formData, sex: e.target.value as any })}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="">Select Sex</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    5. Current Weight (if known)
                  </label>
                  <input
                    type="text"
                    value={formData.currentWeight || ""}
                    onChange={(e) => saveDraft({ ...formData, currentWeight: e.target.value })}
                    placeholder="e.g. 18 kg"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    6. Current Height (if known)
                  </label>
                  <input
                    type="text"
                    value={formData.currentHeight || ""}
                    onChange={(e) => saveDraft({ ...formData, currentHeight: e.target.value })}
                    placeholder="e.g. 104 cm"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    7. Does the child attend school?
                  </label>
                  <div className="flex items-center gap-4 mt-1 mb-2">
                    <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="radio"
                        name="attendsSchoolToggle"
                        checked={formData.attendsSchool !== "No"}
                        onChange={() =>
                          saveDraft({
                            ...formData,
                            attendsSchool:
                              formData.attendsSchool === "No" ? "Yes" : formData.attendsSchool,
                          })
                        }
                        className="text-emerald-600 focus:ring-emerald-500"
                      />
                      <span>Yes</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="radio"
                        name="attendsSchoolToggle"
                        checked={formData.attendsSchool === "No"}
                        onChange={() => saveDraft({ ...formData, attendsSchool: "No" })}
                        className="text-emerald-600 focus:ring-emerald-500"
                      />
                      <span>No (Not currently enrolled)</span>
                    </label>
                  </div>
                  {/* Conditional Follow-up: Only show school type if child attends school */}
                  {formData.attendsSchool !== "No" && (
                    <input
                      type="text"
                      value={formData.attendsSchool === "Yes" ? "" : formData.attendsSchool}
                      onChange={(e) =>
                        saveDraft({ ...formData, attendsSchool: e.target.value || "Yes" })
                      }
                      placeholder="State school type (e.g. Mainstream nursery with shadow teacher, Special Ed)"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500 animate-fadeIn"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    8. Who is the child’s primary caregiver?
                  </label>
                  <input
                    type="text"
                    value={formData.primaryCaregiver}
                    onChange={(e) => saveDraft({ ...formData, primaryCaregiver: e.target.value })}
                    placeholder="e.g. Mother and nanny"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* SECTION 3: DIAGNOSIS & DEVELOPMENTAL HISTORY */}
          {currentStep === 2 && (
            <div className="space-y-5 animate-fadeIn">
              <div className="border-b border-slate-100 pb-3">
                <h4 className="text-lg font-bold text-ridoh-navy">
                  Section 3: Diagnosis &amp; Developmental History
                </h4>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  1. Has your child received an autism diagnosis?
                </label>
                <div className="flex flex-wrap gap-3">
                  {(["Yes", "No", "Assessment pending"] as const).map((status) => (
                    <label key={status} className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="radio"
                        name="autismDiagnosis"
                        checked={formData.autismDiagnosis === status}
                        onChange={() => saveDraft({ ...formData, autismDiagnosis: status })}
                        className="text-emerald-600 focus:ring-emerald-500"
                      />
                      <span>{status}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Conditional Follow-up: Only ask who made the diagnosis and support level if diagnosis is 'Yes' or 'Assessment pending' */}
              {formData.autismDiagnosis !== "No" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 p-4 rounded-2xl bg-slate-50 border border-slate-200/80 animate-fadeIn">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                      2. Who made the diagnosis / assessment, and when?
                    </label>
                    <input
                      type="text"
                      value={formData.diagnosingProfessional || ""}
                      onChange={(e) => saveDraft({ ...formData, diagnosingProfessional: e.target.value })}
                      placeholder="e.g. Paediatric Neurologist at LUTH, March 2025"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                      3. Level of support needs communicated
                    </label>
                    <input
                      type="text"
                      value={formData.supportLevelCommunicated || ""}
                      onChange={(e) => saveDraft({ ...formData, supportLevelCommunicated: e.target.value })}
                      placeholder="e.g. Level 2, Moderate support, or Not specified"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  4. At what age did you first notice developmental differences?
                </label>
                <input
                  type="text"
                  value={formData.ageFirstNoticedDifferences}
                  onChange={(e) => saveDraft({ ...formData, ageFirstNoticedDifferences: e.target.value })}
                  placeholder="e.g. Around 18 months"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  5. Was your child previously meeting developmental milestones? Please describe.
                </label>
                <textarea
                  rows={2}
                  value={formData.previouslyMeetingMilestones}
                  onChange={(e) => saveDraft({ ...formData, previouslyMeetingMilestones: e.target.value })}
                  placeholder="Describe early babbling, walking, eye contact..."
                  className="w-full px-4 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  6. Has your child lost any previously acquired skills?
                </label>
                <div className="flex gap-4 mb-2">
                  {(["Yes", "No"] as const).map((opt) => (
                    <label key={opt} className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="radio"
                        name="lostSkills"
                        checked={formData.lostSkills === opt}
                        onChange={() => saveDraft({ ...formData, lostSkills: opt })}
                        className="text-emerald-600 focus:ring-emerald-500"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
                {formData.lostSkills === "Yes" && (
                  <textarea
                    rows={2}
                    value={formData.lostSkillsExplanation || ""}
                    onChange={(e) => saveDraft({ ...formData, lostSkillsExplanation: e.target.value })}
                    placeholder="Please explain what skills were lost and around what age..."
                    className="w-full px-4 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  7. Other diagnosed conditions or developmental concerns
                </label>
                <input
                  type="text"
                  value={formData.otherDiagnosedConditions || ""}
                  onChange={(e) => saveDraft({ ...formData, otherDiagnosedConditions: e.target.value })}
                  placeholder="e.g. Speech delay, ADHD, sensory processing, none"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
          )}

          {/* SECTION 4: CURRENT DEVELOPMENTAL PROFILE */}
          {currentStep === 3 && (
            <div className="space-y-6 animate-fadeIn">
              <div className="border-b border-slate-100 pb-3">
                <h4 className="text-lg font-bold text-ridoh-navy">
                  Section 4: Current Developmental Profile
                </h4>
                <p className="text-xs text-slate-500">
                  Select all patterns that apply to your child.
                </p>
              </div>

              {/* A. Speech & Communication */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                <h5 className="text-sm font-bold text-ridoh-navy">
                  A. Speech &amp; Communication
                </h5>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    "Does not use spoken words",
                    "Uses single words",
                    "Uses phrases / sentences",
                    "Communicates basic needs",
                    "Responds to name",
                    "Follows simple instructions",
                    "Points or uses gestures",
                    "Uses AAC / communication device",
                  ].map((opt) => (
                    <label
                      key={opt}
                      className="flex items-center gap-2.5 p-2 rounded-lg bg-white border border-slate-200/80 text-xs cursor-pointer hover:border-emerald-400"
                    >
                      <input
                        type="checkbox"
                        checked={formData.speechPatterns.includes(opt)}
                        onChange={() => handleCheckboxToggle("speechPatterns", opt)}
                        className="rounded text-emerald-600 focus:ring-emerald-500"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
                <input
                  type="text"
                  value={formData.speechDetails || ""}
                  onChange={(e) => saveDraft({ ...formData, speechDetails: e.target.value })}
                  placeholder="Additional details about communication..."
                  className="w-full px-4 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                />
              </div>

              {/* B. Social Interaction */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                <h5 className="text-sm font-bold text-ridoh-navy">
                  B. Social Interaction
                </h5>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    "Eye contact / shared attention",
                    "Responds to social interaction",
                    "Plays alongside / with other children",
                    "Shows affection",
                    "Shares interests with others",
                    "Needs support with social interaction",
                  ].map((opt) => (
                    <label
                      key={opt}
                      className="flex items-center gap-2.5 p-2 rounded-lg bg-white border border-slate-200/80 text-xs cursor-pointer hover:border-emerald-400"
                    >
                      <input
                        type="checkbox"
                        checked={formData.socialPatterns.includes(opt)}
                        onChange={() => handleCheckboxToggle("socialPatterns", opt)}
                        className="rounded text-emerald-600 focus:ring-emerald-500"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
                <input
                  type="text"
                  value={formData.socialDetails || ""}
                  onChange={(e) => saveDraft({ ...formData, socialDetails: e.target.value })}
                  placeholder="Additional details about social interaction..."
                  className="w-full px-4 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                />
              </div>

              {/* C. Behaviour & Sensory Patterns */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                <h5 className="text-sm font-bold text-ridoh-navy">
                  C. Behaviour &amp; Sensory Patterns
                </h5>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    "Frequent distress / meltdowns",
                    "Repetitive movements or behaviours",
                    "Sensitivity to sounds",
                    "Sensitivity to light / touch / textures",
                    "Difficulty with changes in routine",
                    "Wandering / running away",
                    "Aggression",
                    "Self-injurious behaviour",
                  ].map((opt) => (
                    <label
                      key={opt}
                      className="flex items-center gap-2.5 p-2 rounded-lg bg-white border border-slate-200/80 text-xs cursor-pointer hover:border-emerald-400"
                    >
                      <input
                        type="checkbox"
                        checked={formData.behaviourPatterns.includes(opt)}
                        onChange={() => handleCheckboxToggle("behaviourPatterns", opt)}
                        className="rounded text-emerald-600 focus:ring-emerald-500"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
                <textarea
                  rows={2}
                  value={formData.behaviourDetails || ""}
                  onChange={(e) => saveDraft({ ...formData, behaviourDetails: e.target.value })}
                  placeholder="Please describe triggers, frequency, safety concerns or other observations..."
                  className="w-full px-4 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                />
              </div>
            </div>
          )}

          {/* SECTION 5: MEDICAL HISTORY & CURRENT HEALTH */}
          {currentStep === 4 && (
            <div className="space-y-5 animate-fadeIn">
              <div className="border-b border-slate-100 pb-3">
                <h4 className="text-lg font-bold text-ridoh-navy">
                  Section 5: Medical History &amp; Current Health
                </h4>
                <p className="text-xs text-slate-500">
                  Select any historical or current health indicators.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  "Seizures / convulsions",
                  "Constipation",
                  "Diarrhoea",
                  "Bloating / abdominal discomfort",
                  "Food allergy / intolerance",
                  "Sleep difficulties",
                  "Frequent infections",
                  "Feeding difficulties",
                  "Other diagnosed gastrointestinal condition",
                  "Previous hospitalisation",
                  "Previous surgery",
                ].map((opt) => (
                  <label
                    key={opt}
                    className="flex items-center gap-2.5 p-2 rounded-lg bg-slate-50 border border-slate-200/80 text-xs cursor-pointer hover:border-emerald-400"
                  >
                    <input
                      type="checkbox"
                      checked={formData.medicalConditions.includes(opt)}
                      onChange={() => handleCheckboxToggle("medicalConditions", opt)}
                      className="rounded text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>

              {/* Conditional Follow-up: Only show details textarea if one or more medical conditions are checked */}
              {formData.medicalConditions.length > 0 && (
                <div className="p-4 rounded-2xl bg-emerald-50/40 border border-emerald-200 animate-fadeIn">
                  <label className="block text-xs font-bold text-ridoh-navy uppercase mb-1">
                    1. Details for Selected Conditions ({formData.medicalConditions.length}), Including Dates Where Known
                  </label>
                  <textarea
                    rows={2}
                    value={formData.medicalDetails || ""}
                    onChange={(e) => saveDraft({ ...formData, medicalDetails: e.target.value })}
                    placeholder="Provide specific details regarding the medical conditions selected above..."
                    className="w-full px-4 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    2. Current Medications (Name, Dose, Frequency, Reason)
                  </label>
                  <textarea
                    rows={2}
                    value={formData.currentMedications || ""}
                    onChange={(e) => saveDraft({ ...formData, currentMedications: e.target.value })}
                    placeholder="List all prescription medications or write 'None'..."
                    className="w-full px-4 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    3. Current Supplements / Herbal Products
                  </label>
                  <textarea
                    rows={2}
                    value={formData.currentSupplements || ""}
                    onChange={(e) => saveDraft({ ...formData, currentSupplements: e.target.value })}
                    placeholder="List vitamins, cod liver oil, probiotics, herbs..."
                    className="w-full px-4 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    4. Known Allergies or Adverse Reactions
                  </label>
                  <input
                    type="text"
                    value={formData.knownAllergies || ""}
                    onChange={(e) => saveDraft({ ...formData, knownAllergies: e.target.value })}
                    placeholder="e.g. Dairy, gluten, antibiotics, none"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    5. Primary Doctor / Specialist &amp; Contact (Optional)
                  </label>
                  <input
                    type="text"
                    value={formData.primaryDoctorDetails || ""}
                    onChange={(e) => saveDraft({ ...formData, primaryDoctorDetails: e.target.value })}
                    placeholder="e.g. Dr. Okafor (Paediatrician, Ikeja)"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {/* SECTION 6: NUTRITION & DAILY ROUTINE */}
          {currentStep === 5 && (
            <div className="space-y-4 animate-fadeIn">
              <div className="border-b border-slate-100 pb-3">
                <h4 className="text-lg font-bold text-ridoh-navy">
                  Section 6: Nutrition &amp; Daily Routine
                </h4>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  1. Describe a typical day of meals and snacks
                </label>
                <textarea
                  rows={2}
                  value={formData.typicalMeals}
                  onChange={(e) => saveDraft({ ...formData, typicalMeals: e.target.value })}
                  placeholder="Breakfast, lunch, dinner, snacks..."
                  className="w-full px-4 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    2. Foods the child prefers
                  </label>
                  <input
                    type="text"
                    value={formData.preferredFoods}
                    onChange={(e) => saveDraft({ ...formData, preferredFoods: e.target.value })}
                    placeholder="e.g. Rice, chicken, crunchy textures..."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    3. Foods the child refuses or avoids
                  </label>
                  <input
                    type="text"
                    value={formData.refusedFoods}
                    onChange={(e) => saveDraft({ ...formData, refusedFoods: e.target.value })}
                    placeholder="e.g. Vegetables, slippery foods, meats..."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  4. Does the child have a restricted or selective diet?
                </label>
                <div className="flex items-center gap-4 mt-1 mb-2">
                  {(["Yes", "No"] as const).map((opt) => (
                    <label key={opt} className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="radio"
                        name="hasSelectiveDiet"
                        checked={(formData.hasSelectiveDiet || (formData.selectiveDietExplanation ? "Yes" : "No")) === opt}
                        onChange={() =>
                          saveDraft({
                            ...formData,
                            hasSelectiveDiet: opt,
                            selectiveDietExplanation: opt === "No" ? "" : formData.selectiveDietExplanation,
                          })
                        }
                        className="text-emerald-600 focus:ring-emerald-500"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
                {(formData.hasSelectiveDiet === "Yes" || Boolean(formData.selectiveDietExplanation)) && (
                  <input
                    type="text"
                    value={formData.selectiveDietExplanation || ""}
                    onChange={(e) =>
                      saveDraft({
                        ...formData,
                        hasSelectiveDiet: "Yes",
                        selectiveDietExplanation: e.target.value,
                      })
                    }
                    placeholder="Please explain the restricted or selective diet (e.g. accepts less than 10 foods)..."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm animate-fadeIn"
                  />
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    5. Typical daily water intake (if known)
                  </label>
                  <input
                    type="text"
                    value={formData.dailyWaterIntake || ""}
                    onChange={(e) => saveDraft({ ...formData, dailyWaterIntake: e.target.value })}
                    placeholder="e.g. 500ml, 1 litre, drinks mostly juices..."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    6. Bowel movement frequency and any concerns
                  </label>
                  <input
                    type="text"
                    value={formData.bowelHabits}
                    onChange={(e) => saveDraft({ ...formData, bowelHabits: e.target.value })}
                    placeholder="e.g. Daily, every 3 days (straining), loose stools..."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    7. Usual bedtime, wake-up time and total sleep
                  </label>
                  <input
                    type="text"
                    value={formData.sleepRoutine}
                    onChange={(e) => saveDraft({ ...formData, sleepRoutine: e.target.value })}
                    placeholder="e.g. Sleep at 10pm, wake at 6am (wakes during night)"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    8. Physical activity / play and screen-time routine
                  </label>
                  <input
                    type="text"
                    value={formData.screenTimeRoutine}
                    onChange={(e) => saveDraft({ ...formData, screenTimeRoutine: e.target.value })}
                    placeholder="e.g. Outdoor play 1hr, tablet screen time 2hrs/day"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {/* SECTION 7: PREVIOUS & CURRENT INTERVENTIONS */}
          {currentStep === 6 && (
            <div className="space-y-5 animate-fadeIn">
              <div className="border-b border-slate-100 pb-3">
                <h4 className="text-lg font-bold text-ridoh-navy">
                  Section 7: Previous &amp; Current Interventions
                </h4>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-2">
                  Select all services or interventions received:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    "Speech and language therapy",
                    "Occupational therapy",
                    "Behavioural / developmental support",
                    "Physiotherapy",
                    "Feeding therapy",
                    "Medical treatment",
                    "Nutritional support",
                    "Other",
                  ].map((opt) => (
                    <label
                      key={opt}
                      className="flex items-center gap-2.5 p-2 rounded-lg bg-slate-50 border border-slate-200/80 text-xs cursor-pointer hover:border-emerald-400"
                    >
                      <input
                        type="checkbox"
                        checked={formData.interventionsReceived.includes(opt)}
                        onChange={() => handleCheckboxToggle("interventionsReceived", opt)}
                        className="rounded text-emerald-600 focus:ring-emerald-500"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Conditional Follow-up: Only reveal current services & helpful/unhelpful questions when at least one intervention is selected */}
              {formData.interventionsReceived.length > 0 && (
                <div className="space-y-4 p-4 rounded-2xl bg-slate-50 border border-slate-200/80 animate-fadeIn">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                      1. Current services &amp; how often received
                    </label>
                    <textarea
                      rows={2}
                      value={formData.currentInterventionsDetails || ""}
                      onChange={(e) => saveDraft({ ...formData, currentInterventionsDetails: e.target.value })}
                      placeholder="e.g. Speech therapy 2x weekly, OT once weekly..."
                      className="w-full px-4 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        2. What has been helpful so far?
                      </label>
                      <textarea
                        rows={2}
                        value={formData.helpfulInterventions || ""}
                        onChange={(e) => saveDraft({ ...formData, helpfulInterventions: e.target.value })}
                        placeholder="Strategies or therapies that produced progress..."
                        className="w-full px-4 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        3. What has not been helpful or caused concern?
                      </label>
                      <textarea
                        rows={2}
                        value={formData.unhelpfulInterventions || ""}
                        onChange={(e) => saveDraft({ ...formData, unhelpfulInterventions: e.target.value })}
                        placeholder="Approaches that caused distress or had no effect..."
                        className="w-full px-4 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  4. Previous assessments or investigations (List available reports)
                </label>
                <input
                  type="text"
                  value={formData.previousAssessmentsList || ""}
                  onChange={(e) => saveDraft({ ...formData, previousAssessmentsList: e.target.value })}
                  placeholder="e.g. Audiology hearing test (normal), EEG (normal), CARS assessment..."
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
          )}

          {/* SECTION 8: PARENT’S PRIORITIES & GOALS */}
          {currentStep === 7 && (
            <div className="space-y-5 animate-fadeIn">
              <div className="border-b border-slate-100 pb-3">
                <h4 className="text-lg font-bold text-ridoh-navy">
                  Section 8: Parent’s Priorities &amp; Goals
                </h4>
                <p className="text-xs text-slate-500">
                  Select the areas that matter most to your family (goals for support &amp; monitoring, not guaranteed outcomes).
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  "Functional communication",
                  "Understanding / following instructions",
                  "Social engagement",
                  "Sleep routine",
                  "Feeding / nutritional variety",
                  "Digestive comfort / regularity",
                  "Emotional and behavioural regulation",
                  "Daily living skills / independence",
                  "School participation",
                  "Other",
                ].map((opt) => (
                  <label
                    key={opt}
                    className="flex items-center gap-2.5 p-2 rounded-lg bg-slate-50 border border-slate-200/80 text-xs cursor-pointer hover:border-emerald-400"
                  >
                    <input
                      type="checkbox"
                      checked={formData.priorityAreas.includes(opt)}
                      onChange={() => handleCheckboxToggle("priorityAreas", opt)}
                      className="rounded text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  1. What is your greatest concern at present?
                </label>
                <textarea
                  rows={2}
                  value={formData.greatestConcern}
                  onChange={(e) => saveDraft({ ...formData, greatestConcern: e.target.value })}
                  placeholder="Share your primary worry or daily struggle..."
                  className="w-full px-4 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  2. What are the three most important goals for the next three months?
                </label>
                <textarea
                  rows={2}
                  value={formData.threeMonthGoals}
                  onChange={(e) => saveDraft({ ...formData, threeMonthGoals: e.target.value })}
                  placeholder="1. Improved eye contact and words&#10;2. Better sleep and less meltdowns&#10;3. Regular daily bowel movements..."
                  className="w-full px-4 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  3. What changes would you consider meaningful progress for your child?
                </label>
                <textarea
                  rows={2}
                  value={formData.meaningfulProgressDefinition}
                  onChange={(e) => saveDraft({ ...formData, meaningfulProgressDefinition: e.target.value })}
                  placeholder="Specific observable changes that would bring relief to your family..."
                  className="w-full px-4 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
          )}

          {/* SECTION 9: FAMILY SUPPORT & PROGRAM PARTICIPATION */}
          {currentStep === 8 && (
            <div className="space-y-5 animate-fadeIn">
              <div className="border-b border-slate-100 pb-3">
                <h4 className="text-lg font-bold text-ridoh-navy">
                  Section 9: Family Support &amp; Program Participation
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    1. Who will implement or support the child’s day-to-day care plan?
                  </label>
                  <input
                    type="text"
                    value={formData.planImplementer}
                    onChange={(e) => saveDraft({ ...formData, planImplementer: e.target.value })}
                    placeholder="e.g. Mother with support from father"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    2. Can a parent / caregiver participate in coaching sessions?
                  </label>
                  <div className="flex gap-4 mt-2">
                    {(["Yes", "No"] as const).map((opt) => (
                      <label key={opt} className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                        <input
                          type="radio"
                          name="canParticipateInCoaching"
                          checked={formData.canParticipateInCoaching === opt}
                          onChange={() => saveDraft({ ...formData, canParticipateInCoaching: opt })}
                          className="text-emerald-600 focus:ring-emerald-500"
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Conditional Follow-up: Only ask preferred review times if parent can participate in coaching/reviews */}
                {formData.canParticipateInCoaching !== "No" && (
                  <div className="animate-fadeIn">
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                      3. Preferred days / times for scheduled reviews
                    </label>
                    <input
                      type="text"
                      value={formData.preferredReviewTimes}
                      onChange={(e) => saveDraft({ ...formData, preferredReviewTimes: e.target.value })}
                      placeholder="e.g. Saturday mornings, or Tuesday evenings"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    4. Do you have reliable internet access for virtual support?
                  </label>
                  <div className="flex gap-4 mt-2">
                    {(["Yes", "No"] as const).map((opt) => (
                      <label key={opt} className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                        <input
                          type="radio"
                          name="hasReliableInternet"
                          checked={formData.hasReliableInternet === opt}
                          onChange={() => saveDraft({ ...formData, hasReliableInternet: opt })}
                          className="text-emerald-600 focus:ring-emerald-500"
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  5. Cultural, dietary, accessibility or practical considerations we should know
                </label>
                <textarea
                  rows={2}
                  value={formData.culturalPracticalConsiderations || ""}
                  onChange={(e) => saveDraft({ ...formData, culturalPracticalConsiderations: e.target.value })}
                  placeholder="Dietary traditions, religious preferences, work schedules..."
                  className="w-full px-4 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  6. Anything else you would like the care team to understand?
                </label>
                <textarea
                  rows={2}
                  value={formData.additionalCareNotes || ""}
                  onChange={(e) => saveDraft({ ...formData, additionalCareNotes: e.target.value })}
                  placeholder="Any other pertinent clinical or family information..."
                  className="w-full px-4 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
          )}

          {/* SECTION 10: SUPPORTING DOCUMENTS */}
          {currentStep === 9 && (
            <div className="space-y-6 animate-fadeIn">
              <div className="border-b border-slate-100 pb-3">
                <h4 className="text-lg font-bold text-ridoh-navy">
                  Section 10: Supporting Documents
                </h4>
                <p className="text-xs text-slate-500">
                  Please share copies where available. Do not delay submitting this form if some documents are unavailable.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-2">
                  Check available documents you have or are uploading:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    "Diagnostic / developmental assessment",
                    "Medical summary",
                    "Recent laboratory / investigation results",
                    "Therapy reports",
                    "Medication / supplement list",
                    "Growth records",
                    "Other relevant records",
                  ].map((opt) => (
                    <label
                      key={opt}
                      className="flex items-center gap-2.5 p-2 rounded-lg bg-slate-50 border border-slate-200/80 text-xs cursor-pointer hover:border-emerald-400"
                    >
                      <input
                        type="checkbox"
                        checked={formData.selectedDocumentTypes.includes(opt)}
                        onChange={() => handleCheckboxToggle("selectedDocumentTypes", opt)}
                        className="rounded text-emerald-600 focus:ring-emerald-500"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Upload Zone */}
              <div className="p-6 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 text-center hover:border-emerald-500 transition-colors">
                <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-800">
                  Click to upload or drag &amp; drop supporting documents
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Accepted formats: PDF, DOCX, JPG, PNG (Max 15MB per file)
                </p>
                <input
                  type="file"
                  multiple
                  accept=".pdf,.docx,.doc,.jpg,.jpeg,.png"
                  onChange={handleFileUpload}
                  className="mt-3 text-xs block mx-auto text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-emerald-100 file:text-emerald-800 hover:file:bg-emerald-200 cursor-pointer"
                />
              </div>

              {/* Uploaded File List */}
              {files.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-700 block">
                    Attached Files ({files.length}):
                  </span>
                  {files.map((file, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-slate-200 text-xs"
                    >
                      <div className="flex items-center gap-2 truncate">
                        <FileCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                        <span className="font-medium text-slate-800 truncate">{file.name}</span>
                        <span className="text-slate-400 text-[10px]">
                          ({Math.round(file.size / 1024)} KB)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFile(idx)}
                        className="text-red-500 hover:text-red-700 p-1"
                        aria-label="Remove file"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* CORE HOLISTIC SECTION 11: CORE HOLISTIC PROGRAM INFORMATION */}
          {isCoreHolistic && currentStep === 10 && (
            <div className="space-y-6 animate-fadeIn">
              <div className="border-b border-slate-100 pb-3">
                <h4 className="text-lg font-bold text-ridoh-navy">
                  Section 11: Core Holistic Program Information
                </h4>
                <p className="text-xs text-slate-500">
                  Review the structured three-phase package components and clinical scope details before proceeding to acknowledgement.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-purple-50/70 border border-purple-200 text-xs text-slate-700 space-y-4 leading-relaxed">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <p className="font-bold text-ridoh-navy text-sm">
                    The RIDOH Core Holistic Program (Three-Phase Package • Structured Support)
                  </p>
                  <span className="px-3 py-1 rounded-full bg-purple-100 text-purple-900 font-bold text-xs">
                    Three-Phase Structured Package
                  </span>
                </div>

                <p className="text-slate-700 font-medium">
                  The RIDOH Core Holistic Program is a structured three-phase autism support package. The program components shown in the program information include:
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 py-1">
                  {CORE_HOLISTIC_COMPONENT_OPTIONS.map((comp) => {
                    const checked = (formData.coreHolisticComponents || []).includes(comp);
                    return (
                      <label
                        key={comp}
                        className={`flex items-center gap-2.5 p-3 rounded-xl border text-xs font-medium cursor-pointer transition-all ${
                          checked
                            ? "bg-white border-purple-500 text-slate-900 shadow-2xs"
                            : "bg-white/60 border-purple-200 text-slate-600 hover:bg-white"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleCheckboxToggle("coreHolisticComponents", comp)}
                          className="w-4 h-4 rounded text-purple-700 focus:ring-purple-500 cursor-pointer"
                        />
                        <span>{comp}</span>
                      </label>
                    );
                  })}
                </div>

                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs leading-relaxed">
                  <strong>Package Scope &amp; Additional Items Notice:</strong> Superfood, camel milk and shipping are arranged separately and are not included in the standard three-phase package. Please ask the RIDOH team to confirm the current written itemization and schedule before enrollment.
                </div>

                <div className="p-3.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs leading-relaxed">
                  <strong>Clinical Suitability Review:</strong> The exact recommendations and suitability of any product or intervention must be reviewed against the child’s age, medical history, allergies and current medications by an appropriately qualified healthcare professional.
                </div>
              </div>
            </div>
          )}

          {/* FINAL STEP: SECTION 11 (PREMIUM) OR SECTION 12 (CORE HOLISTIC) ACKNOWLEDGEMENT */}
          {currentStep === finalStepIndex && (
            <div className="space-y-6 animate-fadeIn">
              <div className="border-b border-slate-100 pb-3">
                <h4 className="text-lg font-bold text-ridoh-navy">
                  {isCoreHolistic
                    ? "Section 12: Review Answers & Parent / Guardian Acknowledgement"
                    : "Section 11: Review Answers & Acknowledgement"}
                </h4>
                <p className="text-xs text-slate-500">
                  Please review your entered answers below, confirm the acknowledgement statements, and sign to submit.
                </p>
              </div>

              {/* Pre-Signature Answer Review Summary */}
              <div className="p-5 rounded-2xl bg-[#f8fafc] border border-slate-200 space-y-4 text-xs">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                  <span className="font-extrabold text-ridoh-navy uppercase tracking-wider text-xs">
                    Review Your Assessment Summary Before Signing
                  </span>
                  <span className="text-[11px] text-emerald-800 font-semibold">
                    Click any section pill above to edit
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-ridoh-navy">1. Parent / Guardian</span>
                      <button
                        type="button"
                        onClick={() => setCurrentStep(0)}
                        className="text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                    <p className="text-slate-700">
                      <strong>Name:</strong> {formData.parentFullName || "Not entered"} ({formData.relationshipToChild || "N/A"})
                    </p>
                    <p className="text-slate-700">
                      <strong>WhatsApp:</strong> {formatDisplayPhone(formData.whatsappNumber) || "Not entered"}
                    </p>
                    <p className="text-slate-700">
                      <strong>Consultation:</strong> {formData.preferredConsultation || "N/A"}
                      {formData.preferredConsultation === "Physical" && formData.preferredClinicLocation
                        ? ` (${formData.preferredClinicLocation})`
                        : ""}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-ridoh-navy">2. Child’s Details</span>
                      <button
                        type="button"
                        onClick={() => setCurrentStep(1)}
                        className="text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                    <p className="text-slate-700">
                      <strong>Child Name:</strong> {formData.childFullName || "Not entered"}
                    </p>
                    <p className="text-slate-700">
                      <strong>DOB / Age:</strong> {formData.dateOfBirth || "N/A"} ({formData.currentAge || "N/A"}) • {formData.sex || "N/A"}
                    </p>
                    <p className="text-slate-700">
                      <strong>Schooling:</strong> {formData.attendsSchool || "N/A"}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-ridoh-navy">3–5. Clinical &amp; Medical Profile</span>
                      <button
                        type="button"
                        onClick={() => setCurrentStep(2)}
                        className="text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                    <p className="text-slate-700">
                      <strong>Autism Diagnosis:</strong> {formData.autismDiagnosis || "N/A"}
                    </p>
                    <p className="text-slate-700">
                      <strong>Developmental Patterns:</strong>{" "}
                      {formData.speechPatterns.length +
                        formData.socialPatterns.length +
                        formData.behaviourPatterns.length}{" "}
                      indicators selected
                    </p>
                    <p className="text-slate-700">
                      <strong>Medical Indicators:</strong>{" "}
                      {formData.medicalConditions.length > 0
                        ? formData.medicalConditions.join(", ")
                        : "None selected"}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-ridoh-navy">8–10. Priorities &amp; Attachments</span>
                      <button
                        type="button"
                        onClick={() => setCurrentStep(7)}
                        className="text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                    <p className="text-slate-700">
                      <strong>Priority Areas:</strong>{" "}
                      {formData.priorityAreas.length > 0
                        ? formData.priorityAreas.join(", ")
                        : "None selected"}
                    </p>
                    <p className="text-slate-700 truncate">
                      <strong>Greatest Concern:</strong> {formData.greatestConcern || "Not specified"}
                    </p>
                    <p className="text-slate-700">
                      <strong>Supporting Files Attached:</strong> {files.length} file(s)
                    </p>
                  </div>
                </div>
              </div>

              {/* Terms Callout */}
              {isCoreHolistic ? (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-2.5 leading-relaxed">
                  <p className="font-bold text-ridoh-navy">
                    Parent / Guardian Acknowledgement Statements:
                  </p>
                  <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                    <li>I have provided information that is accurate and complete to the best of my knowledge.</li>
                    <li>I have disclosed the child’s current medicines, supplements, allergies and relevant medical history.</li>
                    <li>I understand that an individual assessment is required before a care plan is finalized.</li>
                    <li>I understand that superfood, camel milk and shipping are additional costs, unless confirmed otherwise in writing.</li>
                    <li>I understand that this program does not replace necessary medical care, developmental interventions, speech therapy, occupational therapy or specialist services.</li>
                    <li>I understand that no cure or specific clinical outcome is promised and that progress varies between children.</li>
                    <li>I will consult the child’s treating clinician before changing or stopping prescribed treatment.</li>
                  </ul>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-2 leading-relaxed">
                  <p className="font-bold text-ridoh-navy">
                    Assessment Acknowledgement &amp; Clinical Boundaries:
                  </p>
                  <ul className="list-disc pl-5 space-y-1 text-slate-600">
                    <li>No upfront payment is required to complete, sign, and submit this clinical assessment.</li>
                    <li>Program components include comprehensive intake assessment, an individualized three-phase care plan, individual nutrition guidance, parent coaching, a dedicated case coordinator, progress reports and priority virtual support.</li>
                    <li>The care plan is prepared after appropriate assessment by our clinical team and may be adjusted according to the child’s needs and progress.</li>
                    <li>The program does not replace necessary medical care, developmental interventions, speech therapy, occupational therapy or specialist services.</li>
                    <li>No cure or specific clinical outcome is promised. Progress varies between children.</li>
                    <li>I have provided accurate and complete information, including the child’s medications, supplements, allergies and relevant medical history.</li>
                  </ul>
                </div>
              )}

              {/* NDPA Data Protection Notice */}
              <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 text-xs text-blue-950 space-y-1">
                <div className="flex items-center gap-2 font-bold text-blue-900">
                  <ShieldCheck className="w-4 h-4 text-blue-700 flex-shrink-0" />
                  <span>Nigeria Data Protection Act (NDPA) &amp; Clinical Privacy Notice</span>
                </div>
                <p className="text-[11px] text-blue-900 leading-relaxed">
                  Your submitted clinical answers and attached records are encrypted and retained strictly for clinical care by RIDOH Naturopathic Healthcare Ltd. They are never sold, disclosed to third parties, or added to public marketing spreadsheets. You retain the right to request access to or deletion of your submitted records at any time by contacting your assigned case coordinator.
                </p>
              </div>

              {/* Checkbox Acknowledge */}
              <div>
                <label className="flex items-start gap-3 cursor-pointer group">
                  <input
                    type="checkbox"
                    required
                    checked={formData.termsAcknowledged}
                    onChange={(e) => saveDraft({ ...formData, termsAcknowledged: e.target.checked })}
                    className="mt-1 w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                  <span className="text-xs font-medium text-slate-800 leading-relaxed">
                    I have read, understood and accept all the acknowledgement statements and clinical boundaries stated above. <span className="text-red-500">*</span>
                  </span>
                </label>
                {fieldErrors.termsAcknowledged && (
                  <p className="text-xs text-red-600 mt-1">{fieldErrors.termsAcknowledged}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Parent / Guardian Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.ackParentFullName || formData.parentFullName}
                    onChange={(e) => saveDraft({ ...formData, ackParentFullName: e.target.value })}
                    placeholder="Full name as typed confirmation"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Signature (or Typed Confirmation) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.typedSignature}
                    onChange={(e) => saveDraft({ ...formData, typedSignature: e.target.value })}
                    placeholder="Type your full legal name here"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-serif italic"
                  />
                  {fieldErrors.typedSignature && (
                    <p className="text-xs text-red-600 mt-1">{fieldErrors.typedSignature}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    value={formData.signatureDate}
                    onChange={(e) => saveDraft({ ...formData, signatureDate: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              {/* Emergency Callout */}
              <div className="p-4 rounded-2xl bg-red-50 border border-red-200 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div className="text-xs text-red-900 leading-relaxed">
                  <span className="font-bold">URGENT HEALTH CONCERNS:</span> For a seizure, sudden loss of previously acquired skills, serious feeding or hydration problem, breathing difficulty or another urgent medical concern, seek prompt care from an appropriately qualified health professional or emergency service. Do not stop prescribed treatment without speaking with the prescriber.
                </div>
              </div>
            </div>
          )}

          {/* Submission Failure Alert */}
          {submissionResult && !submissionResult.success && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-center gap-3 text-xs text-red-900">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
              <span>{submissionResult.message}</span>
            </div>
          )}

          {/* Stepper Navigation Buttons */}
          <div className="pt-6 border-t border-slate-200 flex items-center justify-between">
            {currentStep > 0 ? (
              <button
                type="button"
                onClick={handlePrev}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous Section</span>
              </button>
            ) : (
              <div />
            )}

            {currentStep < activeSections.length - 1 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl text-xs font-bold text-white bg-ridoh-navy hover:bg-ridoh-navy-light shadow-sm transition-all"
              >
                <span>Continue to {activeSections[currentStep + 1]}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 px-8 py-3 rounded-xl text-sm font-bold text-white bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-400 shadow-md transition-all"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving Your Assessment...</span>
                  </>
                ) : (
                  <>
                    <FileCheck className="w-4 h-4 text-emerald-200" />
                    <span>Sign &amp; Submit Assessment</span>
                  </>
                )}
              </button>
            )}
          </div>

        </form>
      </div>
    </div>
  );
}
