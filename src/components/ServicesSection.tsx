import React from "react";
import { Stethoscope, Sparkles, Apple, Activity, CheckCircle2 } from "lucide-react";

export default function ServicesSection() {
  const services = [
    {
      icon: <Stethoscope className="w-6 h-6 text-emerald-700" />,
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
    },
    {
      icon: <Sparkles className="w-6 h-6 text-emerald-700" />,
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
    },
    {
      icon: <Apple className="w-6 h-6 text-emerald-700" />,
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
    },
    {
      icon: <Activity className="w-6 h-6 text-emerald-700" />,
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
    },
  ];

  return (
    <section id="services" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="max-w-3xl mx-auto text-center space-y-3 mb-16">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-800 bg-emerald-100/60 px-3.5 py-1 rounded-full">
            Our Core Clinical Services
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-ridoh-navy tracking-tight">
            Evidence-Informed Natural Wellness Services
          </h2>
          <p className="text-base text-slate-600 leading-relaxed">
            Every service at RIDOH is centered on non-invasive, restorative therapies that treat the whole person, not merely isolated symptoms.
          </p>
        </div>

        {/* 2x2 Services Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {services.map((service, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-slate-200/90 bg-[#fafcfa] p-8 shadow-xs hover:shadow-md hover:border-emerald-300 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-emerald-100/70 flex items-center justify-center">
                    {service.icon}
                  </div>
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 bg-white px-3 py-1 rounded-full border border-emerald-200">
                    {service.tag}
                  </span>
                </div>

                <h3 className="text-xl font-bold text-ridoh-navy mb-1">
                  {service.title}
                </h3>
                <div className="text-xs font-semibold text-emerald-700 mb-3 uppercase tracking-wider">
                  {service.subtitle}
                </div>
                <p className="text-sm text-slate-600 leading-relaxed mb-6">
                  {service.description}
                </p>

                <div className="space-y-2.5 pt-4 border-t border-slate-200/70">
                  {service.features.map((feat, fIdx) => (
                    <div key={fIdx} className="flex items-start gap-2.5 text-xs text-slate-700">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-200/70 flex items-center justify-between">
                <a
                  href="#register"
                  className="text-xs font-bold text-ridoh-navy hover:text-emerald-700 inline-flex items-center gap-1 transition-colors"
                >
                  Enquire About This Service &rarr;
                </a>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
