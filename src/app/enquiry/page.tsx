import React from "react";
import { Metadata } from "next";
import Image from "next/image";
import {
  Stethoscope,
  Brain,
  Pill,
  HeartPulse,
  CheckCircle2,
  ShieldCheck,
  MapPin,
  ArrowDown,
} from "lucide-react";
import DedicatedPageHeader from "@/components/DedicatedPageHeader";
import RegistrationForm from "@/components/RegistrationForm";
import { OFFICIAL_CLINIC_ADDRESS } from "@/lib/clinic-info";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Book a Consultation with the Doctor | RIDOH Naturopathic Healthcare",
  description:
    "Submit a request to book a consultation with a RIDOH doctor. Tell us briefly about your concerns and our team will follow up with you.",
  openGraph: {
    title: "Book a Consultation with the Doctor | RIDOH Naturopathic Healthcare",
    description:
      "Submit a request to book a consultation with a RIDOH doctor. Tell us briefly about your concerns and our team will follow up with you.",
    type: "website",
  },
};

export default function EnquiryPage() {
  const consultationHighlights = [
    {
      icon: HeartPulse,
      badge: "Primary Pathway",
      title: "One-on-One Doctor Consultation",
      desc: "Schedule a private clinical consultation with a RIDOH naturopathic doctor to discuss your health concerns, history, and personalized wellness goals.",
      points: [
        `Physical Consultations (${OFFICIAL_CLINIC_ADDRESS})`,
        "Online / Virtual Doctor Consultations",
        "Follow-up & Existing Patient Reviews",
      ],
    },
    {
      icon: Brain,
      badge: "Multi-Phase Protocol",
      title: "Neuro Recovery Package Enquiries",
      desc: "Discuss eligibility and suitability for our structured progressive protocol supporting neurological vitality, digestive balance, and metabolic stability.",
      points: [
        "Phase 1: Foundational Gut-Brain Balance",
        "Phase 2: Targeted Neurological Support",
        "Phase 3: Restorative Consolidation",
      ],
    },
    {
      icon: Pill,
      badge: "Botanical Remedies",
      title: "Vital Kits & Wellness Products",
      desc: "Enquire about pure, carefully prepared herbal formulations designed to support systemic vitality, immune resilience, and internal cleansing.",
      points: [
        "Vital Tonic & Vital Liquid",
        "Vital Capsule Formulations",
        "Vital T.form Restorative Blend",
      ],
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f8f5]">
      <DedicatedPageHeader
        programmeTitle="Book a Consultation with a RIDOH Doctor"
        shareText="Book a Consultation with a RIDOH Doctor — Submit a request and tell us briefly about your concerns:"
        formAnchor="#form-section"
        ctaLabel="Book Consultation"
      />

      <main className="flex-grow">
        {/* Hero & Consultation Overview */}
        <section className="relative overflow-hidden pt-12 pb-16 md:pt-16 md:pb-20 bg-ridoh-navy-dark border-b border-emerald-900/40">
          {/* Realistic Naturopathic Sanctuary Background */}
          <div
            className="absolute inset-0 bg-cover bg-center pointer-events-none"
            style={{ backgroundImage: "url('/images/sections/hero-naturopathy-bg.jpg')" }}
          />
          {/* Guaranteed Dimmed RIDOH Brand Overlay */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "linear-gradient(135deg, rgba(10, 25, 47, 0.92) 0%, rgba(22, 52, 89, 0.88) 55%, rgba(15, 68, 43, 0.90) 100%)",
            }}
          />

          <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 text-center lg:text-left space-y-4">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-bold uppercase tracking-wider">
                  <Stethoscope className="w-3.5 h-3.5 text-amber-300" />
                  <span>Doctor Consultation Booking &amp; Clinical Follow-Up</span>
                </div>

                <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white tracking-tight leading-tight drop-shadow-sm">
                  Book a Consultation <span className="text-amber-300">with the Doctor</span>
                </h1>

                <p className="text-sm sm:text-base text-slate-100 leading-relaxed max-w-2xl mx-auto lg:mx-0">
                  Submit a request to book a consultation with a RIDOH doctor. Tell us briefly about your concerns and our team will follow up with you.
                </p>

                <div className="pt-2">
                  <a
                    href="#form-section"
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 shadow-lg transition-all"
                  >
                    <span>Proceed to Doctor Consultation Request Form</span>
                    <ArrowDown className="w-4 h-4 text-slate-950" />
                  </a>
                </div>
              </div>

              {/* Right Column: Official Consultation Visual Card */}
              <div className="lg:col-span-5">
                <div className="relative rounded-3xl overflow-hidden shadow-2xl border-4 border-amber-400/80 bg-white max-w-md mx-auto">
                  <div className="relative aspect-square w-full">
                    <Image
                      src="/images/programmes/book-consultation.jpg"
                      alt="Book a Consultation with a RIDOH Doctor"
                      fill
                      priority
                      sizes="(max-width: 1024px) 100vw, 420px"
                      className="object-cover"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Consultation & Product Enquiry Overview Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-12">
              {consultationHighlights.map((cat, idx) => {
                const IconComponent = cat.icon;
                const isBrand = idx === 1;
                return (
                  <div
                    key={idx}
                    className={`group rounded-2xl border-2 p-6 shadow-md hover:shadow-2xl flex flex-col justify-between space-y-4 transition-all duration-300 cursor-pointer hover:-translate-y-2 ${
                      isBrand
                        ? "bg-gradient-to-br from-[#163459] to-[#135332] text-white border-emerald-400/50 hover:border-amber-400"
                        : "bg-white hover:bg-gradient-to-br hover:from-[#163459] hover:to-[#135332] text-slate-800 hover:text-white border-slate-200/90 hover:border-amber-400"
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span
                          className={`px-2.5 py-0.5 rounded-full border font-bold text-[10px] uppercase tracking-wider transition-colors duration-300 ${
                            isBrand
                              ? "bg-white/15 text-amber-300 border-amber-300/40 group-hover:bg-amber-400 group-hover:text-slate-950"
                              : "bg-emerald-50 text-emerald-800 border-emerald-200 group-hover:bg-amber-400 group-hover:text-slate-950 group-hover:border-amber-400"
                          }`}
                        >
                          {cat.badge}
                        </span>
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 ${
                            isBrand
                              ? "bg-white/15 text-amber-300 group-hover:bg-amber-400 group-hover:text-slate-950"
                              : "bg-slate-100 text-ridoh-navy group-hover:bg-amber-400 group-hover:text-slate-950"
                          }`}
                        >
                          <IconComponent className="w-5 h-5" />
                        </div>
                      </div>

                      <h2
                        className={`text-lg font-extrabold transition-colors duration-300 ${
                          isBrand
                            ? "text-white group-hover:text-amber-300"
                            : "text-ridoh-navy group-hover:text-amber-300"
                        }`}
                      >
                        {cat.title}
                      </h2>

                      <p
                        className={`text-xs leading-relaxed transition-colors duration-300 ${
                          isBrand
                            ? "text-slate-100 group-hover:text-white"
                            : "text-slate-600 group-hover:text-slate-100"
                        }`}
                      >
                        {cat.desc}
                      </p>
                    </div>

                    <ul
                      className={`space-y-1.5 pt-3 border-t text-xs transition-colors duration-300 ${
                        isBrand
                          ? "border-white/15 text-slate-100 group-hover:border-white/25"
                          : "border-slate-100 text-slate-700 group-hover:border-white/20 group-hover:text-slate-100"
                      }`}
                    >
                      {cat.points.map((pt, i) => (
                        <li key={i} className="flex items-center gap-2">
                          <CheckCircle2
                            className={`w-3.5 h-3.5 flex-shrink-0 transition-colors duration-300 ${
                              isBrand
                                ? "text-amber-300"
                                : "text-emerald-600 group-hover:text-amber-300"
                            }`}
                          />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>

            {/* Disclaimer & Clinic Info */}
            <div className="mt-6 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs text-slate-600">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-700 flex-shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-800">Consultation &amp; Privacy Notice:</strong> Your request is shared directly with our consultation scheduling team so a RIDOH doctor or coordinator can follow up with you via your preferred channel.
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-ridoh-navy font-semibold">
                <MapPin className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>{OFFICIAL_CLINIC_ADDRESS}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Dedicated Doctor Consultation & Enquiry Form */}
        <section id="form-section" className="relative overflow-hidden py-14 sm:py-20 bg-ridoh-navy-dark">
          <div
            className="absolute inset-0 bg-cover bg-center pointer-events-none"
            style={{ backgroundImage: "url('/images/sections/programmes-wellness-bg.jpg')" }}
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "linear-gradient(180deg, rgba(10, 25, 47, 0.90) 0%, rgba(22, 52, 89, 0.86) 50%, rgba(14, 61, 41, 0.92) 100%)",
            }}
          />
          <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <RegistrationForm mode="standalone" />
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
