import React from "react";
import { Metadata } from "next";
import Image from "next/image";
import {
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  Layers,
  MapPin,
  AlertTriangle,
  ArrowDown,
} from "lucide-react";
import DedicatedPageHeader from "@/components/DedicatedPageHeader";
import AutismIntakeForm from "@/components/AutismIntakeForm";
import ClinicalProtocolGuide from "@/components/ClinicalProtocolGuide";
import { OFFICIAL_CLINIC_ADDRESS } from "@/lib/clinic-info";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Core Holistic Program — Parent & Child Assessment | RIDOH Naturopathic Healthcare",
  description:
    "Official Parent & Child Intake / Assessment Form for the RIDOH Core Holistic Program (Three-Phase Package Structured Support). Complete all 12 sections online.",
  openGraph: {
    title: "RIDOH Core Holistic Program (Three-Phase Package) — Assessment Form",
    description:
      "Structured three-phase autism support package. Complete the 12-section Parent & Child Intake / Assessment Form online.",
    type: "website",
  },
};

export default function CoreHolisticPage() {
  const coreComponents = [
    {
      title: "Assessment & Initial Support",
      desc: "Structured evaluation of your child’s developmental profile, medical history, nutrition, and daily support priorities.",
    },
    {
      title: "Personalized Ongoing Support",
      desc: "Tailored phase-by-phase care plan adjusted to your child’s individual constitution and developmental needs.",
    },
    {
      title: "Review & Maintenance",
      desc: "Progressive monitoring to consolidate gains, review tolerance, and sustain supportive routines at home.",
    },
    {
      title: "RIDOH Three-Phase Herbal Package",
      desc: "Structured three-phase botanical formulations reviewed against your child’s age, health history, and sensitivities.",
    },
    {
      title: "Nutrition Guidance",
      desc: "Practical dietary and digestive support recommendations tailored to selective eating and gut comfort.",
    },
    {
      title: "Scheduled Reviews",
      desc: "Coordinated physical or virtual check-ins with the RIDOH care team to track meaningful progress.",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#faf9fc]">
      <DedicatedPageHeader
        programmeTitle="RIDOH Core Holistic Program • Three-Phase Package"
        shareText="RIDOH Core Holistic Program (Three-Phase Package Structured Support) — Complete the 12-section Parent & Child Intake / Assessment Form here:"
        formAnchor="#form-section"
        ctaLabel="Start 12-Section Form"
      />

      <main className="flex-grow">
        {/* Hero & Programme Overview */}
        <section className="relative overflow-hidden pt-12 pb-16 md:pt-16 md:pb-20 bg-ridoh-navy-dark border-b border-emerald-900/40">
          {/* Realistic Naturopathic Sanctuary Background */}
          <div
            className="absolute inset-0 bg-cover bg-center pointer-events-none"
            style={{ backgroundImage: "url('/images/sections/programmes-wellness-bg.jpg')" }}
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
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>Three-Phase Package • Structured Support</span>
                </div>

                <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white tracking-tight leading-tight drop-shadow-sm">
                  Core Holistic <span className="text-amber-300">Autism Program</span>
                </h1>
                <p className="text-sm sm:text-base font-bold text-emerald-300 uppercase tracking-wide">
                  Parent &amp; Child Intake / Assessment Form
                </p>

                <p className="text-sm sm:text-base text-slate-100 leading-relaxed">
                  Dear Parent/Guardian, thank you for considering the RIDOH Core Holistic Program. This page provides the programme overview and the official 12-section assessment form to help our team understand your child’s developmental, medical, nutritional, and daily support needs before consultation.
                </p>

                {/* Key Programme Metrics Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-3 text-left">
                  <div
                    className="p-4 rounded-2xl border border-emerald-400/40 shadow-md flex items-center gap-3.5"
                    style={{ backgroundColor: "rgba(13, 34, 60, 0.78)" }}
                  >
                    <div className="w-11 h-11 rounded-xl bg-emerald-500/25 text-emerald-300 flex items-center justify-center flex-shrink-0">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-200 block">
                        Clinical Intake
                      </span>
                      <span className="text-sm font-extrabold text-white">
                        12-Section Assessment
                      </span>
                    </div>
                  </div>

                  <div
                    className="p-4 rounded-2xl border border-amber-400/40 shadow-md flex items-center gap-3.5"
                    style={{ backgroundColor: "rgba(13, 34, 60, 0.78)" }}
                  >
                    <div className="w-11 h-11 rounded-xl bg-amber-500/25 text-amber-300 flex items-center justify-center flex-shrink-0">
                      <Layers className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-amber-200 block">
                        Package Structure
                      </span>
                      <span className="text-sm font-extrabold text-amber-300">
                        Three-Phase Structured Support
                      </span>
                    </div>
                  </div>

                  <div
                    className="p-4 rounded-2xl border border-sky-400/40 shadow-md flex items-center gap-3.5"
                    style={{ backgroundColor: "rgba(13, 34, 60, 0.78)" }}
                  >
                    <div className="w-11 h-11 rounded-xl bg-sky-500/25 text-sky-300 flex items-center justify-center flex-shrink-0">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-sky-200 block">
                        Clinic Location &amp; Remote
                      </span>
                      <span className="text-xs font-extrabold text-white">
                        {OFFICIAL_CLINIC_ADDRESS}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 flex flex-wrap items-center justify-center lg:justify-start gap-3">
                  <a
                    href="#form-section"
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 shadow-lg transition-all"
                  >
                    <span>Proceed Directly to 12-Section Assessment Form</span>
                    <ArrowDown className="w-4 h-4 text-slate-950" />
                  </a>
                  <ClinicalProtocolGuide
                    defaultTab="phases"
                    buttonLabel="Read 3-Phase Protocol & Diet Guide"
                    buttonVariant="emerald"
                  />
                </div>
              </div>

              {/* Right Column: Official Programme Visual Card */}
              <div className="lg:col-span-5">
                <div className="relative rounded-3xl overflow-hidden shadow-2xl border-4 border-amber-400/80 bg-white max-w-md mx-auto">
                  <div className="relative aspect-square w-full">
                    <Image
                      src="/images/programmes/core-holistic-program.jpg"
                      alt="RIDOH Core Holistic Autism Program"
                      fill
                      priority
                      sizes="(max-width: 1024px) 100vw, 420px"
                      className="object-cover"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Programme Components & Disclaimers */}
            <div className="mt-12 bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 border-b border-slate-100">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-purple-800">
                    Core Holistic Package Components
                  </span>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-ridoh-navy">
                    Structured Three-Phase Autism Support Package
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-900 bg-purple-50 px-3 py-1.5 rounded-xl border border-purple-200 self-start sm:self-auto">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>12-Section Digital Assessment</span>
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
                {coreComponents.map((comp, idx) => {
                  const isBrand = idx % 2 === 1;
                  return (
                    <div
                      key={idx}
                      className={`group p-5 rounded-2xl border-2 space-y-2 transition-all duration-300 cursor-pointer hover:-translate-y-1.5 ${
                        isBrand
                          ? "bg-gradient-to-br from-[#163459] to-[#135332] text-white border-emerald-400/50 shadow-md hover:shadow-xl hover:border-amber-400"
                          : "bg-white hover:bg-gradient-to-br hover:from-[#163459] hover:to-[#135332] text-slate-800 hover:text-white border-emerald-100 hover:border-amber-400 shadow-xs hover:shadow-xl"
                      }`}
                    >
                      <div
                        className={`flex items-center gap-2 font-bold text-sm transition-colors duration-300 ${
                          isBrand
                            ? "text-amber-300 group-hover:text-white"
                            : "text-ridoh-navy group-hover:text-amber-300"
                        }`}
                      >
                        <CheckCircle2
                          className={`w-4 h-4 flex-shrink-0 transition-colors duration-300 ${
                            isBrand
                              ? "text-emerald-300 group-hover:text-amber-300"
                              : "text-emerald-600 group-hover:text-emerald-300"
                          }`}
                        />
                        <span>{comp.title}</span>
                      </div>
                      <p
                        className={`text-xs leading-relaxed pl-6 transition-colors duration-300 ${
                          isBrand
                            ? "text-slate-100 group-hover:text-white"
                            : "text-slate-600 group-hover:text-slate-100"
                        }`}
                      >
                        {comp.desc}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Package Scope & Clinical Suitability Disclaimers */}
              <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 text-amber-950 space-y-1.5 leading-relaxed">
                  <div className="font-bold flex items-center gap-1.5 text-amber-900">
                    <ShieldCheck className="w-4 h-4 text-amber-700 flex-shrink-0" />
                    <span>Package &amp; Additional Items Information</span>
                  </div>
                  <p>
                    Superfood, camel milk, and shipping are arranged separately and are not included in the standard three-phase package. Please ask the RIDOH team to confirm the current written itemization and schedule before enrollment.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-red-50/70 border border-red-200 text-red-950 space-y-1.5 leading-relaxed">
                  <div className="font-bold flex items-center gap-1.5 text-red-900">
                    <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" />
                    <span>Clinical Suitability &amp; Urgent Care Notice</span>
                  </div>
                  <p>
                    Exact recommendations and suitability of any product or intervention are reviewed against the child’s age, medical history, allergies, and current medications. For a seizure, sudden loss of skills, serious feeding/hydration problem, or breathing difficulty, seek prompt emergency medical care.
                  </p>
                </div>
              </div>

              {/* Clinic Location Bar */}
              <div className="mt-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600">
                <div>
                  <strong className="text-ridoh-navy">Clinic Location:</strong> {OFFICIAL_CLINIC_ADDRESS}
                </div>
                <div>
                  <strong className="text-ridoh-navy">Consultations:</strong> In-Person at our Ipaja Clinic or Online Virtual Consultation
                </div>
              </div>
            </div>

            {/* Interactive Clinical Protocol, 12-Formulation Guide & Brain-Healing Diet Plan */}
            <div className="mt-8">
              <ClinicalProtocolGuide showInlinePreview />
            </div>
          </div>
        </section>

        {/* Dedicated 12-Section Parent & Child Assessment Form */}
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
          <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <AutismIntakeForm programType="core-holistic" />
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
