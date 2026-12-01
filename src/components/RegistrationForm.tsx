"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  Send,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Lock,
  User,
  Phone,
  Mail,
  MapPin,
  Stethoscope,
  Pill,
  Calendar,
  MessageSquare,
} from "lucide-react";
import { CustomerRegistrationPayload, SubmissionResponse } from "@/lib/types";
import ProgramSelector from "./ProgramSelector";

interface RegistrationFormProps {
  mode?: "directory" | "standalone";
  defaultInterest?: string;
}

export default function RegistrationForm({
  mode = "directory",
  defaultInterest = "Holistic Health Consultation",
}: RegistrationFormProps) {
  const [requestPathway, setRequestPathway] = useState<"doctor-consultation" | "product-enquiry">(
    "doctor-consultation"
  );

  const [formData, setFormData] = useState<CustomerRegistrationPayload>({
    fullName: "",
    phone: "",
    whatsapp: "",
    email: "",
    location: "",
    customerType: "New Customer",
    interest: defaultInterest,
    enquiryType: "Consultation Booking / Appointment",
    preferredContact: "WhatsApp",
    referralSource: "Social Media (Facebook / Instagram)",
    concernsSummary: "",
    consultationFormat: "Physical Consultation (Lagos Clinic)",
    preferredClinic: "67 B H St, Ipaja, Lagos State 102213, Nigeria",
    preferredTimeframe: "As soon as possible",
    consent: false,
    honeypot: "",
  });

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [submissionResult, setSubmissionResult] = useState<SubmissionResponse | null>(null);

  const handleSelectPathway = (pathway: "doctor-consultation" | "product-enquiry") => {
    setRequestPathway(pathway);
    if (pathway === "doctor-consultation") {
      setFormData((prev) => ({
        ...prev,
        interest: "Holistic Health Consultation",
        enquiryType: "Consultation Booking / Appointment",
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        interest: "Neuro Recovery Package",
        enquiryType: "Product Availability & Guidance",
      }));
    }
  };

  const productInterestOptions = [
    "Neuro Recovery Package",
    "Vital Kits (Vital Tonic, Liquid, Capsule, T.form)",
    "Personalized Nutrition & Detox Guidance",
    "Premium Treatment Plan",
    "General Enquiry / Other",
  ];

  const productEnquiryTypes = [
    "Product Availability & Guidance",
    "Programme Information & Suitability",
    "Follow-up for Existing Patient",
    "Other Enquiry",
  ];

  const referralOptions = [
    "Social Media (Facebook / Instagram)",
    "WhatsApp Community / Group",
    "Friend or Family Recommendation",
    "Google Search / Online Search",
    "Doctor or Healthcare Referral",
    "Other Source",
  ];

  const validateClientSide = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.fullName.trim() || formData.fullName.trim().length < 3) {
      errors.fullName = "Please enter your full name (minimum 3 letters).";
    }

    const cleanPhone = formData.phone.trim();
    if (!cleanPhone || cleanPhone.length < 8) {
      errors.phone = "Please enter a valid phone number (at least 8 digits).";
    }

    const cleanEmail = (formData.email || "").trim();
    const emailRegex = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
    if (!cleanEmail || /[\r\n,;<>]/.test(cleanEmail) || !emailRegex.test(cleanEmail)) {
      errors.email = "Please enter a valid email address so we can send your confirmation.";
    }

    if (!formData.location.trim() || formData.location.trim().length < 2) {
      errors.location = "Please provide your city, state or location.";
    }

    if (!formData.consent) {
      errors.consent = "You must acknowledge and consent to our privacy notice.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmissionResult(null);

    if (!validateClientSide()) {
      const firstError = document.querySelector(".form-error-anchor");
      firstError?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    setLoading(true);
    try {
      const payloadToSend: CustomerRegistrationPayload = {
        ...formData,
        preferredClinic:
          requestPathway === "doctor-consultation" &&
          formData.consultationFormat === "Physical Consultation (Lagos Clinic)"
            ? formData.preferredClinic
            : "Online / Remote",
      };

      const response = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadToSend),
      });

      const data: SubmissionResponse = await response.json();
      setSubmissionResult(data);

      if (data.success) {
        setFormData({
          fullName: "",
          phone: "",
          whatsapp: "",
          email: "",
          location: "",
          customerType: "New Customer",
          interest:
            requestPathway === "doctor-consultation"
              ? "Holistic Health Consultation"
              : "Neuro Recovery Package",
          enquiryType:
            requestPathway === "doctor-consultation"
              ? "Consultation Booking / Appointment"
              : "Product Availability & Purchase",
          preferredContact: "WhatsApp",
          referralSource: "Social Media (Facebook / Instagram)",
          concernsSummary: "",
          consultationFormat: "Physical Consultation (Lagos Clinic)",
          preferredClinic: "67 B H St, Ipaja, Lagos State 102213, Nigeria",
          preferredTimeframe: "As soon as possible",
          consent: false,
          honeypot: "",
        });
        setFieldErrors({});
      } else if (data.details && data.code === "VALIDATION_ERROR") {
        setFieldErrors(data.details);
      }
    } catch {
      setSubmissionResult({
        success: false,
        message: "Network communication error. Please check your connection and try again.",
        code: "NETWORK_ERROR",
      });
    } finally {
      setLoading(false);
    }
  };

  if (mode === "directory") {
    return (
      <section id="register" className="relative overflow-hidden py-24 bg-ridoh-navy-dark">
        {/* Realistic Section Background Image */}
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat pointer-events-none"
          style={{ backgroundImage: "url('/images/sections/programmes-wellness-bg.jpg')" }}
        />
        {/* Guaranteed Dimmed Brand Overlay so all writing & cards stand out */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(180deg, rgba(9, 24, 45, 0.92) 0%, rgba(22, 52, 89, 0.88) 50%, rgba(12, 56, 38, 0.93) 100%)",
          }}
        />

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <ProgramSelector darkSection />
        </div>
      </section>
    );
  }

  return (
    <div
      id="enquiry-form-container"
      className="bg-white rounded-3xl border border-slate-200/90 shadow-xl overflow-hidden"
    >
      {/* Header Banner */}
      <div className="relative overflow-hidden bg-ridoh-navy p-6 sm:p-10 text-white">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-25 pointer-events-none"
          style={{ backgroundImage: "url('/images/programmes/book-consultation.jpg')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-ridoh-navy/95 via-ridoh-navy/85 to-ridoh-navy/70 pointer-events-none" />

        <div className="relative z-10 flex flex-col sm:flex-row items-center sm:items-start gap-6 text-center sm:text-left">
          <div className="w-20 h-20 bg-white rounded-2xl p-2 flex-shrink-0 flex items-center justify-center shadow-md">
            <Image
              src="/ridoh-logo.png"
              alt="RIDOH Logo"
              width={64}
              height={64}
              className="object-contain"
            />
          </div>
          <div className="space-y-1.5">
            <div className="inline-block px-3 py-0.5 rounded-full bg-emerald-700/80 text-[11px] font-semibold uppercase tracking-wider text-emerald-100">
              Doctor Consultation &amp; Clinical Follow-Up
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Book a Consultation with the Doctor
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed">
              Submit a request to book a consultation with a RIDOH doctor. Tell us briefly about your concerns and our team will follow up with you.
            </p>
          </div>
        </div>
      </div>

      {/* Form Body */}
      <div className="p-6 sm:p-10">
        {/* Submission Result Alerts */}
        {submissionResult && submissionResult.success && (
          <div className="mb-8 p-6 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-950 space-y-3 animate-fadeIn">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-7 h-7 text-emerald-700 flex-shrink-0" />
              <div>
                <h3 className="text-lg font-bold">
                  {requestPathway === "doctor-consultation"
                    ? "Doctor Consultation Request Received!"
                    : "Enquiry Recorded Successfully!"}
                </h3>
                <p className="text-xs text-emerald-800">
                  Your request has been securely recorded for our clinical team.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white border border-emerald-200 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Submission Reference:</span>
                <span className="font-mono font-bold text-ridoh-navy bg-slate-100 px-2 py-0.5 rounded">
                  {submissionResult.reference}
                </span>
              </div>
              {submissionResult.submittedAt && (
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Timestamp:</span>
                  <span className="font-mono text-slate-700">
                    {new Date(submissionResult.submittedAt).toLocaleString("en-GB")}
                  </span>
                </div>
              )}
            </div>

            <p className="text-xs text-emerald-900 leading-relaxed">
              Thank you for reaching out to RIDOH Naturopathic Healthcare. Our clinical coordinator will review your request and contact you shortly to confirm your appointment.
            </p>
          </div>
        )}

        {submissionResult && !submissionResult.success && (
          <div className="mb-8 p-6 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 space-y-3 animate-fadeIn">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-6 h-6 text-amber-700 flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="text-base font-bold">
                  {submissionResult.code === "MISSING_CONFIGURATION"
                    ? "Integration Notice: Ready for Deployment Credentials"
                    : "Submission Alert"}
                </h3>
                <p className="text-xs text-amber-900 leading-relaxed">
                  {submissionResult.message}
                </p>
                {submissionResult.details?.generatedReference && (
                  <div className="mt-2 text-xs font-mono bg-white p-2 rounded border border-amber-200">
                    Pre-generated Reference: {submissionResult.details.generatedReference}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Anti-bot Honeypot field */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="hp_user_extra">Leave this blank</label>
            <input
              type="text"
              id="hp_user_extra"
              name="hp_user_extra"
              tabIndex={-1}
              value={formData.honeypot || ""}
              onChange={(e) => setFormData({ ...formData, honeypot: e.target.value })}
              autoComplete="off"
            />
          </div>

          {/* Step 1: Select Purpose (Doctor Consultation vs Product Enquiry) */}
          <div className="space-y-2.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
              1. How Can Our Clinical Team Help You Today? <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleSelectPathway("doctor-consultation")}
                className={`p-4 rounded-2xl border-2 text-left transition-all flex items-start gap-3 cursor-pointer ${
                  requestPathway === "doctor-consultation"
                    ? "border-emerald-600 bg-emerald-50/50 shadow-2xs"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                    requestPathway === "doctor-consultation"
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  <Stethoscope className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs font-extrabold text-ridoh-navy block">
                    Book a Consultation with a RIDOH Doctor
                  </span>
                  <span className="text-[11px] text-slate-600 block mt-0.5">
                    Discuss your health concerns directly with our doctor (Physical or Online)
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleSelectPathway("product-enquiry")}
                className={`p-4 rounded-2xl border-2 text-left transition-all flex items-start gap-3 cursor-pointer ${
                  requestPathway === "product-enquiry"
                    ? "border-emerald-600 bg-emerald-50/50 shadow-2xs"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                    requestPathway === "product-enquiry"
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  <Pill className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs font-extrabold text-ridoh-navy block">
                    Product or Programme Enquiry
                  </span>
                  <span className="text-[11px] text-slate-600 block mt-0.5">
                    Enquire about the Neuro Recovery Package or Vital Kits remedies
                  </span>
                </div>
              </button>
            </div>
          </div>

          {/* Step 2: Your Contact Information */}
          <div className="pt-2 border-t border-slate-100 space-y-5">
            <h3 className="text-sm font-bold text-ridoh-navy">
              2. Your Contact Information
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5">
              {/* Full Name */}
              <div className="sm:col-span-8">
                <label
                  htmlFor="fullName"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                >
                  Full Name <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    id="fullName"
                    required
                    value={formData.fullName}
                    onChange={(e) => {
                      setFormData({ ...formData, fullName: e.target.value });
                      if (fieldErrors.fullName) setFieldErrors({ ...fieldErrors, fullName: "" });
                    }}
                    placeholder="e.g. Adeyemi Adeleke"
                    className={`w-full pl-10 pr-4 py-3 rounded-xl border text-sm text-slate-800 focus:outline-none focus:ring-2 transition-all ${
                      fieldErrors.fullName
                        ? "border-red-400 focus:ring-red-300 form-error-anchor"
                        : "border-slate-300 focus:border-emerald-600 focus:ring-emerald-100"
                    }`}
                  />
                </div>
                {fieldErrors.fullName && (
                  <p className="mt-1 text-xs text-red-600 font-medium">{fieldErrors.fullName}</p>
                )}
              </div>

              {/* Patient Status */}
              <div className="sm:col-span-4">
                <label
                  htmlFor="customerType"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                >
                  Patient Status
                </label>
                <select
                  id="customerType"
                  value={formData.customerType}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      customerType: e.target.value as "New Customer" | "Existing Customer",
                    })
                  }
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:border-emerald-600 focus:ring-emerald-100 transition-all"
                >
                  <option value="New Customer">New Patient / First Visit</option>
                  <option value="Existing Customer">Returning Patient</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* Primary Phone Number */}
              <div>
                <label
                  htmlFor="phone"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                >
                  Primary Phone Number <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Phone className="w-4 h-4" />
                  </div>
                  <input
                    type="tel"
                    id="phone"
                    required
                    value={formData.phone}
                    onChange={(e) => {
                      setFormData({ ...formData, phone: e.target.value });
                      if (fieldErrors.phone) setFieldErrors({ ...fieldErrors, phone: "" });
                    }}
                    placeholder="e.g. 0801 234 5678"
                    className={`w-full pl-10 pr-4 py-3 rounded-xl border text-sm text-slate-800 focus:outline-none focus:ring-2 transition-all ${
                      fieldErrors.phone
                        ? "border-red-400 focus:ring-red-300 form-error-anchor"
                        : "border-slate-300 focus:border-emerald-600 focus:ring-emerald-100"
                    }`}
                  />
                </div>
                {fieldErrors.phone && (
                  <p className="mt-1 text-xs text-red-600 font-medium">{fieldErrors.phone}</p>
                )}
              </div>

              {/* WhatsApp Number */}
              <div>
                <label
                  htmlFor="whatsapp"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                >
                  WhatsApp Number{" "}
                  <span className="text-slate-400 text-[10px] font-normal">(If different)</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Phone className="w-4 h-4 text-emerald-600" />
                  </div>
                  <input
                    type="tel"
                    id="whatsapp"
                    value={formData.whatsapp}
                    onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                    placeholder="Leave blank if same as primary phone"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:border-emerald-600 focus:ring-emerald-100 transition-all"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* City / Location */}
              <div>
                <label
                  htmlFor="location"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                >
                  City, State / Location <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    id="location"
                    required
                    value={formData.location}
                    onChange={(e) => {
                      setFormData({ ...formData, location: e.target.value });
                      if (fieldErrors.location) setFieldErrors({ ...fieldErrors, location: "" });
                    }}
                    placeholder="e.g. Ikeja, Lagos or Abuja"
                    className={`w-full pl-10 pr-4 py-3 rounded-xl border text-sm text-slate-800 focus:outline-none focus:ring-2 transition-all ${
                      fieldErrors.location
                        ? "border-red-400 focus:ring-red-300 form-error-anchor"
                        : "border-slate-300 focus:border-emerald-600 focus:ring-emerald-100"
                    }`}
                  />
                </div>
                {fieldErrors.location && (
                  <p className="mt-1 text-xs text-red-600 font-medium">{fieldErrors.location}</p>
                )}
              </div>

              {/* Email Address */}
              <div>
                <label
                  htmlFor="email"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                >
                  Email Address <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    id="email"
                    required
                    value={formData.email}
                    onChange={(e) => {
                      setFormData({ ...formData, email: e.target.value });
                      if (fieldErrors.email) setFieldErrors({ ...fieldErrors, email: "" });
                    }}
                    placeholder="e.g. adeyemi@example.com"
                    className={`w-full pl-10 pr-4 py-3 rounded-xl border text-sm text-slate-800 focus:outline-none focus:ring-2 transition-all ${
                      fieldErrors.email
                        ? "border-red-400 focus:ring-red-300 form-error-anchor"
                        : "border-slate-300 focus:border-emerald-600 focus:ring-emerald-100"
                    }`}
                  />
                </div>
                {fieldErrors.email && (
                  <p className="mt-1 text-xs text-red-600 font-medium">{fieldErrors.email}</p>
                )}
              </div>
            </div>
          </div>

          {/* Step 3: Intelligent Conditional Section based on Pathway */}
          <div className="pt-4 border-t border-slate-100 space-y-5 animate-fadeIn">
            <h3 className="text-sm font-bold text-ridoh-navy">
              {requestPathway === "doctor-consultation"
                ? "3. Doctor Consultation Details & Health Concerns"
                : "3. Product / Programme Enquiry Details"}
            </h3>

            {requestPathway === "doctor-consultation" ? (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {/* Consultation Format */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Consultation Preference
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      {[
                        {
                          label: "🏢 Physical (Lagos)",
                          val: "Physical Consultation (Lagos Clinic)",
                        },
                        {
                          label: "💻 Online / Virtual",
                          val: "Online / Virtual Doctor Consultation",
                        },
                      ].map((opt) => (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() =>
                            setFormData({ ...formData, consultationFormat: opt.val })
                          }
                          className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                            formData.consultationFormat === opt.val
                              ? "bg-emerald-50 border-emerald-600 text-emerald-950"
                              : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Preferred Appointment Timeframe */}
                  <div>
                    <label
                      htmlFor="preferredTimeframe"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                    >
                      Preferred Consultation Timeframe
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <Calendar className="w-4 h-4" />
                      </div>
                      <select
                        id="preferredTimeframe"
                        value={formData.preferredTimeframe}
                        onChange={(e) =>
                          setFormData({ ...formData, preferredTimeframe: e.target.value })
                        }
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800 bg-white"
                      >
                        <option value="As soon as possible">As soon as possible</option>
                        <option value="Within this week">Within this week</option>
                        <option value="Next week">Next week</option>
                        <option value="Flexible">Flexible schedule</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Conditional Follow-up: Only show Physical Clinic Location if Physical Consultation is selected */}
                {formData.consultationFormat === "Physical Consultation (Lagos Clinic)" && (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2 animate-fadeIn">
                    <label className="block text-xs font-bold uppercase tracking-wider text-ridoh-navy">
                      Physical Clinic Location
                    </label>
                    <div className="flex items-center gap-2.5 p-3 rounded-xl border bg-white border-emerald-600 text-emerald-950 shadow-2xs text-xs font-semibold">
                      <input
                        type="radio"
                        name="preferredClinic"
                        checked
                        readOnly
                        className="text-emerald-600 focus:ring-emerald-500"
                      />
                      <span>67 B H St, Ipaja, Lagos State 102213, Nigeria</span>
                    </div>
                  </div>
                )}

                {/* Brief Description of Concerns */}
                <div>
                  <label
                    htmlFor="concernsSummary"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                  >
                    Tell Us Briefly About Your Concerns
                  </label>
                  <div className="relative">
                    <textarea
                      id="concernsSummary"
                      rows={3}
                      value={formData.concernsSummary || ""}
                      onChange={(e) =>
                        setFormData({ ...formData, concernsSummary: e.target.value })
                      }
                      placeholder="Briefly describe the health concerns or wellness goals you would like to discuss with the RIDOH doctor..."
                      className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:border-emerald-600 focus:ring-emerald-100 transition-all"
                    />
                  </div>
                </div>
              </div>
            ) : (
              /* Conditional View: Product / Programme Enquiry */
              <div className="space-y-5 animate-fadeIn">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="interest"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                    >
                      Product / Programme of Interest <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="interest"
                      required
                      value={formData.interest}
                      onChange={(e) => setFormData({ ...formData, interest: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm text-slate-800 bg-white"
                    >
                      {productInterestOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="enquiryType"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                    >
                      Nature of Enquiry <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="enquiryType"
                      required
                      value={formData.enquiryType}
                      onChange={(e) =>
                        setFormData({ ...formData, enquiryType: e.target.value })
                      }
                      className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm text-slate-800 bg-white"
                    >
                      {productEnquiryTypes.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="concernsSummaryProduct"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                  >
                    Questions or Additional Notes{" "}
                    <span className="text-slate-400 text-[10px] font-normal">(Optional)</span>
                  </label>
                  <textarea
                    id="concernsSummaryProduct"
                    rows={2}
                    value={formData.concernsSummary || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, concernsSummary: e.target.value })
                    }
                    placeholder="Let us know any questions about dosage, pricing, or availability..."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800"
                  />
                </div>
              </div>
            )}

            {/* Preferred Contact & Referral Source */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                  Preferred Follow-Up Channel <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["WhatsApp", "Phone Call", "Email"] as const).map((method) => (
                    <label
                      key={method}
                      className={`flex items-center justify-center p-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                        formData.preferredContact === method
                          ? "bg-emerald-50 border-emerald-600 text-emerald-950 shadow-2xs"
                          : "border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <input
                        type="radio"
                        name="preferredContact"
                        value={method}
                        checked={formData.preferredContact === method}
                        onChange={() =>
                          setFormData({ ...formData, preferredContact: method })
                        }
                        className="sr-only"
                      />
                      <span>{method}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="referralSource"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                >
                  How Did You Hear About RIDOH?{" "}
                  <span className="text-slate-400 text-[10px] font-normal">(Optional)</span>
                </label>
                <select
                  id="referralSource"
                  value={formData.referralSource}
                  onChange={(e) =>
                    setFormData({ ...formData, referralSource: e.target.value })
                  }
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm text-slate-800 bg-white"
                >
                  {referralOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Live Review Summary Before Submitting */}
          {formData.fullName.trim().length >= 2 && (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 text-xs space-y-1.5 animate-fadeIn">
              <div className="font-bold text-ridoh-navy flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-emerald-700" />
                <span>Review Your Request Summary</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-slate-600 pt-1">
                <div>
                  <strong>Name:</strong> {formData.fullName} ({formData.customerType})
                </div>
                <div>
                  <strong>Contact:</strong> {formData.phone} ({formData.preferredContact})
                </div>
                <div>
                  <strong>Request:</strong>{" "}
                  {requestPathway === "doctor-consultation"
                    ? `Doctor Consultation (${formData.consultationFormat})`
                    : `${formData.interest} (${formData.enquiryType})`}
                </div>
                <div>
                  <strong>Location:</strong> {formData.location || "Not yet entered"}
                </div>
              </div>
            </div>
          )}

          {/* Privacy Notice Consent */}
          <div className="pt-2">
            <label className="flex items-start gap-3 cursor-pointer group">
              <input
                type="checkbox"
                required
                checked={formData.consent}
                onChange={(e) => {
                  setFormData({ ...formData, consent: e.target.checked });
                  if (fieldErrors.consent) setFieldErrors({ ...fieldErrors, consent: "" });
                }}
                className="mt-1 w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
              />
              <span className="text-xs text-slate-600 leading-relaxed group-hover:text-slate-800">
                I consent to RIDOH Naturopathic Healthcare contacting me regarding this consultation request or enquiry using the contact details provided.
              </span>
            </label>
            {fieldErrors.consent && (
              <p className="mt-1 text-xs text-red-600 font-medium">{fieldErrors.consent}</p>
            )}
          </div>

          {/* Submit Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 px-6 rounded-2xl text-base font-bold text-white bg-ridoh-navy hover:bg-ridoh-navy-light disabled:bg-slate-400 shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Submitting Your Request...</span>
                </>
              ) : (
                <>
                  <Send className="w-5 h-5 text-emerald-300" />
                  <span>
                    {requestPathway === "doctor-consultation"
                      ? "Submit Doctor Consultation Request"
                      : "Submit Product Enquiry"}
                  </span>
                </>
              )}
            </button>
          </div>

          {/* Security note */}
          <div className="flex items-center justify-center gap-2 text-slate-500 text-[11px] pt-1">
            <Lock className="w-3.5 h-3.5 text-emerald-700" />
            <span>Your contact data is handled confidentially and never sold or shared.</span>
          </div>
        </form>
      </div>
    </div>
  );
}
