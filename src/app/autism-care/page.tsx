import React from "react";
import { Metadata } from "next";
import Image from "next/image";
import {
  Brain,
  CheckCircle2,
  ShieldCheck,
  Clock,
  Users,
  HeartPulse,
  Sparkles,
  AlertTriangle,
  MapPin,
  ArrowDown,
} from "lucide-react";
import { OFFICIAL_CLINIC_ADDRESS } from "@/lib/clinic-info";
import DedicatedPageHeader from "@/components/DedicatedPageHeader";
import AutismIntakeForm from "@/components/AutismIntakeForm";
import ClinicalProtocolGuide from "@/components/ClinicalProtocolGuide";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Premium Personalized Autism Care Program | RIDOH Naturopathic Healthcare",
  description:
    "Official digital clinical intake page for the RIDOH Premium Personalized Autism Care Program (Duration: 3 Months). Complete the quick 5-page parent and child clinical assessment online.",
  openGraph: {
    title: "Premium Personalized Autism Care Program (3 Months) | RIDOH",
    description:
      "Complete the quick 5-page Parent & Child Clinical Assessment Form online for the RIDOH Premium Personalized Autism Care Program.",
    type: "website",
  },
};

export default function AutismCarePage() {
  const programmePillars = [
    {
      title: "Comprehensive Clinical Assessment",
      desc: "In-depth evaluation of your child’s developmental milestones, sensory patterns, medical history, and daily routines prior to care plan formulation.",
    },
    {
      title: "Individualized Three-Phase Care Plan",
      desc: "A tailored, progressive three-month protocol structured around foundational gut-brain support, neurological balance, and developmental consolidation.",
    },
    {
      title: "Individual Nutrition Guidance",
      desc: "Personalized dietary strategies addressing food sensitivities, selective eating, digestive comfort, and restorative nutritional intake.",
    },
    {
      title: "Parent Coaching & Case Coordinator",
      desc: "Direct guidance for parents and primary caregivers with a dedicated RIDOH case coordinator supporting day-to-day plan implementation.",
    },
    {
      title: "Progress Reports & Scheduled Reviews",
      desc: "Structured clinical check-ins and documented progress reviews to adjust support according to your child’s response and evolving needs.",
    },
    {
      title: "Priority Virtual & Clinic Support",
      desc: "Responsive access to the RIDOH clinical support team throughout the 3-month programme duration, available both physically in Lagos and online.",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#f8faf8]">
      <DedicatedPageHeader
        programmeTitle="Premium Personalized Autism Care Program • 3 Months"
        shareText="RIDOH Premium Personalized Autism Care Program (3 Months) — Complete the digital Parent & Child Intake Form here:"
        formAnchor="#form-section"
        ctaLabel="Start 5-Page Assessment"
      />

      <main className="flex-grow">
        {/* Hero & Programme Overview */}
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
                  <Brain className="w-3.5 h-3.5 text-amber-300" />
                  <span>Dedicated Clinical Programme &amp; Digital Intake</span>
                </div>

                <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white tracking-tight leading-tight drop-shadow-sm">
                  Premium Personalized <span className="text-amber-300">Autism Care Program</span>
                </h1>

                <p className="text-sm sm:text-base text-slate-100 leading-relaxed">
                  Dear Parent/Guardian, thank you for choosing RIDOH Naturopathic Healthcare. This dedicated page provides the programme overview and our streamlined 5-page digital clinical assessment to help our clinical team review your child’s key developmental, medical, and care-priority needs before consultation.
                </p>

                {/* Key Programme Metrics Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-3 text-left">
                  <div
                    className="p-4 rounded-2xl border border-emerald-400/40 shadow-md flex items-center gap-3.5"
                    style={{ backgroundColor: "rgba(13, 34, 60, 0.78)" }}
                  >
                    <div className="w-11 h-11 rounded-xl bg-emerald-500/25 text-emerald-300 flex items-center justify-center flex-shrink-0">
                      <HeartPulse className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-200 block">
                        Care Structure
                      </span>
                      <span className="text-sm font-extrabold text-white">
                        Personalized 3-Phase Protocol
                      </span>
                    </div>
                  </div>

                  <div
                    className="p-4 rounded-2xl border border-amber-400/40 shadow-md flex items-center gap-3.5"
                    style={{ backgroundColor: "rgba(13, 34, 60, 0.78)" }}
                  >
                    <div className="w-11 h-11 rounded-xl bg-amber-500/25 text-amber-300 flex items-center justify-center flex-shrink-0">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-amber-200 block">
                        Programme Duration
                      </span>
                      <span className="text-lg font-extrabold text-amber-300">
                        3 Months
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
                        Clinic Location &amp; Online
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
                    <span>Proceed Directly to 5-Page Assessment Form</span>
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
                      src="/images/programmes/premium-autism-care.jpg"
                      alt="RIDOH Premium Personalized Autism Care Program"
                      fill
                      priority
                      sizes="(max-width: 1024px) 100vw, 420px"
                      className="object-cover"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Programme Pillars & Benefits */}
            <div className="mt-12 bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 border-b border-slate-100">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                    What Is Included
                  </span>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-ridoh-navy">
                    Programme Structure &amp; Family Support Benefits
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200 self-start sm:self-auto">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Personalized 3-Month Protocol</span>
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
                {programmePillars.map((pillar, idx) => {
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
                        <span>{pillar.title}</span>
                      </div>
                      <p
                        className={`text-xs leading-relaxed pl-6 transition-colors duration-300 ${
                          isBrand
                            ? "text-slate-100 group-hover:text-white"
                            : "text-slate-600 group-hover:text-slate-100"
                        }`}
                      >
                        {pillar.desc}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Disclaimers & Clinical Boundaries */}
              <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 text-amber-950 space-y-1 leading-relaxed">
                  <div className="font-bold flex items-center gap-1.5 text-amber-900">
                    <ShieldCheck className="w-4 h-4 text-amber-700 flex-shrink-0" />
                    <span>Programme Scope Notice</span>
                  </div>
                  <p>
                    The Premium Personalized Autism Care Program is a structured 3-month holistic support protocol. Therapy, laboratory tests, external specialist consultations, and shipping are arranged separately where applicable. The care plan does not replace necessary medical care, speech/occupational therapy, or specialist services.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-red-50/70 border border-red-200 text-red-950 space-y-1 leading-relaxed">
                  <div className="font-bold flex items-center gap-1.5 text-red-900">
                    <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" />
                    <span>Urgent Medical Notice</span>
                  </div>
                  <p>
                    No cure or specific clinical outcome is promised; progress varies between children. For seizures, sudden loss of skills, serious feeding/hydration issues, or breathing difficulty, seek prompt emergency medical care.
                  </p>
                </div>
              </div>
            </div>

            {/* Interactive Clinical Protocol, 12-Formulation Guide & Brain-Healing Diet Plan */}
            <div className="mt-8">
              <ClinicalProtocolGuide showInlinePreview />
            </div>
          </div>
        </section>

        {/* Dedicated 11-Section Intake Form */}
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
            <AutismIntakeForm programType="premium-autism" />
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
