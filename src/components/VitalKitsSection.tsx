import React from "react";
import { Pill, Droplets, FlaskConical, Sparkles, ArrowRight } from "lucide-react";
import ClinicalProtocolGuide from "./ClinicalProtocolGuide";

export default function VitalKitsSection() {
  const products = [
    {
      name: "Vital Tonic",
      icon: FlaskConical,
      category: "Nutritional Vitality",
      description:
        "A concentrated botanical tonic crafted from potent plant extracts to encourage metabolic resilience, stamina, and cellular nourishment.",
      form: "Liquid botanical compound",
      theme: "white" as const,
    },
    {
      name: "Vital Liquid",
      icon: Droplets,
      category: "Gentle Absorption",
      description:
        "Fast-absorbing bioactive liquid formulation designed for smooth gastrointestinal assimilation and gentle digestive support.",
      form: "Purified aqueous plant extract",
      theme: "brand-emerald" as const,
    },
    {
      name: "Vital Capsule",
      icon: Pill,
      category: "Daily Cellular Support",
      description:
        "Carefully encapsulated pure herbal botanicals delivering consistent micro-nutrients, antioxidants, and restorative plant compounds.",
      form: "Vegetable cellulose capsules",
      theme: "white" as const,
    },
    {
      name: "T.form",
      icon: Sparkles,
      category: "Synergistic Complex",
      description:
        "A specialized proprietary formulation compounded to work in harmony with our core restorative health and wellness protocols.",
      form: "Targeted botanical blend",
      theme: "brand-navy" as const,
    },
  ];

  return (
    <section id="vital-kits" className="relative overflow-hidden py-22 bg-ridoh-navy-dark">
      {/* Realistic Botanical Formulations Background */}
      <div
        className="absolute inset-0 bg-cover bg-center pointer-events-none"
        style={{ backgroundImage: "url('/images/sections/vital-kits-bg.jpg')" }}
      />
      {/* Guaranteed Dimmed Brand Overlay */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(180deg, rgba(8, 23, 44, 0.91) 0%, rgba(22, 52, 89, 0.87) 50%, rgba(12, 58, 39, 0.92) 100%)",
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="max-w-3xl mx-auto text-center space-y-3 mb-16">
          <span className="text-xs font-bold uppercase tracking-widest text-amber-300 bg-white/10 border border-amber-400/30 px-4 py-1.5 rounded-full backdrop-blur-xs">
            Proprietary Herbal Compounds
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            RIDOH Vital Kits &amp; Formulations
          </h2>
          <p className="text-base text-slate-200 leading-relaxed">
            Our Vital collection features pure, additive-free botanical extracts developed to support daily vitality and targeted wellness protocols.
          </p>
        </div>

        {/* 4 Alternating White & Brand Product Cards with Hover Transformation */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((item, idx) => {
            const IconComponent = item.icon;
            const isBrand = item.theme !== "white";
            const isEmerald = item.theme === "brand-emerald";

            return (
              <div
                key={idx}
                className={`group relative rounded-2xl p-6 flex flex-col justify-between transition-all duration-500 ease-out overflow-hidden cursor-pointer hover:-translate-y-2 ${
                  isBrand
                    ? isEmerald
                      ? "bg-gradient-to-br from-[#125330] via-[#15693b] to-[#0e2d4d] text-white border-2 border-emerald-400/50 shadow-xl hover:shadow-[0_18px_45px_rgba(21,128,61,0.45)] hover:border-amber-300"
                      : "bg-gradient-to-br from-[#102b4b] via-[#163a63] to-[#114b2f] text-white border-2 border-amber-400/50 shadow-xl hover:shadow-[0_18px_45px_rgba(251,191,36,0.3)] hover:border-emerald-300"
                    : "bg-white hover:bg-gradient-to-br hover:from-[#163459] hover:via-[#144348] hover:to-[#14532d] text-slate-800 hover:text-white border-2 border-emerald-200 hover:border-amber-400 shadow-lg hover:shadow-[0_18px_45px_rgba(22,52,89,0.45)]"
                }`}
              >
                <div>
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 transition-all duration-300 group-hover:scale-110 group-hover:rotate-3 ${
                      isBrand
                        ? "bg-white/15 text-amber-300 border border-white/25 group-hover:bg-amber-400 group-hover:text-slate-950"
                        : "bg-emerald-100/90 text-emerald-800 border border-emerald-200 group-hover:bg-amber-400 group-hover:text-slate-950"
                    }`}
                  >
                    <IconComponent className="w-6 h-6" />
                  </div>

                  <div
                    className={`text-xs font-bold uppercase tracking-wider mb-1 transition-colors duration-300 ${
                      isBrand
                        ? "text-amber-300 group-hover:text-emerald-200"
                        : "text-emerald-800 group-hover:text-amber-300"
                    }`}
                  >
                    {item.category}
                  </div>
                  <h3
                    className={`text-xl font-extrabold mb-2 transition-colors duration-300 ${
                      isBrand
                        ? "text-white group-hover:text-amber-300"
                        : "text-ridoh-navy group-hover:text-white"
                    }`}
                  >
                    {item.name}
                  </h3>
                  <p
                    className={`text-xs leading-relaxed mb-4 transition-colors duration-300 ${
                      isBrand
                        ? "text-slate-100 group-hover:text-white"
                        : "text-slate-600 group-hover:text-slate-100"
                    }`}
                  >
                    {item.description}
                  </p>
                </div>

                <div
                  className={`pt-4 border-t transition-colors duration-300 ${
                    isBrand
                      ? "border-white/15 group-hover:border-white/25"
                      : "border-slate-200/70 group-hover:border-white/20"
                  }`}
                >
                  <div
                    className={`text-[11px] font-medium mb-3 transition-colors duration-300 ${
                      isBrand
                        ? "text-slate-200 group-hover:text-white"
                        : "text-slate-500 group-hover:text-slate-200"
                    }`}
                  >
                    Format:{" "}
                    <span
                      className={
                        isBrand
                          ? "text-amber-300 font-semibold"
                          : "text-slate-800 font-semibold group-hover:text-amber-300"
                      }
                    >
                      {item.form}
                    </span>
                  </div>
                  <a
                    href="#register"
                    className={`w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-extrabold transition-all duration-300 ${
                      isBrand
                        ? "bg-amber-400 text-slate-950 group-hover:bg-white group-hover:text-ridoh-navy shadow-sm"
                        : "text-ridoh-navy bg-slate-50 border border-slate-200 group-hover:bg-amber-400 group-hover:text-slate-950 group-hover:border-amber-400"
                    }`}
                  >
                    <span>Enquire for Inclusions</span>
                    <ArrowRight className="w-3.5 h-3.5 transform group-hover:translate-x-1 transition-transform" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>

        {/* Note on Formulation Inquiries */}
        <div className="mt-12 p-6 rounded-2xl bg-white/10 backdrop-blur-md border border-emerald-400/30 flex flex-col lg:flex-row items-center justify-between gap-4 text-center lg:text-left">
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-white">
              Need guidance on which Vital Kit or Neuro-Recovery™ Formulation matches your health profile?
            </h4>
            <p className="text-xs text-slate-200">
              Explore our complete 12-formulation herbal protocol (Neuro Cleanse, Gut Restore, Brain Tonic, Neuro Boost, Anti-Inflammatory Tea &amp; more) or speak with an advisor.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 flex-shrink-0">
            <ClinicalProtocolGuide
              defaultTab="formulations"
              buttonLabel="View 12 Herbal Formulations & Rules"
              buttonVariant="gold"
            />
            <a
              href="#register"
              className="px-5 py-3 rounded-full text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-600 border border-emerald-400/40 shadow-md transition-colors"
            >
              Speak with an Advisor
            </a>
          </div>
        </div>

      </div>
    </section>
  );
}
