import React from "react";
import { Leaf, Award, Compass, Users } from "lucide-react";

export default function AboutSection() {
  const pillars = [
    {
      icon: <Leaf className="w-6 h-6" />,
      title: "Root-Cause Philosophy",
      description:
        "Rather than masking surface symptoms, our naturopathic approach investigates dietary, physiological, and environmental imbalances to restore full-body equilibrium.",
    },
    {
      icon: <Award className="w-6 h-6" />,
      title: "10 Years of Dedicated Practice",
      description:
        "With a decade of clinical natural medicine experience in Lagos, Nigeria, our practitioners apply time-tested traditional therapies alongside modern health research.",
    },
    {
      icon: <Compass className="w-6 h-6" />,
      title: "Personalized Care Plans",
      description:
        "Every human body has distinct constitutional strengths and vulnerabilities. We formulate customized nutritional, herbal, and lifestyle guidance unique to you.",
    },
    {
      icon: <Users className="w-6 h-6" />,
      title: "Supportive Family Care",
      description:
        "We walk alongside parents and individuals through ongoing check-ins, compassionate accountability, and practical step-by-step guidance.",
    },
  ];

  return (
    <section id="about" className="relative overflow-hidden py-20 bg-[#f6f9f7] border-t border-b border-emerald-100">
      {/* Soft Dimmed Botanical Clinic Background */}
      <div
        className="absolute inset-0 bg-cover bg-center pointer-events-none"
        style={{ backgroundImage: "url('/images/sections/hero-naturopathy-bg.jpg')", opacity: 0.14 }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(180deg, rgba(255, 255, 255, 0.88) 0%, rgba(244, 248, 245, 0.82) 50%, rgba(255, 255, 255, 0.90) 100%)",
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="max-w-3xl mx-auto text-center space-y-3 mb-16">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-800 bg-emerald-100/60 px-3.5 py-1 rounded-full">
            About RIDOH Healthcare
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-ridoh-navy tracking-tight">
            Restoring Natural Balance Through Knowledge &amp; Compassion
          </h2>
          <p className="text-base text-slate-600 leading-relaxed">
            Founded on the principle that the human body possesses profound innate healing capabilities,
            RIDOH Naturopathic Healthcare Ltd. provides responsible, evidence-informed natural medical
            guidance for children and adults across Nigeria.
          </p>
        </div>

        {/* 4 Alternating White & Brand Pillars Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {pillars.map((pillar, idx) => {
            const isBrand = idx % 2 === 1;
            return (
              <div
                key={idx}
                className={`group rounded-2xl p-6 transition-all duration-300 space-y-3 cursor-pointer hover:-translate-y-2 ${
                  isBrand
                    ? "bg-gradient-to-br from-[#163459] to-[#135332] text-white border-2 border-emerald-500/40 shadow-lg hover:shadow-2xl hover:border-amber-400"
                    : "bg-white hover:bg-gradient-to-br hover:from-[#163459] hover:to-[#135332] text-slate-800 hover:text-white shadow-sm hover:shadow-2xl border-2 border-slate-200/80 hover:border-amber-400"
                }`}
              >
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 ${
                    isBrand
                      ? "bg-white/15 text-amber-300 group-hover:bg-amber-400 group-hover:text-slate-950"
                      : "bg-emerald-50 text-emerald-700 group-hover:bg-amber-400 group-hover:text-slate-950"
                  }`}
                >
                  {pillar.icon}
                </div>
                <h3
                  className={`text-lg font-bold transition-colors duration-300 ${
                    isBrand
                      ? "text-white group-hover:text-amber-300"
                      : "text-ridoh-navy group-hover:text-white"
                  }`}
                >
                  {pillar.title}
                </h3>
                <p
                  className={`text-sm leading-relaxed transition-colors duration-300 ${
                    isBrand
                      ? "text-slate-100 group-hover:text-white"
                      : "text-slate-600 group-hover:text-slate-100"
                  }`}
                >
                  {pillar.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Highlight Callout */}
        <div className="mt-14 bg-gradient-to-r from-ridoh-navy to-emerald-950 rounded-2xl p-8 sm:p-10 text-white shadow-lg flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left">
            <h4 className="text-xl sm:text-2xl font-bold tracking-tight">
              Ready to take a natural, holistic approach to your family&apos;s wellness?
            </h4>
            <p className="text-slate-300 text-sm max-w-xl">
              Schedule a comprehensive consultation with our team to discuss your current health goals, dietary patterns, and natural remedy options.
            </p>
          </div>
          <a
            href="#register"
            className="flex-shrink-0 px-6 py-3 rounded-full text-sm font-semibold text-ridoh-navy bg-white hover:bg-emerald-50 transition-colors shadow-xs"
          >
            Start Your Health Journey
          </a>
        </div>

      </div>
    </section>
  );
}
