import React from "react";
import { Brain, Sparkles, Layers, Clock, ShieldCheck, ArrowRight } from "lucide-react";

export default function ProgrammesSection() {
  return (
    <section id="programmes" className="py-20 bg-slate-50 border-t border-slate-200/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="max-w-3xl mx-auto text-center space-y-3 mb-16">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-800 bg-emerald-100/60 px-3.5 py-1 rounded-full">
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

        {/* Programme 1: Neuro Recovery Package */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 sm:p-10 mb-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-900 text-xs font-bold uppercase tracking-wider">
                <Brain className="w-3.5 h-3.5 text-blue-700" />
                <span>Signature Multi-Phase Programme</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-bold text-ridoh-navy">
                Neuro Recovery Package
              </h3>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                A structured, progressive wellness protocol designed to support neurological vitality,
                metabolic stability, digestive balance, and sensory-motor harmony through targeted botanical formulas and nutritional guidance.
              </p>

              {/* Phased Breakdown Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="text-xs font-bold text-emerald-800 uppercase tracking-wider">Phase 1</div>
                  <div className="text-sm font-bold text-slate-900 mt-1">Foundational Balance</div>
                  <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                    Gut-brain microbiome support, digestive stabilization, and gentle metabolic detox.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="text-xs font-bold text-emerald-800 uppercase tracking-wider">Phase 2</div>
                  <div className="text-sm font-bold text-slate-900 mt-1">Neurological Support</div>
                  <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                    Targeted herbal botanicals and micronutrient therapy for focus, calm, and vitality.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="text-xs font-bold text-emerald-800 uppercase tracking-wider">Phase 3</div>
                  <div className="text-sm font-bold text-slate-900 mt-1">Consolidation</div>
                  <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                    Reinforcing restorative outcomes, sustainable lifestyle habits, and long-term vitality.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-500 pt-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Includes practitioner check-ins, dosage guidance, and progress tracking.</span>
              </div>
            </div>

            {/* Right Action Box */}
            <div className="lg:col-span-5 bg-gradient-to-br from-slate-50 to-emerald-50/50 rounded-2xl p-6 sm:p-8 border border-emerald-100 flex flex-col justify-between space-y-6">
              <div>
                <span className="text-xs font-semibold text-emerald-800 uppercase tracking-wider">
                  Enrolment &amp; Consultations
                </span>
                <h4 className="text-xl font-bold text-ridoh-navy mt-1">
                  Enquire About Neuro Recovery
                </h4>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                  Available in flexible phase-by-phase enrolments or as a comprehensive complete package. Contact our clinical team for eligibility assessment and current schedules.
                </p>
              </div>

              <div className="space-y-3">
                <a
                  href="#register"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl text-sm font-semibold text-white bg-ridoh-navy hover:bg-ridoh-navy-light shadow-sm transition-all"
                >
                  <span>Request Programme Assessment</span>
                  <ArrowRight className="w-4 h-4 text-emerald-300" />
                </a>
                <p className="text-[11px] text-center text-slate-500">
                  No medical diagnosis required to submit an initial consultation enquiry.
                </p>
              </div>
            </div>

          </div>
        </div>

        {/* Programme 2: Premium Treatment Plan */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 sm:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-amber-700" />
                <span>Executive &amp; Intensive Care</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-bold text-ridoh-navy">
                Premium Treatment Plan
              </h3>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                An intensive, concierge-level holistic healthcare plan designed for clients requiring deep, continuous practitioner accountability, customized proprietary formulations, and regular one-on-one reviews.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-700 pt-2">
                <div className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <Clock className="w-4 h-4 text-emerald-700 flex-shrink-0" />
                  <span>Dedicated, priority consultation access</span>
                </div>
                <div className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <Layers className="w-4 h-4 text-emerald-700 flex-shrink-0" />
                  <span>Complete bespoke botanical compound supplies</span>
                </div>
                <div className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 flex-shrink-0" />
                  <span>Weekly progress &amp; dietary accountability reviews</span>
                </div>
                <div className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <Brain className="w-4 h-4 text-emerald-700 flex-shrink-0" />
                  <span>Direct clinician communication channel</span>
                </div>
              </div>
            </div>

            {/* Right Action Box */}
            <div className="lg:col-span-5 bg-gradient-to-br from-slate-50 to-amber-50/40 rounded-2xl p-6 sm:p-8 border border-amber-200/60 flex flex-col justify-between space-y-6">
              <div>
                <span className="text-xs font-semibold text-amber-900 uppercase tracking-wider">
                  Bespoke Holistic Intake
                </span>
                <h4 className="text-xl font-bold text-ridoh-navy mt-1">
                  Enquire About Premium Care
                </h4>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                  Tailored to complex, long-standing health considerations. Due to intensive direct practitioner involvement, enrolment is limited each month.
                </p>
              </div>

              <div className="space-y-3">
                <a
                  href="#register"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl text-sm font-semibold text-white bg-ridoh-navy hover:bg-ridoh-navy-light shadow-sm transition-all"
                >
                  <span>Enquire For Availability &amp; Plan Details</span>
                  <ArrowRight className="w-4 h-4 text-emerald-300" />
                </a>
                <p className="text-[11px] text-center text-slate-500">
                  Speak directly with a senior naturopathic care coordinator.
                </p>
              </div>
            </div>

          </div>
        </div>

      </div>
    </section>
  );
}
