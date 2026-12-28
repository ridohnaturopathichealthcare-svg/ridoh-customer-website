"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Brain, Stethoscope, Sparkles, Activity, ArrowRight, ExternalLink } from "lucide-react";

export type IntakeMode = "autism-intake" | "core-holistic" | "cerebral-palsy" | "standard-enquiry";

interface ProgramSelectorProps {
  currentMode?: IntakeMode;
  onSelectMode?: (mode: IntakeMode, defaultInterest?: string) => void;
  darkSection?: boolean;
}

export default function ProgramSelector({ darkSection = false }: ProgramSelectorProps) {
  return (
    <div>
      <div className="text-center max-w-2xl mx-auto mb-10">
        <span
          className={`text-xs font-bold uppercase tracking-widest px-4 py-1.5 rounded-full border ${
            darkSection
              ? "text-amber-300 bg-white/10 border-amber-400/30 backdrop-blur-xs"
              : "text-emerald-800 bg-emerald-100/70 border-emerald-200"
          }`}
        >
          Dedicated Registration &amp; Intake Portals
        </span>
        <h3
          className={`text-2xl sm:text-4xl font-extrabold mt-3 tracking-tight ${
            darkSection ? "text-white" : "text-ridoh-navy"
          }`}
        >
          Select Your Programme or Enquiry Page
        </h3>
        <p
          className={`text-xs sm:text-sm mt-2 leading-relaxed ${
            darkSection ? "text-slate-200" : "text-slate-600"
          }`}
        >
          Each programme has its own dedicated page, programme guide, and online form. Click any pathway below to open its dedicated page.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        
        {/* CARD 1: /autism-care */}
        <Link
          href="/autism-care"
          className="group rounded-3xl overflow-hidden border-2 border-emerald-400/40 hover:border-amber-400 bg-ridoh-navy shadow-xl hover:shadow-2xl transition-all duration-300 relative flex flex-col justify-between min-h-[430px]"
        >
          {/* Full-Card Background Image */}
          <Image
            src="/images/programmes/premium-autism-care.jpg"
            alt="Premium Personalized Autism Care Program"
            fill
            sizes="(max-width: 1024px) 100vw, 33vw"
            className="object-cover object-top group-hover:scale-105 transition-transform duration-700"
          />
          {/* Dimmed Brand Gradient Overlay so writing is 100% legible */}
          <div
            className="absolute inset-0 pointer-events-none transition-all duration-300"
            style={{
              background:
                "linear-gradient(to top, rgba(8, 22, 43, 0.96) 0%, rgba(16, 42, 73, 0.88) 52%, rgba(11, 30, 54, 0.45) 100%)",
            }}
          />

          {/* Top Badges */}
          <div className="relative z-10 p-6 flex items-center gap-2 flex-wrap">
            <span className="px-3 py-1 rounded-full bg-amber-400 text-slate-950 font-extrabold text-[10px] uppercase tracking-wider shadow-sm">
              3-Month Duration
            </span>
            <span className="px-3 py-1 rounded-full bg-emerald-500/90 text-white font-bold text-[10px] backdrop-blur-xs shadow-sm">
              Personalized 3-Phase Protocol
            </span>
          </div>

          {/* Bottom Content over Dimmed Image */}
          <div className="relative z-10 p-6 pt-16 mt-auto">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-11 h-11 rounded-xl bg-emerald-500/25 border border-emerald-400/40 backdrop-blur-xs flex items-center justify-center text-emerald-300 flex-shrink-0 group-hover:bg-emerald-500 group-hover:text-white transition-colors">
                <Brain className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-lg font-extrabold text-white leading-snug group-hover:text-amber-300 transition-colors">
                  Premium Personalized Autism Care Program
                </h4>
                <p className="text-xs text-emerald-300 font-semibold">
                  5-Page Clinical Digital Assessment
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-200 leading-relaxed mb-5">
              Dedicated programme page and streamlined 5-page clinical assessment with individualized three-phase care plan, parent coaching, and clinical review.
            </p>

            <div className="pt-3.5 border-t border-white/15 flex items-center justify-between text-xs font-bold text-amber-300 group-hover:text-amber-200">
              <span className="inline-flex items-center gap-1.5">
                <span>Open /autism-care</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-85" />
              </span>
              <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1.5 transition-transform" />
            </div>
          </div>
        </Link>

        {/* CARD 2: /core-holistic */}
        <Link
          href="/core-holistic"
          className="group rounded-3xl overflow-hidden border-2 border-emerald-400/40 hover:border-amber-400 bg-ridoh-navy shadow-xl hover:shadow-2xl transition-all duration-300 relative flex flex-col justify-between min-h-[430px]"
        >
          {/* Full-Card Background Image */}
          <Image
            src="/images/programmes/core-holistic-program.jpg"
            alt="Core Holistic Autism Program"
            fill
            sizes="(max-width: 1024px) 100vw, 33vw"
            className="object-cover object-top group-hover:scale-105 transition-transform duration-700"
          />
          {/* Dimmed Brand Gradient Overlay so writing is 100% legible */}
          <div
            className="absolute inset-0 pointer-events-none transition-all duration-300"
            style={{
              background:
                "linear-gradient(to top, rgba(8, 22, 43, 0.96) 0%, rgba(16, 42, 73, 0.88) 52%, rgba(11, 30, 54, 0.45) 100%)",
            }}
          />

          {/* Top Badges */}
          <div className="relative z-10 p-6 flex items-center gap-2 flex-wrap">
            <span className="px-3 py-1 rounded-full bg-amber-400 text-slate-950 font-extrabold text-[10px] uppercase tracking-wider shadow-sm">
              Three-Phase Package
            </span>
            <span className="px-3 py-1 rounded-full bg-emerald-500/90 text-white font-bold text-[10px] backdrop-blur-xs shadow-sm">
              Structured Support
            </span>
          </div>

          {/* Bottom Content over Dimmed Image */}
          <div className="relative z-10 p-6 pt-16 mt-auto">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-11 h-11 rounded-xl bg-emerald-500/25 border border-emerald-400/40 backdrop-blur-xs flex items-center justify-center text-amber-300 flex-shrink-0 group-hover:bg-emerald-500 group-hover:text-white transition-colors">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-lg font-extrabold text-white leading-snug group-hover:text-amber-300 transition-colors">
                  Core Holistic Program
                </h4>
                <p className="text-xs text-emerald-300 font-semibold">
                  5-Page Parent &amp; Child Assessment Form
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-200 leading-relaxed mb-5">
              Dedicated programme page and streamlined 5-page parent/child assessment for our structured three-phase autism support package, herbal formulation, and nutrition guidance.
            </p>

            <div className="pt-3.5 border-t border-white/15 flex items-center justify-between text-xs font-bold text-amber-300 group-hover:text-amber-200">
              <span className="inline-flex items-center gap-1.5">
                <span>Open /core-holistic</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-85" />
              </span>
              <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1.5 transition-transform" />
            </div>
          </div>
        </Link>

        {/* CARD 3: /cerebral-palsy */}
        <Link
          href="/cerebral-palsy"
          className="group rounded-3xl overflow-hidden border-2 border-teal-400/40 hover:border-amber-400 bg-ridoh-navy shadow-xl hover:shadow-2xl transition-all duration-300 relative flex flex-col justify-between min-h-[430px]"
        >
          {/* Full-Card Background Image */}
          <Image
            src="/images/sections/programmes-wellness-bg.jpg"
            alt="Cerebral Palsy (CP) Clinical Assessment"
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 25vw"
            className="object-cover object-center group-hover:scale-105 transition-transform duration-700"
          />
          {/* Dimmed Brand Gradient Overlay so writing is 100% legible */}
          <div
            className="absolute inset-0 pointer-events-none transition-all duration-300"
            style={{
              background:
                "linear-gradient(to top, rgba(8, 22, 43, 0.96) 0%, rgba(13, 52, 74, 0.88) 52%, rgba(11, 30, 54, 0.48) 100%)",
            }}
          />

          {/* Top Badges */}
          <div className="relative z-10 p-6 flex items-center gap-2 flex-wrap">
            <span className="px-3 py-1 rounded-full bg-amber-400 text-slate-950 font-extrabold text-[10px] uppercase tracking-wider shadow-sm">
              Neuro-Support Care
            </span>
            <span className="px-3 py-1 rounded-full bg-teal-500/90 text-white font-bold text-[10px] backdrop-blur-xs shadow-sm">
              CP Assessment
            </span>
          </div>

          {/* Bottom Content over Dimmed Image */}
          <div className="relative z-10 p-6 pt-16 mt-auto">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-11 h-11 rounded-xl bg-teal-500/25 border border-teal-400/40 backdrop-blur-xs flex items-center justify-center text-teal-300 flex-shrink-0 group-hover:bg-teal-500 group-hover:text-white transition-colors">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-lg font-extrabold text-white leading-snug group-hover:text-amber-300 transition-colors">
                  Cerebral Palsy (CP) Assessment
                </h4>
                <p className="text-xs text-teal-300 font-semibold">
                  4-Page Patient &amp; Caregiver Form
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-200 leading-relaxed mb-5">
              Dedicated Cerebral Palsy assessment covering diagnosis, birth &amp; vaccination history, movement, feeding safety, seizures, therapies, and medicines.
            </p>

            <div className="pt-3.5 border-t border-white/15 flex items-center justify-between text-xs font-bold text-amber-300 group-hover:text-amber-200">
              <span className="inline-flex items-center gap-1.5">
                <span>Open /cerebral-palsy</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-85" />
              </span>
              <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1.5 transition-transform" />
            </div>
          </div>
        </Link>

        {/* CARD 4: /enquiry */}
        <Link
          href="/enquiry"
          className="group rounded-3xl overflow-hidden border-2 border-emerald-400/40 hover:border-amber-400 bg-ridoh-navy shadow-xl hover:shadow-2xl transition-all duration-300 relative flex flex-col justify-between min-h-[430px]"
        >
          {/* Full-Card Background Image */}
          <Image
            src="/images/programmes/book-consultation.jpg"
            alt="Book a Consultation with the Doctor"
            fill
            sizes="(max-width: 1024px) 100vw, 33vw"
            className="object-cover object-top group-hover:scale-105 transition-transform duration-700"
          />
          {/* Dimmed Brand Gradient Overlay so writing is 100% legible */}
          <div
            className="absolute inset-0 pointer-events-none transition-all duration-300"
            style={{
              background:
                "linear-gradient(to top, rgba(8, 22, 43, 0.96) 0%, rgba(16, 42, 73, 0.88) 52%, rgba(11, 30, 54, 0.45) 100%)",
            }}
          />

          {/* Top Badges */}
          <div className="relative z-10 p-6 flex items-center gap-2 flex-wrap">
            <span className="px-3 py-1 rounded-full bg-amber-400 text-slate-950 font-extrabold text-[10px] uppercase tracking-wider shadow-sm">
              Doctor Consultation &amp; Enquiries
            </span>
          </div>

          {/* Bottom Content over Dimmed Image */}
          <div className="relative z-10 p-6 pt-16 mt-auto">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-11 h-11 rounded-xl bg-emerald-500/25 border border-emerald-400/40 backdrop-blur-xs flex items-center justify-center text-emerald-300 flex-shrink-0 group-hover:bg-emerald-500 group-hover:text-white transition-colors">
                <Stethoscope className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-lg font-extrabold text-white leading-snug group-hover:text-amber-300 transition-colors">
                  Book a Consultation with the Doctor
                </h4>
                <p className="text-xs text-emerald-300 font-semibold">
                  Clinical Consultations • Neuro Recovery • Vital Kits
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-200 leading-relaxed mb-5">
              Submit a request to book a consultation with a RIDOH doctor. Tell us briefly about your concerns and our team will follow up with you.
            </p>

            <div className="pt-3.5 border-t border-white/15 flex items-center justify-between text-xs font-bold text-amber-300 group-hover:text-amber-200">
              <span className="inline-flex items-center gap-1.5">
                <span>Book Consultation (/enquiry)</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-85" />
              </span>
              <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1.5 transition-transform" />
            </div>
          </div>
        </Link>

      </div>
    </div>
  );
}
