import React from "react";
import { Stethoscope, Sparkles, Apple, Activity, CheckCircle2, ArrowRight } from "lucide-react";

export default function ServicesSection() {
  const services = [
    {
      icon: Stethoscope,
      title: "Holistic Health Consultations",
      subtitle: "Comprehensive Whole-Body Assessments",
      description:
        "In-depth assessments evaluating physical constitution, lifestyle factors, digestion, and daily habits to uncover the underlying drivers of health challenges.",
      features: [
        "One-on-one consultation with naturopathic practitioners",
        "Evaluation of dietary patterns, sleep, and lifestyle",
        "Clear, written personalized wellness roadmap",
        "Available in-person in Lagos or via structured video call",
      ],
      tag: "Foundation",
      theme: "white" as const,
    },
    {
      icon: Sparkles,
      title: "Custom Herbal Remedies",
      subtitle: "Targeted Botanical Formulations",
      description:
        "Experience personalized botanical formulations specifically compounded to support your body's immune balance, digestive vitality, and metabolic health.",
      features: [
        "100% pure, ethically sourced herbal ingredients",
        "Custom blending based on individual constitutional needs",
        "Gentle, non-toxic formulations with zero synthetic additives",
        "Detailed dosage instructions and administration support",
      ],
      tag: "Herbal Care",
      theme: "brand-emerald" as const,
    },
    {
      icon: Apple,
      title: "Personalized Nutrition Guidance",
      subtitle: "Food as Restorative Medicine",
      description:
        "Customized therapeutic nutrition guidance to optimize gut health, reduce systemic inflammation, and supply essential micro-nutrients through whole, wholesome foods.",
      features: [
        "Individualized anti-inflammatory food protocols",
        "Nutritional plans adapted to Nigerian & African staple foods",
        "Gut microbiome and digestive absorption support",
        "Practical meal guides and family-friendly recipe ideas",
      ],
      tag: "Nutrition",
      theme: "brand-navy" as const,
    },
    {
      icon: Activity,
      title: "Natural Stress Reduction & Detox",
      subtitle: "Restoring Vitality & Mental Clarity",
      description:
        "Gentle, safe cleansing protocols and nervous system support designed to relieve chronic bodily tension, reduce oxidative stress, and renew daily energy levels.",
      features: [
        "Gentle metabolic detoxification support",
        "Nervous system calming & sleep improvement routines",
        "Natural adaptogenic botanicals for daily resilience",
        "Safe, sustainable practices without harsh fasting",
      ],
      tag: "Detox & Mind",
      theme: "white" as const,
    },
  ];

  return (
    <section id="services" className="relative overflow-hidden py-22 bg-ridoh-navy-dark">
      {/* Realistic Herbal Apothecary Background */}
      <div
        className="absolute inset-0 bg-cover bg-center pointer-events-none"
        style={{ backgroundImage: "url('/images/sections/services-apothecary-bg.jpg')" }}
      />
      {/* Guaranteed Dimmed Brand Overlay */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(180deg, rgba(8, 23, 44, 0.91) 0%, rgba(22, 52, 89, 0.88) 50%, rgba(12, 58, 39, 0.92) 100%)",
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="max-w-3xl mx-auto text-center space-y-3 mb-16">
          <span className="text-xs font-bold uppercase tracking-widest text-amber-300 bg-white/10 border border-amber-400/30 px-4 py-1.5 rounded-full backdrop-blur-xs">
            Our Core Clinical Services
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Evidence-Informed Natural Wellness Services
          </h2>
          <p className="text-base text-slate-200 leading-relaxed">
            Every service at RIDOH is centered on non-invasive, restorative therapies that treat the whole person, not merely isolated symptoms.
          </p>
        </div>

        {/* 2x2 Alternating Brand & White Services Grid with Interactive Hover Effects */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {services.map((service, idx) => {
            const IconComponent = service.icon;
            const isBrandCard = service.theme !== "white";
            const isEmeraldBrand = service.theme === "brand-emerald";

            return (
              <div
                key={idx}
                className={`group relative rounded-3xl p-8 transition-all duration-500 ease-out flex flex-col justify-between overflow-hidden cursor-pointer hover:-translate-y-2.5 ${
                  isBrandCard
                    ? isEmeraldBrand
                      ? "bg-gradient-to-br from-[#114b2b] via-[#156537] to-[#0d2744] text-white border-2 border-emerald-400/50 shadow-xl hover:shadow-[0_20px_50px_rgba(21,128,61,0.45)] hover:border-amber-300"
                      : "bg-gradient-to-br from-[#102a49] via-[#163860] to-[#0e482c] text-white border-2 border-amber-400/50 shadow-xl hover:shadow-[0_20px_50px_rgba(251,191,36,0.3)] hover:border-emerald-300"
                    : "bg-white hover:bg-gradient-to-br hover:from-[#163459] hover:via-[#134247] hover:to-[#14532d] text-slate-800 hover:text-white border-2 border-emerald-200 hover:border-amber-400 shadow-xl hover:shadow-[0_20px_50px_rgba(22,52,89,0.45)]"
                }`}
              >
                {/* Decorative top accent bar */}
                <div
                  className={`absolute top-0 left-0 right-0 h-1.5 transition-all duration-500 ${
                    isBrandCard
                      ? "bg-gradient-to-r from-amber-400 via-emerald-300 to-amber-400 group-hover:h-2"
                      : "bg-gradient-to-r from-ridoh-navy via-emerald-600 to-amber-400 group-hover:from-amber-400 group-hover:via-emerald-300 group-hover:to-amber-400 group-hover:h-2"
                  }`}
                />

                {/* Subtle glowing orb on hover */}
                <div className="absolute -right-12 -top-12 w-40 h-40 rounded-full bg-amber-400/0 group-hover:bg-amber-400/15 blur-2xl transition-all duration-500 pointer-events-none" />

                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-5">
                    <div
                      className={`w-13 h-13 rounded-2xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:rotate-3 shadow-sm ${
                        isBrandCard
                          ? "bg-white/15 text-amber-300 border border-white/25 group-hover:bg-amber-400 group-hover:text-slate-950 group-hover:border-amber-300"
                          : "bg-emerald-100 text-emerald-800 border border-emerald-200 group-hover:bg-amber-400 group-hover:text-slate-950 group-hover:border-amber-300"
                      }`}
                    >
                      <IconComponent className="w-6 h-6" />
                    </div>
                    <span
                      className={`text-xs font-extrabold uppercase tracking-wider px-3.5 py-1 rounded-full border transition-all duration-300 ${
                        isBrandCard
                          ? "text-amber-300 bg-white/10 border-amber-300/40 group-hover:bg-amber-400 group-hover:text-slate-950 group-hover:border-amber-400"
                          : "text-emerald-900 bg-emerald-50 border-emerald-200 group-hover:bg-white/15 group-hover:text-amber-300 group-hover:border-amber-300/50"
                      }`}
                    >
                      {service.tag}
                    </span>
                  </div>

                  <h3
                    className={`text-xl sm:text-2xl font-extrabold mb-1 transition-colors duration-300 ${
                      isBrandCard
                        ? "text-white group-hover:text-amber-300"
                        : "text-ridoh-navy group-hover:text-white"
                    }`}
                  >
                    {service.title}
                  </h3>
                  <div
                    className={`text-xs font-bold mb-3.5 uppercase tracking-wider transition-colors duration-300 ${
                      isBrandCard
                        ? "text-emerald-300 group-hover:text-emerald-200"
                        : "text-emerald-700 group-hover:text-amber-300"
                    }`}
                  >
                    {service.subtitle}
                  </div>
                  <p
                    className={`text-sm leading-relaxed mb-6 transition-colors duration-300 ${
                      isBrandCard
                        ? "text-slate-100 group-hover:text-white"
                        : "text-slate-600 group-hover:text-slate-100"
                    }`}
                  >
                    {service.description}
                  </p>

                  <div
                    className={`space-y-2.5 pt-4 border-t transition-colors duration-300 ${
                      isBrandCard
                        ? "border-white/15 group-hover:border-white/25"
                        : "border-slate-200/80 group-hover:border-white/20"
                    }`}
                  >
                    {service.features.map((feat, fIdx) => (
                      <div
                        key={fIdx}
                        className={`flex items-start gap-2.5 text-xs transition-colors duration-300 ${
                          isBrandCard
                            ? "text-slate-100 group-hover:text-white"
                            : "text-slate-700 group-hover:text-slate-100"
                        }`}
                      >
                        <CheckCircle2
                          className={`w-4 h-4 flex-shrink-0 mt-0.5 transition-colors duration-300 ${
                            isBrandCard
                              ? "text-amber-300 group-hover:text-emerald-300"
                              : "text-emerald-600 group-hover:text-amber-300"
                          }`}
                        />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div
                  className={`relative z-10 mt-8 pt-5 border-t flex items-center justify-between transition-colors duration-300 ${
                    isBrandCard
                      ? "border-white/15 group-hover:border-white/25"
                      : "border-slate-200/80 group-hover:border-white/20"
                  }`}
                >
                  <a
                    href="#register"
                    className={`inline-flex items-center gap-2 text-xs font-extrabold px-4 py-2 rounded-full transition-all duration-300 ${
                      isBrandCard
                        ? "bg-amber-400 text-slate-950 group-hover:bg-white group-hover:text-ridoh-navy shadow-md"
                        : "bg-ridoh-navy/5 text-ridoh-navy group-hover:bg-amber-400 group-hover:text-slate-950 group-hover:shadow-md"
                    }`}
                  >
                    <span>Enquire About This Service</span>
                    <ArrowRight className="w-3.5 h-3.5 transform group-hover:translate-x-1 transition-transform" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
