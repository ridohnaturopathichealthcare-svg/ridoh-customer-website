import React from "react";
import { Pill, Droplets, FlaskConical, Sparkles, ArrowRight } from "lucide-react";

export default function VitalKitsSection() {
  const products = [
    {
      name: "Vital Tonic",
      icon: <FlaskConical className="w-6 h-6 text-emerald-700" />,
      category: "Nutritional Vitality",
      description:
        "A concentrated botanical tonic crafted from potent plant extracts to encourage metabolic resilience, stamina, and cellular nourishment.",
      form: "Liquid botanical compound",
    },
    {
      name: "Vital Liquid",
      icon: <Droplets className="w-6 h-6 text-emerald-700" />,
      category: "Gentle Absorption",
      description:
        "Fast-absorbing bioactive liquid formulation designed for smooth gastrointestinal assimilation and gentle digestive support.",
      form: "Purified aqueous plant extract",
    },
    {
      name: "Vital Capsule",
      icon: <Pill className="w-6 h-6 text-emerald-700" />,
      category: "Daily Cellular Support",
      description:
        "Carefully encapsulated pure herbal botanicals delivering consistent micro-nutrients, antioxidants, and restorative plant compounds.",
      form: "Vegetable cellulose capsules",
    },
    {
      name: "T.form",
      icon: <Sparkles className="w-6 h-6 text-emerald-700" />,
      category: "Synergistic Complex",
      description:
        "A specialized proprietary formulation compounded to work in harmony with our core restorative health and wellness protocols.",
      form: "Targeted botanical blend",
    },
  ];

  return (
    <section id="vital-kits" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="max-w-3xl mx-auto text-center space-y-3 mb-16">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-800 bg-emerald-100/60 px-3.5 py-1 rounded-full">
            Proprietary Herbal Compounds
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-ridoh-navy tracking-tight">
            RIDOH Vital Kits &amp; Formulations
          </h2>
          <p className="text-base text-slate-600 leading-relaxed">
            Our Vital collection features pure, additive-free botanical extracts developed to support daily vitality and targeted wellness protocols.
          </p>
        </div>

        {/* 4 Product Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((item, idx) => (
            <div
              key={idx}
              className="bg-[#fafcfa] rounded-2xl border border-slate-200/90 p-6 flex flex-col justify-between hover:border-emerald-400 hover:shadow-md transition-all group"
            >
              <div>
                <div className="w-12 h-12 rounded-xl bg-emerald-100/80 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                  {item.icon}
                </div>

                <div className="text-xs font-semibold text-emerald-800 uppercase tracking-wider mb-1">
                  {item.category}
                </div>
                <h3 className="text-xl font-bold text-ridoh-navy mb-2">
                  {item.name}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed mb-4">
                  {item.description}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-200/70">
                <div className="text-[11px] text-slate-500 font-medium mb-3">
                  Format: <span className="text-slate-700">{item.form}</span>
                </div>
                <a
                  href="#register"
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold text-ridoh-navy bg-white hover:bg-emerald-50 border border-slate-200 shadow-2xs transition-colors"
                >
                  <span>Enquire for Inclusions</span>
                  <ArrowRight className="w-3.5 h-3.5 text-emerald-600" />
                </a>
              </div>
            </div>
          ))}
        </div>

        {/* Note on Formulation Inquiries */}
        <div className="mt-12 p-6 rounded-2xl bg-emerald-50/60 border border-emerald-100 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-ridoh-navy">
              Need guidance on which Vital Kit matches your health profile?
            </h4>
            <p className="text-xs text-slate-600">
              Our clinical advisors assist you in identifying appropriate formulations and recommended administration schedules during your initial consultation.
            </p>
          </div>
          <a
            href="#register"
            className="flex-shrink-0 px-5 py-2.5 rounded-full text-xs font-semibold text-white bg-ridoh-navy hover:bg-ridoh-navy-light shadow-xs"
          >
            Speak with an Advisor
          </a>
        </div>

      </div>
    </section>
  );
}
