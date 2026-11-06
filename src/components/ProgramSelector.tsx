"use client";

import React from "react";
import { Brain, Stethoscope, Sparkles, Pill, ArrowRight, Check } from "lucide-react";

export type IntakeMode = "autism-intake" | "standard-enquiry";

interface ProgramSelectorProps {
  currentMode: IntakeMode;
  onSelectMode: (mode: IntakeMode, defaultInterest?: string) => void;
}

export default function ProgramSelector({
  currentMode,
  onSelectMode,
}: ProgramSelectorProps) {
  return (
    <div className="mb-10">
      <div className="text-center max-w-2xl mx-auto mb-6">
        <span className="text-xs font-bold uppercase tracking-widest text-emerald-800 bg-emerald-100/70 px-3.5 py-1 rounded-full">
          Step 1: Select Your Program or Service
        </span>
        <h3 className="text-xl sm:text-2xl font-extrabold text-ridoh-navy mt-2">
          Choose Your Registration or Intake Pathway
        </h3>
        <p className="text-xs sm:text-sm text-slate-600 mt-1">
          Select the programme you wish to register for to load the appropriate digital application.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        
        {/* CARD 1: Premium Personalized Autism Care Program */}
        <div
          onClick={() => onSelectMode("autism-intake")}
          className={`cursor-pointer rounded-2xl p-6 border-2 transition-all relative flex flex-col justify-between ${
            currentMode === "autism-intake"
              ? "border-emerald-600 bg-emerald-50/40 shadow-md ring-2 ring-emerald-500/20"
              : "border-slate-200 bg-white hover:border-emerald-300 hover:shadow-xs"
          }`}
        >
          {currentMode === "autism-intake" && (
            <div className="absolute top-4 right-4 w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center">
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </div>
          )}

          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-[10px] uppercase tracking-wider">
                Comprehensive 3-Month Program
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-bold text-[10px]">
                Fee: ₦1,650,000
              </span>
            </div>

            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-100/80 flex items-center justify-center text-emerald-800 flex-shrink-0">
                <Brain className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-base font-bold text-ridoh-navy">
                  Premium Personalized Autism Care Program
                </h4>
                <p className="text-[11px] text-emerald-800 font-medium">
                  Parent &amp; Child Comprehensive Digital Intake
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed mb-4">
              Complete the formal 11-section clinical intake form online. Includes automatic document generation, developmental history, and supporting records upload.
            </p>
          </div>

          <div className="pt-3 border-t border-slate-200/60 flex items-center justify-between text-xs font-bold text-emerald-800">
            <span>{currentMode === "autism-intake" ? "Active Intake Form" : "Select & Open Intake Form"}</span>
            <ArrowRight className="w-4 h-4" />
          </div>
        </div>

        {/* CARD 2: General Registration / Product Enquiry */}
        <div
          onClick={() => onSelectMode("standard-enquiry")}
          className={`cursor-pointer rounded-2xl p-6 border-2 transition-all relative flex flex-col justify-between ${
            currentMode === "standard-enquiry"
              ? "border-emerald-600 bg-emerald-50/40 shadow-md ring-2 ring-emerald-500/20"
              : "border-slate-200 bg-white hover:border-emerald-300 hover:shadow-xs"
          }`}
        >
          {currentMode === "standard-enquiry" && (
            <div className="absolute top-4 right-4 w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center">
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </div>
          )}

          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-900 font-bold text-[10px] uppercase tracking-wider">
                General Enquiry &amp; Other Services
              </span>
            </div>

            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-blue-100/80 flex items-center justify-center text-blue-800 flex-shrink-0">
                <Stethoscope className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-base font-bold text-ridoh-navy">
                  Standard Enquiry &amp; Product Registration
                </h4>
                <p className="text-[11px] text-slate-500 font-medium">
                  Neuro Recovery • Vital Kits • Consultations
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed mb-4">
              Submit a quick enquiry for the Neuro Recovery Package, Vital Kits remedies, or general clinical health consultations. Automatically recorded in Google Sheets.
            </p>
          </div>

          <div className="pt-3 border-t border-slate-200/60 flex items-center justify-between text-xs font-bold text-slate-700">
            <span>{currentMode === "standard-enquiry" ? "Active Registration Form" : "Select Standard Enquiry"}</span>
            <ArrowRight className="w-4 h-4" />
          </div>
        </div>

      </div>
    </div>
  );
}
