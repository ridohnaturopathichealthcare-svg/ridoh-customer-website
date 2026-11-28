"use client";

import React, { useState } from "react";
import {
  Brain,
  FlaskConical,
  Apple,
  CalendarClock,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  X,
  BookOpen,
  Sparkles,
  Clock,
  Sun,
  Ban,
  HeartPulse,
  ArrowRight,
} from "lucide-react";

interface ClinicalProtocolGuideProps {
  defaultTab?: "phases" | "formulations" | "diet" | "timeline";
  buttonLabel?: string;
  buttonVariant?: "gold" | "navy" | "emerald" | "outline";
  showInlinePreview?: boolean;
}

export default function ClinicalProtocolGuide({
  defaultTab = "phases",
  buttonLabel = "Read 3-Phase Protocol & Therapeutic Diet Guide",
  buttonVariant = "gold",
  showInlinePreview = false,
}: ClinicalProtocolGuideProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"phases" | "formulations" | "diet" | "timeline">(
    defaultTab
  );

  const openWithTab = (tab: "phases" | "formulations" | "diet" | "timeline") => {
    setActiveTab(tab);
    setIsOpen(true);
  };

  const buttonStyles = {
    gold: "bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-md hover:shadow-lg border border-amber-300",
    navy: "bg-ridoh-navy hover:bg-ridoh-navy-light text-white shadow-md hover:shadow-lg border border-ridoh-navy",
    emerald: "bg-emerald-700 hover:bg-emerald-800 text-white shadow-md hover:shadow-lg border border-emerald-600",
    outline:
      "bg-white hover:bg-emerald-50 text-ridoh-navy border-2 border-emerald-600/40 hover:border-emerald-600 shadow-xs",
  }[buttonVariant];

  return (
    <>
      {/* Optional Clean Inline Summary Strip with Quick-Open Tab Buttons */}
      {showInlinePreview ? (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-md p-6 sm:p-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold uppercase tracking-wider">
                <BookOpen className="w-3.5 h-3.5 text-emerald-700" />
                <span>RIDOH Clinical Framework &amp; Caregiver Guide</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-extrabold text-ridoh-navy">
                Ridoh Neuro-Recovery™ Protocol, Herbal Guide &amp; Brain-Healing Diet
              </h3>
              <p className="text-xs sm:text-sm text-slate-600">
                For Autism, Cerebral Palsy &amp; Pediatric Neurological Support — explore our structured 3-phase clinical methodology, daily nutrition plan, and expected response timeline.
              </p>
            </div>

            <button
              type="button"
              onClick={() => openWithTab("phases")}
              className="flex-shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full text-xs sm:text-sm font-extrabold bg-ridoh-navy hover:bg-emerald-800 text-white shadow-md transition-all cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-amber-300" />
              <span>Open Full Clinical Guide</span>
            </button>
          </div>

          {/* 4 Quick-Reader Topic Cards (Clean Alternating Brand & White) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={() => openWithTab("phases")}
              className="group text-left p-5 rounded-2xl bg-slate-50 hover:bg-ridoh-navy border border-slate-200 hover:border-ridoh-navy transition-all duration-300 cursor-pointer flex flex-col justify-between space-y-3"
            >
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 group-hover:bg-amber-400 text-emerald-800 group-hover:text-slate-950 flex items-center justify-center transition-colors">
                  <Brain className="w-5 h-5" />
                </div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 group-hover:text-amber-300">
                  1. Clinical Framework
                </div>
                <h4 className="text-sm font-extrabold text-ridoh-navy group-hover:text-white">
                  3-Phase Treatment Structure
                </h4>
                <p className="text-xs text-slate-600 group-hover:text-slate-200 leading-relaxed">
                  Phase 1 Detox &amp; Reset, Phase 2 Neuro-Repair, and Phase 3 Functional Stability + Adjunct Therapies.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-ridoh-navy group-hover:text-amber-300 pt-1">
                <span>Read 3 Phases</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => openWithTab("formulations")}
              className="group text-left p-5 rounded-2xl bg-gradient-to-br from-[#163459] to-[#135332] text-white border border-emerald-500/40 hover:border-amber-400 transition-all duration-300 cursor-pointer flex flex-col justify-between space-y-3 shadow-sm hover:shadow-lg"
            >
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-white/15 group-hover:bg-amber-400 text-amber-300 group-hover:text-slate-950 flex items-center justify-center transition-colors">
                  <FlaskConical className="w-5 h-5" />
                </div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  2. Herbal Protocol
                </div>
                <h4 className="text-sm font-extrabold text-white">
                  12 Botanical Formulations
                </h4>
                <p className="text-xs text-slate-100 leading-relaxed">
                  Neuro Cleanse, Gut Restore, Brain Tonic, Neuro Boost, Anti-Inflammatory Tea &amp; administration rules.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-300 pt-1">
                <span>View Formulations</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => openWithTab("diet")}
              className="group text-left p-5 rounded-2xl bg-slate-50 hover:bg-ridoh-navy border border-slate-200 hover:border-ridoh-navy transition-all duration-300 cursor-pointer flex flex-col justify-between space-y-3"
            >
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 group-hover:bg-amber-400 text-emerald-800 group-hover:text-slate-950 flex items-center justify-center transition-colors">
                  <Apple className="w-5 h-5" />
                </div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 group-hover:text-amber-300">
                  3. Therapeutic Nutrition
                </div>
                <h4 className="text-sm font-extrabold text-ridoh-navy group-hover:text-white">
                  Daily Brain-Healing Diet Plan
                </h4>
                <p className="text-xs text-slate-600 group-hover:text-slate-200 leading-relaxed">
                  6:00 AM – Bedtime meal schedule, local Nigerian brain-healing foods, camel milk &amp; strict avoidance list.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-ridoh-navy group-hover:text-amber-300 pt-1">
                <span>Read Diet Plan</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => openWithTab("timeline")}
              className="group text-left p-5 rounded-2xl bg-gradient-to-br from-[#135332] to-[#163459] text-white border border-emerald-500/40 hover:border-amber-400 transition-all duration-300 cursor-pointer flex flex-col justify-between space-y-3 shadow-sm hover:shadow-lg"
            >
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-white/15 group-hover:bg-amber-400 text-amber-300 group-hover:text-slate-950 flex items-center justify-center transition-colors">
                  <CalendarClock className="w-5 h-5" />
                </div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  4. Progress Milestones
                </div>
                <h4 className="text-sm font-extrabold text-white">
                  Expected Response Timeline
                </h4>
                <p className="text-xs text-slate-100 leading-relaxed">
                  Milestone benchmarks from Weeks 2–4 (sleep &amp; calm) through Months 3–6 (functional gains).
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-300 pt-1">
                <span>View Timeline</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className={`inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${buttonStyles}`}
        >
          <BookOpen className="w-4 h-4" />
          <span>{buttonLabel}</span>
        </button>
      )}

      {/* Full Clinical Protocol & Therapeutic Diet Modal */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          style={{ backgroundColor: "rgba(8, 22, 42, 0.82)" }}
          onClick={() => setIsOpen(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-5xl w-full max-h-[90vh] flex flex-col shadow-2xl border-2 border-emerald-500/30 overflow-hidden animate-fadeIn"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              className="p-5 sm:p-7 text-white flex items-start justify-between gap-4 border-b border-white/15"
              style={{
                background:
                  "linear-gradient(135deg, #0a1c34 0%, #163459 55%, #125030 100%)",
              }}
            >
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-extrabold uppercase tracking-wider">
                  <Sparkles className="w-3 h-3" />
                  <span>RIDOH Naturopathic Healthcare Ltd • Clinical Educational Guide</span>
                </div>
                <h3 className="text-lg sm:text-2xl font-extrabold text-white">
                  Ridoh Neuro-Recovery™ Protocol &amp; Therapeutic Brain-Healing Diet
                </h3>
                <p className="text-xs text-slate-200">
                  For Autism, Cerebral Palsy &amp; Pediatric Neurological Support • Structured 3-Phase Framework
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer flex-shrink-0"
                aria-label="Close guide"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Interactive Tab Bar */}
            <div className="px-4 sm:px-7 py-3 bg-slate-100 border-b border-slate-200 flex items-center gap-2 overflow-x-auto">
              <button
                type="button"
                onClick={() => setActiveTab("phases")}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer ${
                  activeTab === "phases"
                    ? "bg-ridoh-navy text-white shadow-sm"
                    : "bg-white text-slate-700 hover:bg-emerald-50 border border-slate-200"
                }`}
              >
                <Brain className="w-3.5 h-3.5 text-amber-400" />
                <span>1. 3-Phase Framework</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("formulations")}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer ${
                  activeTab === "formulations"
                    ? "bg-ridoh-navy text-white shadow-sm"
                    : "bg-white text-slate-700 hover:bg-emerald-50 border border-slate-200"
                }`}
              >
                <FlaskConical className="w-3.5 h-3.5 text-emerald-500" />
                <span>2. Herbal Formulations &amp; Rules</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("diet")}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer ${
                  activeTab === "diet"
                    ? "bg-ridoh-navy text-white shadow-sm"
                    : "bg-white text-slate-700 hover:bg-emerald-50 border border-slate-200"
                }`}
              >
                <Apple className="w-3.5 h-3.5 text-amber-400" />
                <span>3. Daily Brain-Healing Diet Plan</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("timeline")}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer ${
                  activeTab === "timeline"
                    ? "bg-ridoh-navy text-white shadow-sm"
                    : "bg-white text-slate-700 hover:bg-emerald-50 border border-slate-200"
                }`}
              >
                <CalendarClock className="w-3.5 h-3.5 text-emerald-500" />
                <span>4. Expected Response Timeline</span>
              </button>
            </div>

            {/* Modal Scrollable Content */}
            <div className="p-5 sm:p-7 overflow-y-auto space-y-6 text-slate-700">
              {/* TAB 1: 3-PHASE FRAMEWORK */}
              {activeTab === "phases" && (
                <div className="space-y-6">
                  {/* Program Philosophy */}
                  <div className="p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-3">
                    <h4 className="text-base font-extrabold text-ridoh-navy flex items-center gap-2">
                      <HeartPulse className="w-5 h-5 text-emerald-700" />
                      <span>Program Philosophy &amp; Core Objectives</span>
                    </h4>
                    <p className="text-xs text-slate-600">
                      The Ridoh Neuro-Recovery™ protocol is a progressive, three-phase clinical framework designed to:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs font-semibold text-ridoh-navy">
                      {[
                        "Detoxify neurotoxins & systemic waste",
                        "Repair & nourish neuronal pathways",
                        "Enhance brain oxygenation & blood flow",
                        "Strengthen the gut-brain microbiome connection",
                        "Support immune & metabolic balance",
                        "Promote calm sleep, focus & functional gains",
                      ].map((goal, idx) => (
                        <div key={idx} className="flex items-center gap-2 bg-white p-2.5 rounded-xl border border-emerald-100">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                          <span>{goal}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 3 Phases Breakdown */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                    {/* Phase 1 */}
                    <div className="rounded-2xl border-2 border-emerald-200 bg-white p-5 space-y-3 flex flex-col justify-between">
                      <div className="space-y-2.5">
                        <span className="inline-block px-3 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-extrabold text-[11px] uppercase">
                          Phase 1 • Weeks 1–4
                        </span>
                        <h5 className="text-base font-extrabold text-ridoh-navy">
                          Deep Detoxification &amp; System Reset
                        </h5>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          Focuses on cleansing the body, eliminating toxins affecting neurological development, restoring gut health, reducing neuroinflammation, and strengthening immunity.
                        </p>
                        <div className="pt-2 space-y-1.5 text-xs">
                          <div className="font-bold text-ridoh-navy">Core Phase 1 Formulations:</div>
                          <ul className="space-y-1 text-slate-700">
                            <li>• <strong>Ridoh NeuroCleanse Liquid</strong> (Liver detox &amp; blood purification)</li>
                            <li>• <strong>Ridoh GutRestore</strong> (Gut healing &amp; microbiome balance)</li>
                            <li>• <strong>Anti-Inflammatory Tea</strong> (Reduces neuroinflammation)</li>
                            <li>• <strong>Immune Booster Capsules</strong></li>
                            <li>• <strong>Detox Capsules</strong> (Nighttime cellular cleansing)</li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* Phase 2 */}
                    <div
                      className="rounded-2xl border-2 border-amber-400/70 text-white p-5 space-y-3 flex flex-col justify-between shadow-md"
                      style={{
                        background: "linear-gradient(135deg, #102a49 0%, #163459 55%, #125131 100%)",
                      }}
                    >
                      <div className="space-y-2.5">
                        <span className="inline-block px-3 py-0.5 rounded-full bg-amber-400 text-slate-950 font-extrabold text-[11px] uppercase">
                          Phase 2 • Weeks 5–12
                        </span>
                        <h5 className="text-base font-extrabold text-white">
                          Brain Nourishment &amp; Neuro-Regeneration
                        </h5>
                        <p className="text-xs text-slate-100 leading-relaxed">
                          Focuses on rebuilding damaged neural pathways, improving brain function, supporting neurotransmitter synthesis, cognition, speech attempts, and motor coordination.
                        </p>
                        <div className="pt-2 space-y-1.5 text-xs">
                          <div className="font-bold text-amber-300">Core Phase 2 Formulations:</div>
                          <ul className="space-y-1 text-slate-100">
                            <li>• <strong>Ridoh Brain Tonic</strong> (Cognition, speech &amp; coordination)</li>
                            <li>• <strong>Ridoh NeuroBoost Capsules</strong> (Cell regeneration &amp; neurotransmitters)</li>
                            <li>• <strong>Ridoh Herbal Blend (Powder)</strong> (Brain lipid structure)</li>
                            <li>• <strong>Targeted Dropper Oil</strong> (Morning &amp; night neuro-calm)</li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* Phase 3 */}
                    <div className="rounded-2xl border-2 border-emerald-200 bg-white p-5 space-y-3 flex flex-col justify-between">
                      <div className="space-y-2.5">
                        <span className="inline-block px-3 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-extrabold text-[11px] uppercase">
                          Phase 3 • Month 3+ (Months 2–4+)
                        </span>
                        <h5 className="text-base font-extrabold text-ridoh-navy">
                          Functional Recovery &amp; Stability
                        </h5>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          Helps maintain neurotransmitter balance, sustain behavioural and cognitive improvements, restore essential micronutrients, and reduce relapse triggers.
                        </p>
                        <div className="pt-2 space-y-1.5 text-xs">
                          <div className="font-bold text-ridoh-navy">Core Phase 3 Formulations:</div>
                          <ul className="space-y-1 text-slate-700">
                            <li>• <strong>Neuro Cleanse Plus / NeuroBalance Capsules</strong></li>
                            <li>• <strong>Ridoh GutRestore</strong> (Continued gut-brain maintenance)</li>
                            <li>• <strong>Ridoh Immune Booster &amp; Detox Capsules</strong></li>
                            <li>• <strong>Ridoh Herbal Mineral Complex</strong> (Essential micronutrients)</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Mandatory Adjunct Support */}
                  <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                    <h5 className="text-sm font-extrabold text-ridoh-navy flex items-center gap-2">
                      <Sun className="w-4 h-4 text-amber-500" />
                      <span>Mandatory Adjunct Support (To Maximize Clinical Effectiveness)</span>
                    </h5>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                      <div className="p-3 rounded-xl bg-white border border-slate-200">
                        <strong className="text-ridoh-navy block">Speech Therapy</strong>
                        <span className="text-slate-600">Recommended alongside protocol for autism &amp; delayed speech.</span>
                      </div>
                      <div className="p-3 rounded-xl bg-white border border-slate-200">
                        <strong className="text-ridoh-navy block">Physiotherapy</strong>
                        <span className="text-slate-600">Essential physical rehabilitation support for cerebral palsy.</span>
                      </div>
                      <div className="p-3 rounded-xl bg-white border border-slate-200">
                        <strong className="text-ridoh-navy block">Cognitive Stimulation</strong>
                        <span className="text-slate-600">Structured daily play, puzzles, and interactive home exercises.</span>
                      </div>
                      <div className="p-3 rounded-xl bg-white border border-slate-200">
                        <strong className="text-ridoh-navy block">Morning Sunlight Exposure</strong>
                        <span className="text-slate-600">Natural Vitamin D activation for neurological &amp; immune health.</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: HERBAL FORMULATIONS & ADMINISTRATION RULES */}
              {activeTab === "formulations" && (
                <div className="space-y-6">
                  {/* Clinical Individualization Notice */}
                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" />
                    <div>
                      <strong className="font-extrabold block text-amber-900">
                        Individualized Clinical Dosing Notice:
                      </strong>
                      Exact dosages (e.g., 5ml–20ml or 1–2 capsules) are carefully calibrated and prescribed by a RIDOH clinician based on your child’s age, weight, severity, and clinical assessment. Always follow the written schedule provided with your package.
                    </div>
                  </div>

                  {/* Phase 1, 2, 3 Formulations Table/Grid */}
                  <div className="space-y-4">
                    <h4 className="text-base font-extrabold text-ridoh-navy">
                      Phase-by-Phase Formulation Reference &amp; Preparation Guide
                    </h4>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      {[
                        {
                          phase: "Phase 1 (Weeks 1–4)",
                          name: "1. Neuro Cleanse Liquid",
                          packaging: "250ml – Long Dark Bottle, Black Cover",
                          role: "Liver detoxification & blood purification",
                          guide: "Standard protocol: 5ml–15ml (age-adjusted), morning, afternoon & evening on an empty stomach.",
                        },
                        {
                          phase: "Phase 1 & 3",
                          name: "2. Gut Restore (Bitters)",
                          packaging: "200ml – Short Dark Bottle, Black Cover",
                          role: "Gut healing, digestive lining support & microbiome balance",
                          guide: "Standard protocol: 5ml–20ml (commonly 15ml) three times daily consistently before meals.",
                        },
                        {
                          phase: "Phase 1 (Weeks 1–4)",
                          name: "3. Anti-Inflammatory Tea",
                          packaging: "Herbal Tea Sachets",
                          role: "Reduces neuroinflammation & systemic oxidative stress",
                          guide: "1 teabag twice daily (morning & evening). Dissolve in hot water, stir well, and drink with the fine herbal particles.",
                        },
                        {
                          phase: "Phase 1 & 3",
                          name: "4. Immune Booster Capsules",
                          packaging: "Big White Container, Brown Capsules",
                          role: "Strengthens immunity & reduces relapse triggers",
                          guide: "1 capsule three times daily. Can be swallowed directly OR opened and mixed with 1 tablespoon of Gut Restore or Vital Tonic.",
                        },
                        {
                          phase: "Phase 1 & 3",
                          name: "5. Detox Capsules",
                          packaging: "White Container, Black Capsules",
                          role: "Deep nighttime cellular detoxification",
                          guide: "Phase 1: 2 capsules at night before sleep (Phase 3: 1 capsule 3x daily). Can be mixed with Gut Restore or Vital Tonic until slightly thick.",
                        },
                        {
                          phase: "Phase 2 (Weeks 5–12)",
                          name: "6. Ridoh Brain Tonic",
                          packaging: "250ml – Long Dark Bottle, White Cover",
                          role: "Improves cognition, speech attempts, focus & coordination",
                          guide: "Standard protocol: 10ml–15ml (age-adjusted) two to three times daily (morning, afternoon, evening).",
                        },
                        {
                          phase: "Phase 2 (Weeks 5–12)",
                          name: "7. Neuro Boost Capsules",
                          packaging: "Small Container",
                          role: "Brain cell regeneration & neurotransmitter support",
                          guide: "1–2 capsules (age-adjusted), two to three times daily. Administer with either Gut Restore or Vital Tonic.",
                        },
                        {
                          phase: "Phase 2 (Weeks 5–12)",
                          name: "8. Ridoh Herbal Blend (Powder Form)",
                          packaging: "Packed in Pouch or Plastic Container",
                          role: "Enhances brain lipid structure & neuronal nourishment",
                          guide: "Mix directed serving with the yellow thick mixture provided in the package, stir until thick, and administer immediately.",
                        },
                        {
                          phase: "Phase 2 (Weeks 5–12)",
                          name: "9. Targeted Dropper Oil",
                          packaging: "Amber Dropper Bottle",
                          role: "Calms nervous system & supports deep neurological repair",
                          guide: "3–5 drops twice daily: first thing in the morning and last thing at night.",
                        },
                        {
                          phase: "Phase 3 (Month 3+)",
                          name: "10. Neuro Cleanse Plus & Mineral Complex",
                          packaging: "250ml Long Dark Bottle (Yellow/Red Cap) + Mineral Complex",
                          role: "Stabilization, neurotransmitter balance & essential micronutrients",
                          guide: "Neuro Cleanse Plus: 5ml three times daily. Herbal Mineral Complex: restores essential micronutrients across treatment phases.",
                        },
                      ].map((item, i) => (
                        <div
                          key={i}
                          className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-extrabold text-ridoh-navy text-sm">{item.name}</span>
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-bold text-[10px]">
                              {item.phase}
                            </span>
                          </div>
                          <div className="text-[11px] font-semibold text-emerald-800">
                            Container: {item.packaging}
                          </div>
                          <div className="text-slate-700">
                            <strong>Function:</strong> {item.role}
                          </div>
                          <div className="text-slate-600 pt-1 border-t border-slate-200/80">
                            <strong>Administration:</strong> {item.guide}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* General Administration Rules */}
                  <div
                    className="p-5 rounded-2xl text-white space-y-3"
                    style={{
                      background: "linear-gradient(135deg, #102a49 0%, #163459 55%, #125131 100%)",
                    }}
                  >
                    <h5 className="text-sm font-extrabold text-amber-300 uppercase tracking-wider">
                      ⚠️ Essential General Administration Instructions
                    </h5>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-100">
                      <div className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-amber-300 flex-shrink-0 mt-0.5" />
                        <span>All herbal formulations must be taken on an <strong>empty stomach</strong> (at least <strong>1 hour before meals</strong>).</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-amber-300 flex-shrink-0 mt-0.5" />
                        <span>Maintain a minimum interval of <strong>20 minutes</strong> between each formulation.</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-amber-300 flex-shrink-0 mt-0.5" />
                        <span>Maintain proper daily hydration (always add Isotonic Water &amp; Lime Juice to drinking water as advised).</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-amber-300 flex-shrink-0 mt-0.5" />
                        <span>Store all products in a cool, dry place and keep out of reach of children.</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: DAILY BRAIN-HEALING DIET PLAN */}
              {activeTab === "diet" && (
                <div className="space-y-6">
                  {/* Core Principles: Brain-Healing vs Strictly Avoid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="p-5 rounded-2xl bg-emerald-50/80 border-2 border-emerald-200 space-y-3">
                      <h4 className="text-sm font-extrabold text-emerald-950 flex items-center gap-2">
                        <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                        <span>Core Principle 1: Focus on Brain-Healing Nutrients</span>
                      </h4>
                      <ul className="space-y-2 text-xs text-slate-700">
                        <li>• <strong>Clean Protein (Brain repair &amp; neurotransmitters):</strong> Local chicken, local chicken eggs, fresh fish (never imported preserved frozen fish).</li>
                        <li>• <strong>Healthy Fats (60% of the brain is fat):</strong> Cold-pressed olive oil, virgin coconut oil, sesame oil, coconut milk, ground sesame seeds.</li>
                        <li>• <strong>Essential Minerals (Magnesium, Zinc, Iron):</strong> Organic ugu, spinach, water leaf, Egusi Elegede, Egusi iito, millet, guinea corn.</li>
                        <li>• <strong>Gut-Healing Foods (Because Gut = Brain):</strong> Fermented pap (ogi) without sugar, therapeutic Camel Milk, fresh coconut water with lime (Osan wewe).</li>
                      </ul>
                    </div>

                    <div className="p-5 rounded-2xl bg-red-50/80 border-2 border-red-200 space-y-3">
                      <h4 className="text-sm font-extrabold text-red-950 flex items-center gap-2">
                        <Ban className="w-5 h-5 text-red-600" />
                        <span>Core Principle 2: Foods to Strictly Avoid</span>
                      </h4>
                      <p className="text-xs text-red-900">
                        To reduce neuroinflammation and gut permeability, strictly remove:
                      </p>
                      <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-red-950">
                        <div className="p-2 rounded-lg bg-white border border-red-100">🚫 Refined Sugar &amp; Sweets</div>
                        <div className="p-2 rounded-lg bg-white border border-red-100">🚫 Indomie / Instant Noodles</div>
                        <div className="p-2 rounded-lg bg-white border border-red-100">🚫 Cow Milk (Casein reactivity)</div>
                        <div className="p-2 rounded-lg bg-white border border-red-100">🚫 Excess Gluten &amp; Biscuits</div>
                        <div className="p-2 rounded-lg bg-white border border-red-100">🚫 Soft Drinks &amp; Artificial Juice</div>
                        <div className="p-2 rounded-lg bg-white border border-red-100">🚫 Margarine &amp; Frozen Imported Fish</div>
                      </div>
                    </div>
                  </div>

                  {/* Structured Daily Meal Schedule */}
                  <div className="space-y-3">
                    <h4 className="text-base font-extrabold text-ridoh-navy">
                      Structured Daily Brain-Healing Meal Schedule
                    </h4>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                      {[
                        {
                          time: "EARLY MORNING (6:00 – 7:00 AM)",
                          purpose: "Detox + Brain Activation",
                          items: [
                            "Warm water + Isotonic Water + Lime Juice",
                            "Optional: 1 tsp coconut oil + a few drops of olive oil",
                            "For constipation (common in autism/CP): Add soaked raisins water",
                          ],
                        },
                        {
                          time: "BREAKFAST (7:30 – 9:00 AM)",
                          purpose: "Protein + Fat-Rich Brain Fuel",
                          items: [
                            "Option 1: Local chicken eggs (2–3, boiled or lightly fried in olive oil) + Fermented Pap (ogi) WITHOUT sugar + coconut milk & Camel Milk",
                            "Option 2: Millet or guinea corn porridge with coconut milk & ground sesame seeds",
                            "Option 3: Boiled organic unripe plantain + local egg sauce (made with olive oil)",
                          ],
                        },
                        {
                          time: "MID-MORNING (10:30 – 11:30 AM)",
                          purpose: "Brain Hydration + Micronutrients",
                          items: [
                            "Fresh coconut water + Isotonic Water + Lime Juice (Osan wewe)",
                            "Smoothie: Camel Milk blended with a very small quantity of dates",
                          ],
                        },
                        {
                          time: "LUNCH (1:00 – 2:30 PM)",
                          purpose: "Heavy Nourishment + Cellular Repair",
                          items: [
                            "Base: Organic grown plantain OR Esuru yam swallow",
                            "Soups: Local organic vegetable soup (ugu, spinach, water leaf), Egusi Elegede, or Egusi iito",
                            "Protein: Local chicken or fresh fish (NOT imported frozen fish)",
                            "Add: Sesame oil or olive oil + sesame seed powder",
                          ],
                        },
                        {
                          time: "AFTERNOON SNACK (4:00 – 5:00 PM)",
                          purpose: "Prevent Sugar Crash + Support Focus",
                          items: [
                            "Pure Camel Milk (encourage generous intake)",
                            "Continuous hydration with Isotonic Water + Lime Juice",
                          ],
                        },
                        {
                          time: "DINNER (6:30 – 7:30 PM) & BEDTIME",
                          purpose: "Light Nourishment & Sleep Calm",
                          items: [
                            "Option 1: Fresh fish pepper soup",
                            "Option 2: Vegetable stir-fry with olive/coconut oil + local boiled egg",
                            "Option 3: Sweet potato + coconut oil or olive oil",
                            "Before Bed (Optional): Warm Camel Milk to calm the brain & improve sleep",
                          ],
                        },
                      ].map((meal, idx) => (
                        <div
                          key={idx}
                          className="p-4 rounded-2xl border border-slate-200 bg-white shadow-2xs space-y-2"
                        >
                          <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg">
                            <Clock className="w-3.5 h-3.5" />
                            <span>{meal.time}</span>
                          </div>
                          <div className="font-bold text-ridoh-navy">{meal.purpose}</div>
                          <ul className="space-y-1 text-slate-600 leading-relaxed">
                            {meal.items.map((it, j) => (
                              <li key={j}>• {it}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Condition-Specific Clinical Nutrition Notes */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                      <strong className="text-ridoh-navy block mb-1">For Autism Support:</strong>
                      <p className="text-slate-600">Strong focus on gut healing, removing food allergens (gluten &amp; cow milk casein), and eliminating refined sugar completely.</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                      <strong className="text-ridoh-navy block mb-1">For Cerebral Palsy Support:</strong>
                      <p className="text-slate-600">Focus on high-calorie, nutrient-dense whole foods, easy-to-swallow textures, and frequent nourishing feedings.</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                      <strong className="text-ridoh-navy block mb-1">For Seizure-Prone Children:</strong>
                      <p className="text-slate-600">Strictly reduce high-sugar intake and cautiously increase healthy brain fats (ketogenic-style balance under clinician guidance).</p>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: EXPECTED RESPONSE TIMELINE */}
              {activeTab === "timeline" && (
                <div className="space-y-6">
                  <div className="space-y-2">
                    <h4 className="text-base font-extrabold text-ridoh-navy">
                      Expected Clinical Response Timeline
                    </h4>
                    <p className="text-xs text-slate-600">
                      Healing is a gradual biological process. While every child responds at their own pace based on age and baseline severity, consistent adherence typically follows these progressive milestones:
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      {
                        period: "Weeks 2 – 4",
                        stage: "Initial Stabilization",
                        outcome: "Improved sleep quality, calmer nighttime routine, and reduced daytime irritability or digestive discomfort.",
                        accent: "border-emerald-300 bg-emerald-50/60",
                      },
                      {
                        period: "Weeks 4 – 8",
                        stage: "Sensory & Attention Shift",
                        outcome: "Better eye contact and attention span, calmer sensory processing, and improved responsiveness to environmental stimuli.",
                        accent: "border-blue-300 bg-blue-50/60",
                      },
                      {
                        period: "Months 2 – 3",
                        stage: "Cognitive & Motor Gains",
                        outcome: "Increased vocalization or speech attempts, improved comprehension, and steadier motor coordination.",
                        accent: "border-amber-300 bg-amber-50/60",
                      },
                      {
                        period: "Months 3 – 6",
                        stage: "Functional Consolidation",
                        outcome: "Noticeable behavioral, social, and functional developmental improvements sustained through ongoing nutrition and therapy.",
                        accent: "border-emerald-400 bg-emerald-100/60",
                      },
                    ].map((step, idx) => (
                      <div
                        key={idx}
                        className={`p-5 rounded-2xl border-2 ${step.accent} space-y-2 flex flex-col justify-between`}
                      >
                        <div className="space-y-1.5">
                          <span className="inline-block px-3 py-0.5 rounded-full bg-ridoh-navy text-amber-300 font-extrabold text-xs">
                            {step.period}
                          </span>
                          <h5 className="text-sm font-extrabold text-ridoh-navy">{step.stage}</h5>
                          <p className="text-xs text-slate-700 leading-relaxed">{step.outcome}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                    <div className="font-extrabold text-ridoh-navy flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-700" />
                      <span>Important Clinical Reminders for Parents &amp; Caregivers</span>
                    </div>
                    <ul className="space-y-1 text-slate-600">
                      <li>• <strong>Response varies per child:</strong> Early intervention and strict consistency with both the herbal schedule and the brain-healing diet yield stronger outcomes.</li>
                      <li>• <strong>Collaborative care:</strong> This protocol works alongside speech therapy, physiotherapy, and conventional medical supervision. Do not stop prescribed emergency or seizure medications without consulting your prescribing doctor.</li>
                    </ul>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-5 sm:px-7 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
              <span className="text-xs text-slate-500">
                Need a personalized assessment for your child? Complete our digital intake or book a doctor consultation.
              </span>
              <div className="flex items-center gap-3">
                <a
                  href="/autism-care"
                  className="px-4 py-2 rounded-xl text-xs font-extrabold bg-emerald-700 hover:bg-emerald-800 text-white transition-colors"
                >
                  Autism Care Intake
                </a>
                <a
                  href="/enquiry"
                  className="px-4 py-2 rounded-xl text-xs font-extrabold bg-ridoh-navy hover:bg-ridoh-navy-light text-white transition-colors"
                >
                  Book Doctor Consultation
                </a>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-200 hover:bg-slate-300 text-slate-800 transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
