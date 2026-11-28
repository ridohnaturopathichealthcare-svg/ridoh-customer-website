import React from "react";
import { Brain, Sparkles, Layers, Clock, ShieldCheck, ArrowRight, Crown, Star } from "lucide-react";
import ClinicalProtocolGuide from "./ClinicalProtocolGuide";

export default function ProgrammesSection() {
  return (
    <section id="programmes" className="relative overflow-hidden py-22 bg-[#f5f8f6] border-t border-emerald-100">
      {/* Soft Dimmed Wellness Room Background */}
      <div
        className="absolute inset-0 bg-cover bg-center pointer-events-none"
        style={{ backgroundImage: "url('/images/sections/programmes-wellness-bg.jpg')", opacity: 0.16 }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(180deg, rgba(255, 255, 255, 0.88) 0%, rgba(243, 247, 245, 0.82) 50%, rgba(255, 255, 255, 0.90) 100%)",
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="max-w-3xl mx-auto text-center space-y-3 mb-16">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-800 bg-emerald-100/80 border border-emerald-200 px-4 py-1.5 rounded-full">
            Specialized Care Programmes
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-ridoh-navy tracking-tight">
            Structured Natural Wellness &amp; Recovery Programmes
          </h2>
          <p className="text-base text-slate-600 leading-relaxed">
            Our multi-phase structured programmes are formulated to provide intensive, coordinated natural support.
            Every programme begins with a clinical discovery assessment to confirm suitability for your individual needs.
          </p>
        </div>

        {/* Programme 1: Neuro Recovery Package (Dynamic White Card with Brand Vice-Versa Sub-Cards & Hover) */}
        <div className="group/neuro relative bg-white hover:bg-gradient-to-br hover:from-white hover:via-[#f4faf6] hover:to-[#ebf5ef] rounded-3xl border-2 border-emerald-200/90 hover:border-ridoh-navy shadow-lg hover:shadow-2xl p-8 sm:p-10 mb-14 transition-all duration-500 hover:-translate-y-1.5 overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-ridoh-navy via-emerald-600 to-amber-400" />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-ridoh-navy text-white text-xs font-bold uppercase tracking-wider shadow-xs">
                <Brain className="w-3.5 h-3.5 text-amber-300" />
                <span>Signature Multi-Phase Programme</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-ridoh-navy">
                Neuro Recovery Package
              </h3>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                A structured, progressive wellness protocol designed to support neurological vitality,
                metabolic stability, digestive balance, and sensory-motor harmony through targeted botanical formulas and nutritional guidance.
              </p>

              {/* Phased Breakdown Cards — Alternating White / Brand Vice-Versa with Hover */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                {/* Phase 1: White -> Brand on Hover */}
                <div className="group/phase p-4 rounded-2xl bg-slate-50 hover:bg-gradient-to-br hover:from-[#163459] hover:to-[#135332] border-2 border-emerald-200/80 hover:border-amber-400 transition-all duration-300 cursor-pointer hover:-translate-y-1 shadow-xs hover:shadow-lg">
                  <div className="text-xs font-extrabold text-emerald-800 group-hover/phase:text-amber-300 uppercase tracking-wider transition-colors">
                    Phase 1 (Weeks 1–4)
                  </div>
                  <div className="text-sm font-extrabold text-ridoh-navy group-hover/phase:text-white mt-1 transition-colors">
                    Detox &amp; System Reset
                  </div>
                  <p className="text-xs text-slate-600 group-hover/phase:text-slate-100 mt-1.5 leading-relaxed transition-colors">
                    Neuro Cleanse, Gut Restore, Anti-Inflammatory Tea, Immune Booster &amp; Detox Capsules to restore gut-brain balance.
                  </p>
                </div>

                {/* Phase 2: Brand Colored -> Illuminated on Hover (Vice-Versa) */}
                <div className="group/phase p-4 rounded-2xl bg-gradient-to-br from-[#163459] to-[#14532d] hover:from-[#14532d] hover:to-[#163459] text-white border-2 border-emerald-400/50 hover:border-amber-400 transition-all duration-300 cursor-pointer hover:-translate-y-1 shadow-md hover:shadow-xl">
                  <div className="text-xs font-extrabold text-amber-300 uppercase tracking-wider">
                    Phase 2 (Weeks 5–12)
                  </div>
                  <div className="text-sm font-extrabold text-white group-hover/phase:text-amber-200 mt-1 transition-colors">
                    Brain Nourishment &amp; Repair
                  </div>
                  <p className="text-xs text-slate-100 mt-1.5 leading-relaxed">
                    Brain Tonic, Neuro Boost Capsules, Herbal Blend Powder &amp; Dropper Oil for cognition, speech &amp; neural repair.
                  </p>
                </div>

                {/* Phase 3: White -> Brand on Hover */}
                <div className="group/phase p-4 rounded-2xl bg-slate-50 hover:bg-gradient-to-br hover:from-[#163459] hover:to-[#135332] border-2 border-emerald-200/80 hover:border-amber-400 transition-all duration-300 cursor-pointer hover:-translate-y-1 shadow-xs hover:shadow-lg">
                  <div className="text-xs font-extrabold text-emerald-800 group-hover/phase:text-amber-300 uppercase tracking-wider transition-colors">
                    Phase 3 (Month 3+)
                  </div>
                  <div className="text-sm font-extrabold text-ridoh-navy group-hover/phase:text-white mt-1 transition-colors">
                    Functional Stability
                  </div>
                  <p className="text-xs text-slate-600 group-hover/phase:text-slate-100 mt-1.5 leading-relaxed transition-colors">
                    Neuro Cleanse Plus, NeuroBalance, Herbal Mineral Complex &amp; Gut Restore to sustain long-term recovery.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex items-center gap-2 text-xs text-emerald-800 font-semibold">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Includes therapeutic Brain-Healing Diet Plan, adjunct therapy guidance &amp; progress milestones.</span>
                </div>
                <ClinicalProtocolGuide
                  defaultTab="phases"
                  buttonLabel="Read Full Protocol & Diet Plan"
                  buttonVariant="outline"
                />
              </div>
            </div>

            {/* Right Action Box — Brand Colored Panel inside the White Neuro Card (Vice-Versa Contrast) */}
            <div className="lg:col-span-5 bg-gradient-to-br from-[#102a49] via-[#163459] to-[#124d2e] text-white rounded-2xl p-6 sm:p-8 border-2 border-emerald-400/40 group-hover/neuro:border-amber-400 shadow-lg flex flex-col justify-between space-y-6 transition-all duration-300">
              <div>
                <span className="text-xs font-bold text-amber-300 uppercase tracking-wider">
                  Enrolment &amp; Consultations
                </span>
                <h4 className="text-xl font-extrabold text-white mt-1">
                  Enquire About Neuro Recovery
                </h4>
                <p className="text-xs text-slate-200 mt-2 leading-relaxed">
                  Available in flexible phase-by-phase enrolments or as a comprehensive complete package. Contact our clinical team for eligibility assessment and current schedules.
                </p>
              </div>

              <div className="space-y-3">
                <a
                  href="#register"
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl text-sm font-extrabold text-slate-950 bg-amber-400 hover:bg-white hover:text-ridoh-navy shadow-md transition-all duration-300"
                >
                  <span>Request Programme Assessment</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <p className="text-[11px] text-center text-emerald-200">
                  No medical diagnosis required to submit an initial consultation enquiry.
                </p>
              </div>
            </div>

          </div>
        </div>

        {/* Programme 2: PREMIUM TREATMENT PLAN — Distinct Executive Brand & Gold Flagship Section */}
        <div
          className="group/premium relative rounded-3xl border-2 border-amber-400 shadow-2xl hover:shadow-[0_25px_60px_rgba(22,52,89,0.5)] p-8 sm:p-11 transition-all duration-500 hover:-translate-y-2 overflow-hidden text-white"
          style={{
            background:
              "linear-gradient(135deg, #09192f 0%, #163459 48%, #0f462a 100%)",
          }}
        >
          {/* Top Metallic Gold & Emerald Executive Bar */}
          <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-amber-300 via-amber-500 to-emerald-400" />

          {/* Ambient Executive Gold Glow */}
          <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-amber-400/15 blur-3xl pointer-events-none group-hover/premium:bg-amber-400/25 transition-all duration-500" />
          <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-emerald-400/15 blur-3xl pointer-events-none" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            <div className="lg:col-span-7 space-y-5">
              {/* Executive VIP Header Badges */}
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-amber-400 to-amber-300 text-slate-950 text-xs font-extrabold uppercase tracking-wider shadow-md">
                  <Crown className="w-4 h-4 text-slate-950 fill-slate-950" />
                  <span>Flagship Premium Tier • Executive &amp; Intensive Care</span>
                </div>
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/10 border border-amber-300/40 text-amber-300 text-[11px] font-bold">
                  <Star className="w-3 h-3 fill-amber-300 text-amber-300" />
                  <span>Priority Concierge Access</span>
                </span>
              </div>

              <h3 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
                Premium <span className="text-amber-300">Treatment Plan</span>
              </h3>

              <p className="text-sm sm:text-base text-slate-100 leading-relaxed">
                An intensive, concierge-level holistic healthcare plan designed for clients requiring deep, continuous practitioner accountability, customized proprietary formulations, and regular one-on-one clinical reviews.
              </p>

              {/* 4 Alternating Feature Tiles (Vice-Versa Gold-Tinted vs Crisp White on Hover) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs pt-2">
                <div className="group/tile flex items-center gap-3 p-3.5 rounded-xl bg-white text-ridoh-navy hover:bg-amber-400 hover:text-slate-950 border border-amber-300 shadow-sm transition-all duration-300 cursor-pointer hover:-translate-y-0.5 font-bold">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 group-hover/tile:bg-slate-950/15 flex items-center justify-center flex-shrink-0">
                    <Clock className="w-4 h-4 text-emerald-800 group-hover/tile:text-slate-950" />
                  </div>
                  <span>Dedicated, priority consultation access</span>
                </div>

                <div className="group/tile flex items-center gap-3 p-3.5 rounded-xl bg-white/10 hover:bg-white text-white hover:text-ridoh-navy border border-amber-300/40 hover:border-amber-300 shadow-sm transition-all duration-300 cursor-pointer hover:-translate-y-0.5 font-semibold">
                  <div className="w-8 h-8 rounded-lg bg-amber-400/20 group-hover/tile:bg-emerald-100 flex items-center justify-center flex-shrink-0">
                    <Layers className="w-4 h-4 text-amber-300 group-hover/tile:text-emerald-800" />
                  </div>
                  <span>Complete bespoke botanical compound supplies</span>
                </div>

                <div className="group/tile flex items-center gap-3 p-3.5 rounded-xl bg-white/10 hover:bg-white text-white hover:text-ridoh-navy border border-amber-300/40 hover:border-amber-300 shadow-sm transition-all duration-300 cursor-pointer hover:-translate-y-0.5 font-semibold">
                  <div className="w-8 h-8 rounded-lg bg-amber-400/20 group-hover/tile:bg-emerald-100 flex items-center justify-center flex-shrink-0">
                    <ShieldCheck className="w-4 h-4 text-amber-300 group-hover/tile:text-emerald-800" />
                  </div>
                  <span>Weekly progress &amp; dietary accountability reviews</span>
                </div>

                <div className="group/tile flex items-center gap-3 p-3.5 rounded-xl bg-white text-ridoh-navy hover:bg-amber-400 hover:text-slate-950 border border-amber-300 shadow-sm transition-all duration-300 cursor-pointer hover:-translate-y-0.5 font-bold">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 group-hover/tile:bg-slate-950/15 flex items-center justify-center flex-shrink-0">
                    <Brain className="w-4 h-4 text-emerald-800 group-hover/tile:text-slate-950" />
                  </div>
                  <span>Direct senior clinician communication channel</span>
                </div>
              </div>
            </div>

            {/* Right Action Box — Crisp White & Gold Executive Card Inside the Dark Premium Section (Vice-Versa Contrast!) */}
            <div className="lg:col-span-5 bg-white text-slate-900 rounded-2xl p-6 sm:p-8 border-2 border-amber-400 shadow-2xl flex flex-col justify-between space-y-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 bg-amber-400 text-slate-950 text-[10px] font-extrabold uppercase tracking-widest px-3.5 py-1 rounded-bl-xl">
                VIP Priority Intake
              </div>

              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-800 uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>Bespoke Holistic Intake</span>
                </span>
                <h4 className="text-xl sm:text-2xl font-extrabold text-ridoh-navy mt-1">
                  Enquire About Premium Care
                </h4>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                  Tailored to complex, long-standing health considerations. Due to intensive direct practitioner involvement, enrolment is limited each month.
                </p>
              </div>

              <div className="space-y-3">
                <a
                  href="#register"
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl text-sm font-extrabold text-white bg-gradient-to-r from-[#163459] via-[#135332] to-[#163459] hover:from-amber-400 hover:to-amber-300 hover:text-slate-950 shadow-lg transition-all duration-300"
                >
                  <span>Enquire For Availability &amp; Plan Details</span>
                  <ArrowRight className="w-4 h-4 text-amber-300" />
                </a>
                <p className="text-[11px] text-center text-slate-500 font-medium">
                  Speak directly with a senior naturopathic care coordinator.
                </p>
              </div>
            </div>

          </div>
        </div>

        {/* Interactive Clinical Framework, 12-Formulation Protocol & Brain-Healing Diet Reader */}
        <div className="mt-14">
          <ClinicalProtocolGuide showInlinePreview />
        </div>

      </div>
    </section>
  );
}
