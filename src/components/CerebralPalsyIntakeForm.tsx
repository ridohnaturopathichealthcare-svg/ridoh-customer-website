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

const INITIAL_CP_DATA: AutismIntakeData = {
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

  autismDiagnosis: "",
  ageFirstNoticedDifferences: "",
  previouslyMeetingMilestones: "",
  lostSkills: "",

  speechPatterns: [],
  socialPatterns: [],
  behaviourPatterns: [],
  medicalConditions: [],

  typicalMeals: "",
  preferredFoods: "",
  refusedFoods: "",
  bowelHabits: "",
  sleepRoutine: "",
  screenTimeRoutine: "",
  interventionsReceived: [],
  priorityAreas: [],
  greatestConcern: "",
  threeMonthGoals: "",
  meaningfulProgressDefinition: "",

  planImplementer: "",
  canParticipateInCoaching: "",
  preferredReviewTimes: "",
  hasReliableInternet: "",

  selectedDocumentTypes: [],
  currentMedications: "",
  knownAllergies: "",

  termsAcknowledged: false,
  ackParentFullName: "",
  typedSignature: "",
  signatureDate: new Date().toISOString().slice(0, 10),

  selectedProgram: "Cerebral Palsy (CP) Care Program",
  programPackage: "Cerebral Palsy (CP) Clinical Assessment",

  visitDate: new Date().toISOString().slice(0, 10),
  weightDateWeighed: "",
  cpDiagnosisStatus: "",
  cpDiagnosisDetails: "",
  cpBirthHistory: [],
  cpBirthHistoryNotes: "",
  vaccinationStatus: "",
  vaccinationNotes: "",
  cpIndependentSkills: [],
  cpEquipmentNeeded: "",
  cpCommunicationMethods: [],
  cpStiffnessSpasmsPain: "",
  cpFeedingMethods: [],
  cpHealthConcerns: [],
  cpSeizureDetails: "",
  cpHospitalHistory: "",
  cpCurrentCare: "",
};

const CP_FORM_STEPS = [
  "1. Patient & Contact",
  "2. Visit, Birth & Vaccines",
  "3. Movement, Health & Meds",
  "4. Review & Submit",
];

const CP_DIAGNOSIS_OPTIONS: Array<"Confirmed" | "Suspected" | "Awaiting assessment" | "Unsure"> = [
  "Confirmed",
  "Suspected",
  "Awaiting assessment",
  "Unsure",
];

const CP_BIRTH_HISTORY_OPTIONS = [
  "Premature birth (before 37 weeks)",
  "Prolonged / difficult labour or low oxygen at birth",
  "Severe newborn jaundice",
  "NICU / incubator stay",
  "High fever, meningitis, or brain infection in infancy",
  "Head injury or stroke",
  "Unsure / None of these",
];

const VACCINATION_STATUS_OPTIONS: Array<
  "Up to date" | "Partially completed" | "Delayed / missed" | "Not vaccinated" | "Unsure"
> = [
  "Up to date",
  "Partially completed",
  "Delayed / missed",
  "Not vaccinated",
  "Unsure",
];

const INDEPENDENT_SKILLS_OPTIONS = [
  "Hold head up",
  "Roll over",
  "Sit",
  "Stand",
  "Walk",
  "Use hands to eat",
  "None of these",
];

const COMMUNICATION_METHOD_OPTIONS = [
  "Words",
  "Sounds",
  "Gestures",
  "Eye movements",
  "Communication device",
  "Other",
];

const FEEDING_METHOD_OPTIONS = [
  "By mouth",
  "Feeding tube",
  "Soft or blended foods",
  "Thickened drinks",
  "Other",
];

const HEALTH_CONCERN_OPTIONS = [
  "Coughing or choking at meals",
  "Chest infections",
  "Weight loss",
  "Trouble swallowing medicine",
  "Constipation",
  "Reflux",
  "Poor sleep",
  "Vision or hearing problems",
  "None of these",
];

const DRAFT_SESSION_KEY = "ridoh_cp_assessment_draft_session_v1";
const DRAFT_OPTIN_KEY = "ridoh_cp_assessment_draft_optin_v1";

export default function CerebralPalsyIntakeForm() {
  const finalStepIndex = CP_FORM_STEPS.length - 1;
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState<AutismIntakeData>(INITIAL_CP_DATA);
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [submissionResult, setSubmissionResult] = useState<IntakeSubmissionResult | null>(null);
  const [errorBanner, setErrorBanner] = useState<string>("");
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
            selectedProgram: "Cerebral Palsy (CP) Care Program",
            programPackage: "Cerebral Palsy (CP) Clinical Assessment",
          }));
          setDraftLoaded(true);
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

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
      // Ignore storage errors
    }
  };

  const clearDraft = () => {
    try {
      sessionStorage.removeItem(DRAFT_SESSION_KEY);
      sessionStorage.removeItem(DRAFT_OPTIN_KEY);
    } catch {
      // Ignore
    }
    setDraftOptIn(false);
    setDraftLoaded(false);
    setFormData(INITIAL_CP_DATA);
    setFiles([]);
    setCurrentStep(0);
  };

  const updateField = <K extends keyof AutismIntakeData>(key: K, value: AutismIntakeData[K]) => {
    const next = { ...formData, [key]: value };
    saveDraft(next);
  };

  const toggleArrayItem = (
    key:
      | "cpBirthHistory"
      | "cpIndependentSkills"
      | "cpCommunicationMethods"
      | "cpFeedingMethods"
      | "cpHealthConcerns",
    item: string
  ) => {
    const arr = (formData[key] as string[]) || [];
    const exists = arr.includes(item);
    const updated = exists ? arr.filter((i) => i !== item) : [...arr, item];
    updateField(key, updated);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const selected = Array.from(e.target.files);
    const combined = [...files, ...selected];

    let totalSize = 0;
    const validFiles: File[] = [];
    for (const f of combined) {
      const ext = f.name.split(".").pop()?.toLowerCase() || "";
      if (!["pdf", "jpg", "jpeg", "png"].includes(ext)) {
        setErrorBanner(`Unsupported file '${f.name}'. Only PDF, JPG, and PNG are allowed.`);
        continue;
      }
      if (f.size > 4 * 1024 * 1024) {
        setErrorBanner(`'${f.name}' exceeds the 4MB per-file size limit.`);
        continue;
      }
      if (totalSize + f.size > 4.5 * 1024 * 1024) {
        setErrorBanner("Total upload batch size cannot exceed 4.5MB.");
        break;
      }
      totalSize += f.size;
      validFiles.push(f);
    }
    setFiles(validFiles);
    e.target.value = "";
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const goNext = () => {
    setErrorBanner("");
    if (currentStep < finalStepIndex) {
      setCurrentStep((s) => s + 1);
      window.scrollTo({ top: document.getElementById("cp-intake-top")?.offsetTop || 0, behavior: "smooth" });
    }
  };

  const goPrev = () => {
    setErrorBanner("");
    if (currentStep > 0) {
      setCurrentStep((s) => s - 1);
      window.scrollTo({ top: document.getElementById("cp-intake-top")?.offsetTop || 0, behavior: "smooth" });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorBanner("");
    setLoading(true);

    try {
      const payloadToSubmit: AutismIntakeData = {
        ...formData,
        selectedProgram: "Cerebral Palsy (CP) Care Program",
        programPackage: "Cerebral Palsy (CP) Clinical Assessment",
        // Mirror key CP answers into core summary fields so existing staff/doctor views always stay rich
        speechPatterns: formData.cpCommunicationMethods || [],
        medicalConditions: [
          ...(formData.cpHealthConcerns || []),
          ...(formData.cpSeizureDetails?.trim() ? ["Seizures / epilepsy history"] : []),
        ],
        interventionsReceived: formData.cpCurrentCare?.trim()
          ? [formData.cpCurrentCare.trim()]
          : [],
      };

      const body = new FormData();
      body.append("data", JSON.stringify(payloadToSubmit));
      files.forEach((file) => {
        body.append("files", file);
      });

      const res = await fetch("/api/intake/autism", {
        method: "POST",
        body,
      });

      const result: IntakeSubmissionResult = await res.json();
      if (!res.ok || !result.success) {
        setErrorBanner(result.message || "Unable to submit assessment. Please try again.");
      } else {
        setSubmissionResult(result);
        try {
          sessionStorage.removeItem(DRAFT_SESSION_KEY);
          sessionStorage.removeItem(DRAFT_OPTIN_KEY);
        } catch {
          // Ignore
        }
      }
    } catch {
      setErrorBanner("Network error while submitting form. Please check your connection and retry.");
    } finally {
      setLoading(false);
    }
  };

  // Success View
  if (submissionResult?.success) {
    return (
      <div className="bg-white rounded-3xl shadow-xl border border-emerald-200 p-6 sm:p-10 text-center space-y-6">
        <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <div className="space-y-2">
          <span className="inline-block px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold uppercase tracking-wider">
            Cerebral Palsy Assessment Received
          </span>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-ridoh-navy">
            Thank You — Your Assessment Is Recorded
          </h3>
          <p className="text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
            Your Cerebral Palsy (CP) clinical assessment has been securely received by RIDOH Naturopathic Healthcare. A structured clinician briefing draft and consultation review request have been logged for our medical team.
          </p>
        </div>

        <div className="max-w-md mx-auto p-4 rounded-2xl bg-slate-50 border border-slate-200 text-left space-y-2 text-xs sm:text-sm">
          <div className="flex justify-between gap-2">
            <span className="text-slate-500 font-semibold">Assessment Reference:</span>
            <span className="font-mono font-extrabold text-ridoh-navy">{submissionResult.intakeId}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500 font-semibold">Programme:</span>
            <span className="font-bold text-teal-800">Cerebral Palsy (CP) Care</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500 font-semibold">Clinic Location:</span>
            <span className="text-slate-700 text-right">{OFFICIAL_CLINIC_ADDRESS}</span>
          </div>
        </div>

        <div className="pt-2 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              setSubmissionResult(null);
              clearDraft();
            }}
            className="px-6 py-3 rounded-xl bg-ridoh-navy text-white text-sm font-bold hover:bg-ridoh-navy-light transition-colors"
          >
            Submit Another Assessment
          </button>
        </div>
      </div>
    );
  }

  return (
    <div id="cp-intake-top" className="bg-white rounded-3xl shadow-2xl border border-slate-200/90 overflow-hidden">
      {/* Top Clinical Form Header */}
      <div className="bg-gradient-to-r from-[#0e2a47] via-[#133b5c] to-[#0f4c45] px-4 sm:px-8 py-6 text-white">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-white p-1.5 flex-shrink-0 shadow-sm">
              <Image
                src="/ridoh-logo.png"
                alt="RIDOH Naturopathic Healthcare"
                width={44}
                height={44}
                className="object-contain w-full h-full"
              />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-extrabold leading-tight truncate">
                RIDOH Cerebral Palsy (CP) — Clinical Assessment
              </h2>
              <p className="text-xs text-teal-200 font-medium mt-0.5">
                Quick 4-Page Assessment • Fill what you have — nothing is mandatory
              </p>
            </div>
          </div>
          <div className="text-xs font-bold bg-white/10 border border-white/20 px-3 py-1.5 rounded-full self-start sm:self-auto whitespace-nowrap">
            Page {currentStep + 1} of {CP_FORM_STEPS.length}
          </div>
        </div>

        {/* Step Indicator Pills */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2">
          {CP_FORM_STEPS.map((label, idx) => {
            const isActive = idx === currentStep;
            const isDone = idx < currentStep;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setCurrentStep(idx)}
                className={`text-left px-3 py-2 rounded-xl text-[11px] sm:text-xs font-bold transition-all border ${
                  isActive
                    ? "bg-amber-400 text-slate-950 border-amber-300 shadow-sm"
                    : isDone
                    ? "bg-teal-500/30 text-teal-100 border-teal-400/40 hover:bg-teal-500/40"
                    : "bg-white/10 text-slate-200 border-white/15 hover:bg-white/15"
                }`}
              >
                <span className="block truncate">{label}</span>
              </button>
            );
          })}
        </div>

        {/* Optional Session Draft Control */}
        <div className="mt-4 pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={draftOptIn}
              onChange={(e) => toggleDraftOptIn(e.target.checked)}
              className="w-4 h-4 rounded accent-amber-400"
            />
            <span>Save draft in this browser tab while typing</span>
          </label>
          {(draftLoaded || draftOptIn) && (
            <button
              type="button"
              onClick={clearDraft}
              className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-200 font-semibold"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear Draft</span>
            </button>
          )}
        </div>
      </div>

      {/* Form Body */}
      <form onSubmit={handleSubmit} noValidate className="p-4 sm:p-8 space-y-6">
        {errorBanner && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-xs sm:text-sm flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <span>{errorBanner}</span>
          </div>
        )}

        {/* PAGE 1: 01 PATIENT AND CONTACT DETAILS */}
        {currentStep === 0 && (
          <div className="space-y-6">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-teal-700">
                Section 01
              </span>
              <h3 className="text-xl font-extrabold text-ridoh-navy">
                Patient &amp; Contact Details
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Answer what you know. Skip anything that does not apply or that you are unsure about.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Patient Full Name
                </label>
                <input
                  type="text"
                  value={formData.childFullName}
                  onChange={(e) => updateField("childFullName", e.target.value)}
                  placeholder="Enter patient's full name"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-600 focus:border-teal-600 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Date of Birth
                </label>
                <input
                  type="date"
                  value={formData.dateOfBirth}
                  onChange={(e) => updateField("dateOfBirth", e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-600 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Visit / Form Date
                </label>
                <input
                  type="date"
                  value={formData.visitDate || ""}
                  onChange={(e) => updateField("visitDate", e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-600 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Age
                </label>
                <input
                  type="text"
                  value={formData.currentAge}
                  onChange={(e) => updateField("currentAge", e.target.value)}
                  placeholder="e.g. 4 years 6 months"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-600 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Sex
                </label>
                <select
                  value={formData.sex}
                  onChange={(e) =>
                    updateField("sex", e.target.value as AutismIntakeData["sex"])
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-teal-600 outline-none"
                >
                  <option value="">Select (optional)</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Weight (kg)
                </label>
                <input
                  type="text"
                  value={formData.currentWeight || ""}
                  onChange={(e) => updateField("currentWeight", e.target.value)}
                  placeholder="e.g. 14 kg"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-600 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Date Weighed
                </label>
                <input
                  type="date"
                  value={formData.weightDateWeighed || ""}
                  onChange={(e) => updateField("weightDateWeighed", e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-600 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Phone / WhatsApp (with country code)
                </label>
                <input
                  type="tel"
                  value={formData.whatsappNumber}
                  onChange={(e) => updateField("whatsappNumber", e.target.value)}
                  placeholder="+234 800 000 0000"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-600 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Email Address (for confirmation &amp; reminders)
                </label>
                <input
                  type="email"
                  value={formData.emailAddress || ""}
                  onChange={(e) => updateField("emailAddress", e.target.value)}
                  placeholder="name@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-600 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Person Completing This Form
                </label>
                <input
                  type="text"
                  value={formData.parentFullName}
                  onChange={(e) => updateField("parentFullName", e.target.value)}
                  placeholder="Your full name"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-600 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Relationship to Patient
                </label>
                <input
                  type="text"
                  value={formData.relationshipToChild}
                  onChange={(e) => updateField("relationshipToChild", e.target.value)}
                  placeholder="e.g. Mother, Father, Guardian, Self"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-600 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  City and Country
                </label>
                <input
                  type="text"
                  value={formData.stateCity}
                  onChange={(e) => updateField("stateCity", e.target.value)}
                  placeholder="e.g. Lagos, Nigeria"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-600 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Preferred Consultation Format
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(["Online", "Physical"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => updateField("preferredConsultation", mode)}
                      className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all ${
                        formData.preferredConsultation === mode
                          ? "bg-ridoh-navy text-white border-ridoh-navy shadow-xs"
                          : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      {mode === "Online" ? "Online (Video)" : "Physical (Clinic)"}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* PAGE 2: 02 REASON FOR VISIT + BIRTH & VACCINATION HISTORY */}
        {currentStep === 1 && (
          <div className="space-y-6">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-teal-700">
                Section 02
              </span>
              <h3 className="text-xl font-extrabold text-ridoh-navy">
                Reason for the Visit, Birth &amp; Vaccination History
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Tell us your main goals, diagnosis background, early birth factors, and immunization history.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  What concerns you most? When did it start, and has anything changed recently?
                </label>
                <textarea
                  rows={3}
                  value={formData.greatestConcern}
                  onChange={(e) => updateField("greatestConcern", e.target.value)}
                  placeholder="Describe your main concerns, when you first noticed them, and any recent changes..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-600 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  What would you most like help with in daily life?
                </label>
                <textarea
                  rows={3}
                  value={formData.threeMonthGoals}
                  onChange={(e) => updateField("threeMonthGoals", e.target.value)}
                  placeholder="e.g. Better head/trunk control, reduced stiffness, safer feeding, calmer sleep..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-600 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  CP Diagnosis (tick one)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {CP_DIAGNOSIS_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => updateField("cpDiagnosisStatus", opt)}
                      className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all ${
                        formData.cpDiagnosisStatus === opt
                          ? "bg-teal-700 text-white border-teal-700 shadow-xs"
                          : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Who made the diagnosis and when? Include the type of CP and body parts affected, if known.
                </label>
                <textarea
                  rows={2}
                  value={formData.cpDiagnosisDetails || ""}
                  onChange={(e) => updateField("cpDiagnosisDetails", e.target.value)}
                  placeholder="e.g. Paediatric neurologist in 2024 — spastic diplegia affecting both legs..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-600 outline-none"
                />
              </div>

              {/* Clinical Addition: Pregnancy, Birth & Neonatal History */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div>
                  <h4 className="text-sm font-extrabold text-ridoh-navy">
                    Pregnancy, Birth &amp; Early Infancy History
                  </h4>
                  <p className="text-xs text-slate-600">
                    Tick any early factors that apply (helps our clinician understand the origin and needs).
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {CP_BIRTH_HISTORY_OPTIONS.map((opt) => {
                    const checked = (formData.cpBirthHistory || []).includes(opt);
                    return (
                      <label
                        key={opt}
                        className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                          checked
                            ? "bg-teal-50 border-teal-400 text-teal-950 font-semibold"
                            : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleArrayItem("cpBirthHistory", opt)}
                          className="mt-0.5 w-4 h-4 accent-teal-700"
                        />
                        <span>{opt}</span>
                      </label>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={formData.cpBirthHistoryNotes || ""}
                  onChange={(e) => updateField("cpBirthHistoryNotes", e.target.value)}
                  placeholder="Optional birth or early infancy notes (e.g. birth weight, weeks gestation, NICU duration)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white focus:ring-2 focus:ring-teal-600 outline-none"
                />
              </div>

              {/* Clinical Addition: Vaccination / Immunization History */}
              <div className="p-4 rounded-2xl bg-teal-50/50 border border-teal-200 space-y-3">
                <div>
                  <h4 className="text-sm font-extrabold text-ridoh-navy">
                    Vaccination / Immunization History
                  </h4>
                  <p className="text-xs text-slate-600">
                    Let us know the patient’s routine childhood immunization status and any reactions noticed.
                  </p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {VACCINATION_STATUS_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => updateField("vaccinationStatus", opt)}
                      className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition-all ${
                        formData.vaccinationStatus === opt
                          ? "bg-ridoh-navy text-white border-ridoh-navy shadow-xs"
                          : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                <textarea
                  rows={2}
                  value={formData.vaccinationNotes || ""}
                  onChange={(e) => updateField("vaccinationNotes", e.target.value)}
                  placeholder="Optional: Note any missed vaccines, reactions after vaccination, or immunization card details"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white focus:ring-2 focus:ring-teal-600 outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* PAGE 3: 03 MOVEMENT & COMMUNICATION + 04 HEALTH & CURRENT CARE + 05 MEDICINES & ALLERGIES */}
        {currentStep === 2 && (
          <div className="space-y-6">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-teal-700">
                Sections 03, 04 &amp; 05
              </span>
              <h3 className="text-xl font-extrabold text-ridoh-navy">
                Movement, Communication, Health &amp; Medicines
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Share the patient’s current abilities, feeding/health concerns, seizures, therapies, and medicines.
              </p>
            </div>

            {/* Section 03: Movement and communication */}
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
              <h4 className="text-sm font-extrabold text-ridoh-navy border-b border-slate-200 pb-2">
                03. Movement &amp; Communication
              </h4>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  What can the patient do without help?
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {INDEPENDENT_SKILLS_OPTIONS.map((opt) => {
                    const checked = (formData.cpIndependentSkills || []).includes(opt);
                    return (
                      <label
                        key={opt}
                        className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs cursor-pointer ${
                          checked
                            ? "bg-teal-50 border-teal-400 text-teal-950 font-semibold"
                            : "bg-white border-slate-200 text-slate-700"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleArrayItem("cpIndependentSkills", opt)}
                          className="w-4 h-4 accent-teal-700"
                        />
                        <span>{opt}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  What help or equipment is needed for moving, dressing or eating?
                </label>
                <input
                  type="text"
                  value={formData.cpEquipmentNeeded || ""}
                  onChange={(e) => updateField("cpEquipmentNeeded", e.target.value)}
                  placeholder="e.g. Wheelchair, walking frame, AFO splints, caregiver support..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-teal-600 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  How does the patient communicate?
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {COMMUNICATION_METHOD_OPTIONS.map((opt) => {
                    const checked = (formData.cpCommunicationMethods || []).includes(opt);
                    return (
                      <label
                        key={opt}
                        className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs cursor-pointer ${
                          checked
                            ? "bg-teal-50 border-teal-400 text-teal-950 font-semibold"
                            : "bg-white border-slate-200 text-slate-700"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleArrayItem("cpCommunicationMethods", opt)}
                          className="w-4 h-4 accent-teal-700"
                        />
                        <span>{opt}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Describe any stiffness, spasms, unusual movements, pain or loss of a skill. When does it happen?
                </label>
                <textarea
                  rows={2}
                  value={formData.cpStiffnessSpasmsPain || ""}
                  onChange={(e) => updateField("cpStiffnessSpasmsPain", e.target.value)}
                  placeholder="Describe tight muscles, spasms, pain locations, or any skill recently lost..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-teal-600 outline-none"
                />
              </div>
            </div>

            {/* Section 04: Health and current care */}
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
              <h4 className="text-sm font-extrabold text-ridoh-navy border-b border-slate-200 pb-2">
                04. Health &amp; Current Care
              </h4>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  How does the patient eat or drink?
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {FEEDING_METHOD_OPTIONS.map((opt) => {
                    const checked = (formData.cpFeedingMethods || []).includes(opt);
                    return (
                      <label
                        key={opt}
                        className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs cursor-pointer ${
                          checked
                            ? "bg-teal-50 border-teal-400 text-teal-950 font-semibold"
                            : "bg-white border-slate-200 text-slate-700"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleArrayItem("cpFeedingMethods", opt)}
                          className="w-4 h-4 accent-teal-700"
                        />
                        <span>{opt}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  Which concerns have you noticed?
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {HEALTH_CONCERN_OPTIONS.map((opt) => {
                    const checked = (formData.cpHealthConcerns || []).includes(opt);
                    return (
                      <label
                        key={opt}
                        className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs cursor-pointer ${
                          checked
                            ? "bg-amber-50 border-amber-400 text-amber-950 font-semibold"
                            : "bg-white border-slate-200 text-slate-700"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleArrayItem("cpHealthConcerns", opt)}
                          className="w-4 h-4 accent-amber-600"
                        />
                        <span>{opt}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Any seizures? Give the date of the last one, usual frequency, duration and any rescue medicine.
                </label>
                <textarea
                  rows={2}
                  value={formData.cpSeizureDetails || ""}
                  onChange={(e) => updateField("cpSeizureDetails", e.target.value)}
                  placeholder="Write 'None' if no seizure history, or list last date, frequency, duration, and rescue medicine..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-teal-600 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Other conditions, hospital stays or operations? Include any kidney or liver problems.
                </label>
                <textarea
                  rows={2}
                  value={formData.cpHospitalHistory || ""}
                  onChange={(e) => updateField("cpHospitalHistory", e.target.value)}
                  placeholder="Include surgeries, hospital admissions, or any kidney/liver conditions..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-teal-600 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Current care, such as physiotherapy or speech therapy, and what has helped
                </label>
                <textarea
                  rows={2}
                  value={formData.cpCurrentCare || ""}
                  onChange={(e) => updateField("cpCurrentCare", e.target.value)}
                  placeholder="List current therapies, frequency, and what has helped most..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-teal-600 outline-none"
                />
              </div>
            </div>

            {/* Section 05: Medicines, herbal products and allergies */}
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
              <h4 className="text-sm font-extrabold text-ridoh-navy border-b border-slate-200 pb-2">
                05. Medicines, Herbal Products &amp; Allergies
              </h4>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  List each product, strength, amount taken, how it is given, how often and why.
                </label>
                <textarea
                  rows={3}
                  value={formData.currentMedications || ""}
                  onChange={(e) => updateField("currentMedications", e.target.value)}
                  placeholder="Include prescription medicines, anti-seizure drugs, supplements, and herbal products..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-teal-600 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Any allergies, unwanted effects or medicines stopped recently? Name the product and describe the reaction.
                </label>
                <textarea
                  rows={2}
                  value={formData.knownAllergies || ""}
                  onChange={(e) => updateField("knownAllergies", e.target.value)}
                  placeholder="Name the product/food and describe the reaction, or write 'None known'..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-teal-600 outline-none"
                />
              </div>

              {/* Supporting Files Upload */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  Attach Medicine Labels, MRI / Neurology Reports, or Immunization Card (Optional)
                </label>
                <label className="flex flex-col items-center justify-center p-5 rounded-2xl border-2 border-dashed border-slate-300 bg-white hover:border-teal-500 cursor-pointer transition-colors text-center">
                  <Upload className="w-6 h-6 text-teal-700 mb-1.5" />
                  <span className="text-xs font-bold text-ridoh-navy">
                    Tap to upload PDF, JPG, or PNG files
                  </span>
                  <span className="text-[11px] text-slate-500 mt-0.5">
                    Max 4MB per file • 4.5MB total batch • Stored privately for clinical review
                  </span>
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>

                {files.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {files.map((f, idx) => (
                      <div
                        key={`${f.name}-${idx}`}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-teal-50 border border-teal-200 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <FileCheck className="w-4 h-4 text-teal-700 flex-shrink-0" />
                          <span className="truncate font-semibold text-teal-950">{f.name}</span>
                          <span className="text-slate-500 flex-shrink-0">
                            ({(f.size / 1024).toFixed(0)} KB)
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFile(idx)}
                          className="p-1 text-slate-500 hover:text-red-600"
                          aria-label={`Remove ${f.name}`}
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* PAGE 4: REVIEW & SUBMIT */}
        {currentStep === 3 && (
          <div className="space-y-6">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-teal-700">
                Final Step
              </span>
              <h3 className="text-xl font-extrabold text-ridoh-navy">
                Review &amp; Submit CP Assessment
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Review your summary below and submit directly for our clinical team’s briefing and consultation scheduling.
              </p>
            </div>

            {/* Summary Card */}
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-ridoh-navy">
                <FileText className="w-4 h-4 text-teal-700" />
                <span>Assessment Summary</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
                  <div className="font-bold text-slate-500 uppercase text-[10px]">Patient</div>
                  <div className="font-bold text-ridoh-navy">
                    {formData.childFullName || "Not provided"} {formData.currentAge ? `(${formData.currentAge})` : ""}
                  </div>
                  <div className="text-slate-600">
                    CP Diagnosis: {formData.cpDiagnosisStatus || "Not specified"} • Consultation: {formData.preferredConsultation || "Online"}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
                  <div className="font-bold text-slate-500 uppercase text-[10px]">Contact / Caregiver</div>
                  <div className="font-bold text-ridoh-navy">
                    {formData.parentFullName || "Not provided"}{" "}
                    {formData.relationshipToChild ? `(${formData.relationshipToChild})` : ""}
                  </div>
                  <div className="text-slate-600 break-all">
                    {formData.whatsappNumber || "No phone"} {formData.emailAddress ? `• ${formData.emailAddress}` : ""}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
                  <div className="font-bold text-slate-500 uppercase text-[10px]">Vaccination &amp; Health</div>
                  <div className="text-slate-700">
                    Immunization: <strong>{formData.vaccinationStatus || "Not specified"}</strong>
                  </div>
                  <div className="text-slate-600">
                    Concerns: {(formData.cpHealthConcerns || []).join(", ") || "None ticked"}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
                  <div className="font-bold text-slate-500 uppercase text-[10px]">Medicines &amp; Files</div>
                  <div className="text-slate-700 line-clamp-2">
                    {formData.currentMedications || "No medicines listed"}
                  </div>
                  <div className="text-slate-500">
                    {files.length} supporting file(s) attached
                  </div>
                </div>
              </div>
            </div>

            {/* Clinical Boundaries & Privacy Notice */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 space-y-1 leading-relaxed">
                <div className="font-bold flex items-center gap-1.5 text-amber-900">
                  <AlertTriangle className="w-4 h-4 text-amber-700 flex-shrink-0" />
                  <span>Clinical Boundaries &amp; Urgent Care</span>
                </div>
                <p>
                  No upfront payment is required to submit this assessment. RIDOH naturopathic support is complementary and does not replace emergency medical care. For prolonged seizures, choking, breathing difficulty, or sudden deterioration, seek immediate emergency hospital care.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-700 space-y-1 leading-relaxed">
                <div className="font-bold flex items-center gap-1.5 text-ridoh-navy">
                  <ShieldCheck className="w-4 h-4 text-teal-700 flex-shrink-0" />
                  <span>Private Clinical Record Handling</span>
                </div>
                <p>
                  Your clinical answers and attachments are stored privately for authorized RIDOH clinical staff and Dr Ridoh’s consultation review. Clinician briefing notes are prepared internally after submission.
                </p>
              </div>
            </div>

            {/* Optional Acknowledgement & Signature */}
            <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 space-y-4">
              <label className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.termsAcknowledged}
                  onChange={(e) => updateField("termsAcknowledged", e.target.checked)}
                  className="mt-1 w-4 h-4 accent-teal-700"
                />
                <span>
                  I confirm that the details provided are accurate to the best of my knowledge and consent to RIDOH Naturopathic Healthcare reviewing this assessment for consultation preparation.
                </span>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Typed Name / Signature (Optional)
                  </label>
                  <input
                    type="text"
                    value={formData.typedSignature}
                    onChange={(e) => updateField("typedSignature", e.target.value)}
                    placeholder="Type your full name"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-600 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Date
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                    <input
                      type="date"
                      value={formData.signatureDate}
                      onChange={(e) => updateField("signatureDate", e.target.value)}
                      className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-600 outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Navigation Footer */}
        <div className="pt-5 border-t border-slate-200 flex items-center justify-between gap-3">
          {currentStep > 0 ? (
            <button
              type="button"
              onClick={goPrev}
              className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs sm:text-sm font-bold hover:bg-slate-50 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>
          ) : (
            <div />
          )}

          {currentStep < finalStepIndex ? (
            <button
              type="button"
              onClick={goNext}
              className="inline-flex items-center gap-1.5 px-5 sm:px-6 py-2.5 rounded-xl bg-ridoh-navy text-white text-xs sm:text-sm font-bold hover:bg-ridoh-navy-light shadow-sm transition-colors"
            >
              <span>Next Page</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-6 sm:px-8 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-extrabold shadow-md transition-colors disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Submit CP Assessment</span>
                </>
              )}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
