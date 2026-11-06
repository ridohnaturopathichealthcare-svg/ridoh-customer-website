"use client";

import React, { useState, useEffect } from "react";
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
  HelpCircle,
  Info,
} from "lucide-react";
import { CustomerRegistrationPayload, SubmissionResponse } from "@/lib/types";
import ProgramSelector, { IntakeMode } from "./ProgramSelector";
import AutismIntakeForm from "./AutismIntakeForm";

export default function RegistrationForm() {
  const [intakeMode, setIntakeMode] = useState<IntakeMode>("autism-intake");
  const [formData, setFormData] = useState<CustomerRegistrationPayload>({
    fullName: "",
    phone: "",
    whatsapp: "",
    email: "",
    location: "",
    customerType: "New Customer",
    interest: "Neuro Recovery Package",
    enquiryType: "Programme Information & Suitability",
    preferredContact: "WhatsApp",
    referralSource: "Social Media (Facebook / Instagram)",
    consent: false,
    honeypot: "",
  });

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [submissionResult, setSubmissionResult] = useState<SubmissionResponse | null>(null);

  // Check URL hash on initial client load
  useEffect(() => {
    if (typeof window !== "undefined") {
      const hash = window.location.hash.toLowerCase();
      if (hash.includes("enquiry") || hash.includes("standard")) {
        setIntakeMode("standard-enquiry");
      } else if (hash.includes("autism")) {
        setIntakeMode("autism-intake");
      }
    }
  }, []);

  const handleSelectMode = (mode: IntakeMode, defaultInterest?: string) => {
    setIntakeMode(mode);
    if (defaultInterest) {
      setFormData((prev) => ({ ...prev, interest: defaultInterest }));
    }
  };

  const interestOptions = [
    "Neuro Recovery Package",
    "Premium Treatment Plan",
    "Vital Kits (Vital Tonic, Liquid, Capsule, T.form)",
    "Holistic Health Consultation",
    "Personalized Nutrition & Detox Guidance",
    "General Enquiry / Other",
  ];

  const enquiryTypeOptions = [
    "Programme Information & Suitability",
    "Pricing & Fee Schedule",
    "Consultation Booking / Appointment",
    "Product Availability & Purchase",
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

    if (formData.email && formData.email.trim().length > 0) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email.trim())) {
        errors.email = "Please enter a valid email address or leave it blank.";
      }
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
      firstError?.scrollIntoView({ behavior: "smooth" });
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/enquiry", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const data: SubmissionResponse = await res.json();
      setSubmissionResult(data);

      if (data.success) {
        // Clear form on confirmed write
        setFormData({
          fullName: "",
          phone: "",
          whatsapp: "",
          email: "",
          location: "",
          customerType: "New Customer",
          interest: "Neuro Recovery Package",
          enquiryType: "Programme Information & Suitability",
          preferredContact: "WhatsApp",
          referralSource: "Social Media (Facebook / Instagram)",
          consent: false,
          honeypot: "",
        });
      } else if (data.details) {
        setFieldErrors(data.details);
      }
    } catch (err: any) {
      setSubmissionResult({
        success: false,
        message:
          "Network communication error. Please check your internet connection or reach our WhatsApp line directly.",
        code: "NETWORK_ERROR",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="register" className="py-20 bg-gradient-to-b from-white to-[#f5f8f5]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Interactive Program / Pathway Selector */}
        <ProgramSelector
          currentMode={intakeMode}
          onSelectMode={handleSelectMode}
        />

        {intakeMode === "autism-intake" ? (
          <AutismIntakeForm />
        ) : (
          /* Form Container for Standard Enquiry */
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xl overflow-hidden">
          
          {/* Header Banner */}
          <div className="relative bg-ridoh-navy p-6 sm:p-10 text-white">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 text-center sm:text-left">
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
                  Customer Registration &amp; Enquiry
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  Connect With RIDOH Naturopathic Care
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed">
                  Please provide your contact details and wellness interests below.
                  Our team will record your request and get in touch via your preferred channel.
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
                    <h3 className="text-lg font-bold">Enquiry Recorded Successfully!</h3>
                    <p className="text-xs text-emerald-800">
                      Your submission has been securely written to our intake records.
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-white border border-emerald-200 text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-medium">Registration Reference:</span>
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
                  Thank you for reaching out to RIDOH Naturopathic Healthcare. A clinical coordinator will contact you shortly via your preferred channel.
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
              
              {/* Anti-bot Honeypot field (hidden from genuine users) */}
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

              {/* Row 1: Full Name & Customer Type */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-6">
                
                {/* Full Name */}
                <div className="sm:col-span-8">
                  <label htmlFor="fullName" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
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

                {/* Customer Type */}
                <div className="sm:col-span-4">
                  <label htmlFor="customerType" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Customer Status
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
                    <option value="New Customer">New Customer</option>
                    <option value="Existing Customer">Existing Customer</option>
                  </select>
                </div>

              </div>

              {/* Row 2: Phone Number & WhatsApp Number */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                
                {/* Phone Number */}
                <div>
                  <label htmlFor="phone" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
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

                {/* WhatsApp Number (Optional) */}
                <div>
                  <label htmlFor="whatsapp" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    WhatsApp Number <span className="text-slate-400 text-[10px] font-normal">(Optional)</span>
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
                      placeholder="Same as phone or WhatsApp number"
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:border-emerald-600 focus:ring-emerald-100 transition-all"
                    />
                  </div>
                </div>

              </div>

              {/* Row 3: Email & Location */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                
                {/* Email Address (Optional) */}
                <div>
                  <label htmlFor="email" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Email Address <span className="text-slate-400 text-[10px] font-normal">(Optional)</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Mail className="w-4 h-4" />
                    </div>
                    <input
                      type="email"
                      id="email"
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

                {/* State / City / Location */}
                <div>
                  <label htmlFor="location" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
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
                      placeholder="e.g. Ipaja, Lagos or Abuja"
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

              </div>

              {/* Row 4: Interest & Nature of Enquiry */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                
                {/* Product / Service of Interest */}
                <div>
                  <label htmlFor="interest" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Service / Programme of Interest <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="interest"
                    required
                    value={formData.interest}
                    onChange={(e) => setFormData({ ...formData, interest: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:border-emerald-600 focus:ring-emerald-100 transition-all"
                  >
                    {interestOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Nature of Enquiry */}
                <div>
                  <label htmlFor="enquiryType" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Nature of Enquiry <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="enquiryType"
                    required
                    value={formData.enquiryType}
                    onChange={(e) => setFormData({ ...formData, enquiryType: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:border-emerald-600 focus:ring-emerald-100 transition-all"
                  >
                    {enquiryTypeOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

              </div>

              {/* Row 5: Preferred Contact & Referral Source */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                
                {/* Preferred Contact Method */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                    Preferred Contact Method <span className="text-red-500">*</span>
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
                          onChange={() => setFormData({ ...formData, preferredContact: method })}
                          className="sr-only"
                        />
                        <span>{method}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Referral Source */}
                <div>
                  <label htmlFor="referralSource" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    How Did You Hear About RIDOH? <span className="text-slate-400 text-[10px] font-normal">(Optional)</span>
                  </label>
                  <select
                    id="referralSource"
                    value={formData.referralSource}
                    onChange={(e) => setFormData({ ...formData, referralSource: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:border-emerald-600 focus:ring-emerald-100 transition-all"
                  >
                    {referralOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

              </div>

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
                    I consent to RIDOH Naturopathic Healthcare contacting me regarding this enquiry using the contact details provided. I understand that this form is for enquiry and registration purposes only and does not collect medical histories.
                  </span>
                </label>
                {fieldErrors.consent && (
                  <p className="mt-1 text-xs text-red-600 font-medium">{fieldErrors.consent}</p>
                )}
              </div>

              {/* Submit Button */}
              <div className="pt-4">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 px-6 rounded-2xl text-base font-bold text-white bg-ridoh-navy hover:bg-ridoh-navy-light disabled:bg-slate-400 shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Recording Your Submission...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-5 h-5 text-emerald-300" />
                      <span>Submit Registration &amp; Enquiry</span>
                    </>
                  )}
                </button>
              </div>

              {/* Security note */}
              <div className="flex items-center justify-center gap-2 text-slate-500 text-[11px] pt-2">
                <Lock className="w-3.5 h-3.5 text-emerald-700" />
                <span>Your contact data is handled confidentially and never sold or shared.</span>
              </div>

            </form>

          </div>

        </div>
        )}

      </div>
    </section>
  );
}
