import React from "react";
import { Metadata } from "next";
import {
  Activity,
  CheckCircle2,
  ShieldCheck,
  MapPin,
  AlertTriangle,
  ArrowDown,
  HeartPulse,
  ClipboardCheck,
} from "lucide-react";
import DedicatedPageHeader from "@/components/DedicatedPageHeader";
import CerebralPalsyIntakeForm from "@/components/CerebralPalsyIntakeForm";
import { OFFICIAL_CLINIC_ADDRESS } from "@/lib/clinic-info";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Cerebral Palsy (CP) Assessment | RIDOH Naturopathic Healthcare",
  description:
    "Official Cerebral Palsy (CP) Clinical Assessment Form for RIDOH Naturopathic Healthcare. Complete the 4-page patient and caregiver assessment online before consultation.",
  openGraph: {
    title: "RIDOH Cerebral Palsy (CP) Clinical Assessment Form",
    description:
      "Complete the concise 4-page Cerebral Palsy (CP) Clinical Assessment Form online for RIDOH clinician review and consultation.",
    type: "website",
  },
};

export default function CerebralPalsyPage() {
  const cpPillars = [
    {
      title: "Patient & Caregiver History",
      desc: "Captures key details about diagnosis, early birth factors, vaccination history, and daily priorities.",
    },
    {
      title: "Movement & Communication Profile",
      desc: "Documents independent mobility, assistive equipment, communication style, stiffness, spasms, or pain.",
    },
    {
      title: "Feeding, Safety & Seizure Review",
      desc: "Highlights feeding methods, swallowing or chest concerns, seizure history, and current therapies.",
    },
    {
      title: "Medicines, Herbals & Allergies",
      desc: "Reviews all prescription drugs, supplements, herbal products, and allergies for safe clinical planning.",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc]">
      <DedicatedPageHeader
        programmeTitle="RIDOH Cerebral Palsy (CP) • Clinical Assessment"
        shareText="RIDOH Cerebral Palsy (CP) Clinical Assessment — Complete the quick 4-page patient & caregiver assessment form here:"
        formAnchor="#form-section"
        ctaLabel="Start 4-Page Form"
      />

      <main className="flex-grow">
        {/* Hero & Programme Overview */}
        <section className="relative overflow-hidden pt-12 pb-16 md:pt-16 md:pb-20 bg-ridoh-navy-dark border-b border-teal-900/40">
          <div
            className="absolute inset-0 bg-cover bg-center pointer-events-none"
            style={{ backgroundImage: "url('/images/sections/programmes-wellness-bg.jpg')" }}
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "linear-gradient(135deg, rgba(10, 25, 47, 0.94) 0%, rgba(15, 52, 82, 0.90) 55%, rgba(13, 79, 73, 0.92) 100%)",
            }}
          />

          <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mx-auto text-center space-y-4">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-500/20 border border-teal-400/40 text-teal-200 text-xs font-bold uppercase tracking-wider">
                <Activity className="w-3.5 h-3.5 text-amber-300" />
                <span>Neuro-Support • Cerebral Palsy Care</span>
              </div>

              <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white tracking-tight leading-tight drop-shadow-sm">
                Cerebral Palsy <span className="text-amber-300">(CP) Assessment</span>
              </h1>

              <p className="text-sm sm:text-base text-slate-100 leading-relaxed">
                This concise 4-page clinical assessment helps our medical team review movement, communication, feeding safety, birth and vaccination history, seizures, and current medicines before your consultation. Answer what you know — nothing is mandatory.
              </p>

              {/* Key Programme Metrics Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-3 text-left">
                <div
                  className="p-4 rounded-2xl border border-teal-400/40 shadow-md flex items-center gap-3.5"
                  style={{ backgroundColor: "rgba(13, 34, 60, 0.78)" }}
                >
                  <div className="w-11 h-11 rounded-xl bg-teal-500/25 text-teal-300 flex items-center justify-center flex-shrink-0">
                    <ClipboardCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-teal-200 block">
                      Clinical Intake
                    </span>
                    <span className="text-sm font-extrabold text-white">
                      4-Page Assessment
                    </span>
                  </div>
                </div>

                <div
                  className="p-4 rounded-2xl border border-amber-400/40 shadow-md flex items-center gap-3.5"
                  style={{ backgroundColor: "rgba(13, 34, 60, 0.78)" }}
                >
                  <div className="w-11 h-11 rounded-xl bg-amber-500/25 text-amber-300 flex items-center justify-center flex-shrink-0">
                    <HeartPulse className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-200 block">
                      Clinician Review
                    </span>
                    <span className="text-sm font-extrabold text-amber-300">
                      Auto-Structured Brief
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
                      Clinic &amp; Remote
                    </span>
                    <span className="text-xs font-extrabold text-white">
                      {OFFICIAL_CLINIC_ADDRESS}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
                <a
                  href="#form-section"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 shadow-lg transition-all"
                >
                  <span>Proceed Directly to 4-Page CP Assessment</span>
                  <ArrowDown className="w-4 h-4 text-slate-950" />
                </a>
              </div>
            </div>

            {/* What the Assessment Covers */}
            <div className="mt-12 bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 border-b border-slate-100">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-teal-800">
                    Before Your Consultation
                  </span>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-ridoh-navy">
                    What Our Clinician Reviews From This Form
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-900 bg-teal-50 px-3 py-1.5 rounded-xl border border-teal-200 self-start sm:self-auto">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Private Clinical Record</span>
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
                {cpPillars.map((pillar, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2"
                  >
                    <div className="flex items-center gap-2 font-bold text-sm text-ridoh-navy">
                      <CheckCircle2 className="w-4 h-4 text-teal-600 flex-shrink-0" />
                      <span>{pillar.title}</span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed pl-6">
                      {pillar.desc}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 text-amber-950 space-y-1 leading-relaxed">
                  <div className="font-bold flex items-center gap-1.5 text-amber-900">
                    <ShieldCheck className="w-4 h-4 text-amber-700 flex-shrink-0" />
                    <span>Individualized Naturopathic Review</span>
                  </div>
                  <p>
                    All supportive recommendations are reviewed individually against the patient’s age, weight, swallowing safety, allergies, and prescribed medicines.
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-red-50/70 border border-red-200 text-red-950 space-y-1 leading-relaxed">
                  <div className="font-bold flex items-center gap-1.5 text-red-900">
                    <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" />
                    <span>Urgent Care Notice</span>
                  </div>
                  <p>
                    For active or prolonged seizures, severe choking, breathing difficulty, sudden loss of skills, or dehydration, seek immediate emergency hospital care.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Dedicated 4-Page CP Assessment Form */}
        <section id="form-section" className="relative overflow-hidden py-14 sm:py-20 bg-ridoh-navy-dark">
          <div
            className="absolute inset-0 bg-cover bg-center pointer-events-none"
            style={{ backgroundImage: "url('/images/sections/programmes-wellness-bg.jpg')" }}
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "linear-gradient(180deg, rgba(10, 25, 47, 0.90) 0%, rgba(15, 52, 82, 0.88) 50%, rgba(13, 79, 73, 0.92) 100%)",
            }}
          />
          <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <CerebralPalsyIntakeForm />
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
