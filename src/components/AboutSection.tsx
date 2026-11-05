import React from "react";
import { Leaf, Award, Compass, Users } from "lucide-react";

export default function AboutSection() {
  const pillars = [
    {
      icon: <Leaf className="w-6 h-6 text-emerald-700" />,
      title: "Root-Cause Philosophy",
      description:
        "Rather than masking surface symptoms, our naturopathic approach investigates dietary, physiological, and environmental imbalances to restore full-body equilibrium.",
    },
    {
      icon: <Award className="w-6 h-6 text-emerald-700" />,
      title: "10 Years of Dedicated Practice",
      description:
        "With a decade of clinical natural medicine experience in Lagos, Nigeria, our practitioners apply time-tested traditional therapies alongside modern health research.",
    },
    {
      icon: <Compass className="w-6 h-6 text-emerald-700" />,
      title: "Personalized Care Plans",
      description:
        "Every human body has distinct constitutional strengths and vulnerabilities. We formulate customized nutritional, herbal, and lifestyle guidance unique to you.",
    },
    {
      icon: <Users className="w-6 h-6 text-emerald-700" />,
      title: "Supportive Family Care",
      description:
        "We walk alongside parents and individuals through ongoing check-ins, compassionate accountability, and practical step-by-step guidance.",
    },
  ];

  return (
    <section id="about" className="py-20 bg-slate-50 border-t border-b border-slate-200/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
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

        {/* 4 Pillars Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {pillars.map((pillar, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200/80 hover:shadow-md hover:border-emerald-300 transition-all space-y-3"
            >
              <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center">
                {pillar.icon}
              </div>
              <h3 className="text-lg font-bold text-ridoh-navy">
                {pillar.title}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {pillar.description}
              </p>
            </div>
          ))}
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
