import React from "react";
import { CheckCircle2, HeartHandshake, Shield, Sparkles } from "lucide-react";

export default function WhyChooseUs() {
  const reasons = [
    {
      icon: <Shield className="w-6 h-6 text-emerald-700" />,
      title: "Root-Cause Diagnostics",
      description:
        "We prioritize identifying the physiological, metabolic, and dietary factors behind health distress rather than relying on temporary symptom suppressants.",
    },
    {
      icon: <Sparkles className="w-6 h-6 text-emerald-700" />,
      title: "100% Non-Invasive Therapies",
      description:
        "Every remedy, nutrition protocol, and detox procedure is designed to support the body naturally with gentle, side-effect-sparing natural compounds.",
    },
    {
      icon: <HeartHandshake className="w-6 h-6 text-emerald-700" />,
      title: "Direct Practitioner Mentorship",
      description:
        "You are never left alone with a bottle of herbs. We supply ongoing follow-ups, dosage adjustments, and caring encouragement along every stage.",
    },
    {
      icon: <CheckCircle2 className="w-6 h-6 text-emerald-700" />,
      title: "Transparent & Responsible Care",
      description:
        "We maintain ethical healthcare standards: no miracle cure promises, no fabricated claims, and respectful collaboration with your conventional physicians.",
    },
  ];

  const testimonials = [
    {
      name: "Olamipo Olabiran",
      role: "Verified Client",
      quote:
        "Ridoh's holistic consultations and nutritional counseling truly transformed my health. It felt so tailored and personal. Highly recommend!",
      rating: 5,
    },
    {
      name: "Adejumo Abdullahi",
      role: "Verified Client",
      quote:
        "Tried loads of diets and supplements before. Ridoh’s nutritional guidance and herbal remedies actually made a noticeable difference. Feels good to finally see results.",
      rating: 5,
    },
    {
      name: "Balogun Hassan",
      role: "Verified Client",
      quote:
        "The stress management techniques at Ridoh Naturopathic have been game changers. Very effective and easy to integrate into daily life.",
      rating: 5,
    },
  ];

  return (
    <section id="why-ridoh" className="py-20 bg-slate-50 border-t border-b border-slate-200/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="max-w-3xl mx-auto text-center space-y-3 mb-16">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-800 bg-emerald-100/60 px-3.5 py-1 rounded-full">
            Why Choose RIDOH
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-ridoh-navy tracking-tight">
            A Compassionate, Science-Informed Natural Health Partner
          </h2>
          <p className="text-base text-slate-600 leading-relaxed">
            We combine the wisdom of clinical herbalism and holistic nutrition with honest, patient-first care.
          </p>
        </div>

        {/* 4 Reasons */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
          {reasons.map((r, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs hover:border-emerald-300 transition-all space-y-3"
            >
              <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center">
                {r.icon}
              </div>
              <h3 className="text-base font-bold text-ridoh-navy">
                {r.title}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {r.description}
              </p>
            </div>
          ))}
        </div>

        {/* Client Experiences / Testimonials */}
        <div className="mt-8">
          <div className="text-center mb-8">
            <h3 className="text-xl font-bold text-ridoh-navy">
              Voices From Our Community
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Feedback from individuals who experienced RIDOH naturopathic guidance
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((t, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex text-amber-500 text-sm">
                    {"★".repeat(t.rating)}
                  </div>
                  <p className="text-xs text-slate-700 italic leading-relaxed">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <div className="text-xs font-bold text-ridoh-navy">{t.name}</div>
                  <div className="text-[11px] text-emerald-700 font-medium">{t.role}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
}
