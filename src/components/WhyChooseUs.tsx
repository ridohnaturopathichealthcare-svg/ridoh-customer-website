import React from "react";
import { CheckCircle2, HeartHandshake, Shield, Sparkles } from "lucide-react";

export default function WhyChooseUs() {
  const reasons = [
    {
      icon: <Shield className="w-6 h-6" />,
      title: "Root-Cause Diagnostics",
      description:
        "We prioritize identifying the physiological, metabolic, and dietary factors behind health distress rather than relying on temporary symptom suppressants.",
    },
    {
      icon: <Sparkles className="w-6 h-6" />,
      title: "100% Non-Invasive Therapies",
      description:
        "Every remedy, nutrition protocol, and detox procedure is designed to support the body naturally with gentle, side-effect-sparing natural compounds.",
    },
    {
      icon: <HeartHandshake className="w-6 h-6" />,
      title: "Direct Practitioner Mentorship",
      description:
        "You are never left alone with a bottle of herbs. We supply ongoing follow-ups, dosage adjustments, and caring encouragement along every stage.",
    },
    {
      icon: <CheckCircle2 className="w-6 h-6" />,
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
    <section id="why-ridoh" className="relative overflow-hidden py-20 bg-[#f5f8f6] border-t border-b border-emerald-100">
      {/* Soft Dimmed Herbal Apothecary Background */}
      <div
        className="absolute inset-0 bg-cover bg-center pointer-events-none"
        style={{ backgroundImage: "url('/images/sections/services-apothecary-bg.jpg')", opacity: 0.14 }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(180deg, rgba(255, 255, 255, 0.88) 0%, rgba(243, 248, 245, 0.82) 50%, rgba(255, 255, 255, 0.90) 100%)",
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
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

        {/* 4 Alternating White & Brand Reasons */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
          {reasons.map((r, idx) => {
            const isBrand = idx % 2 === 1;
            return (
              <div
                key={idx}
                className={`group rounded-2xl p-6 transition-all duration-300 space-y-3 cursor-pointer hover:-translate-y-2 ${
                  isBrand
                    ? "bg-gradient-to-br from-[#163459] to-[#135332] text-white border-2 border-emerald-500/40 shadow-lg hover:shadow-2xl hover:border-amber-400"
                    : "bg-white hover:bg-gradient-to-br hover:from-[#163459] hover:to-[#135332] text-slate-800 hover:text-white border-2 border-slate-200/90 shadow-sm hover:shadow-2xl hover:border-amber-400"
                }`}
              >
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 ${
                    isBrand
                      ? "bg-white/15 text-amber-300 group-hover:bg-amber-400 group-hover:text-slate-950"
                      : "bg-emerald-50 text-emerald-700 group-hover:bg-amber-400 group-hover:text-slate-950"
                  }`}
                >
                  {r.icon}
                </div>
                <h3
                  className={`text-base font-bold transition-colors duration-300 ${
                    isBrand
                      ? "text-white group-hover:text-amber-300"
                      : "text-ridoh-navy group-hover:text-white"
                  }`}
                >
                  {r.title}
                </h3>
                <p
                  className={`text-xs leading-relaxed transition-colors duration-300 ${
                    isBrand
                      ? "text-slate-100 group-hover:text-white"
                      : "text-slate-600 group-hover:text-slate-100"
                  }`}
                >
                  {r.description}
                </p>
              </div>
            );
          })}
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
            {testimonials.map((t, idx) => {
              const isBrand = idx === 1;
              return (
                <div
                  key={idx}
                  className={`group rounded-2xl p-6 border-2 flex flex-col justify-between space-y-4 transition-all duration-300 cursor-pointer hover:-translate-y-2 ${
                    isBrand
                      ? "bg-gradient-to-br from-[#163459] to-[#135332] text-white border-emerald-400/50 shadow-lg hover:shadow-2xl hover:border-amber-400"
                      : "bg-white hover:bg-gradient-to-br hover:from-[#163459] hover:to-[#135332] text-slate-800 hover:text-white border-slate-200/90 hover:border-amber-400 shadow-sm hover:shadow-2xl"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex text-amber-400 text-sm">
                      {"★".repeat(t.rating)}
                    </div>
                    <p
                      className={`text-xs italic leading-relaxed transition-colors duration-300 ${
                        isBrand
                          ? "text-slate-100 group-hover:text-white"
                          : "text-slate-700 group-hover:text-slate-100"
                      }`}
                    >
                      &ldquo;{t.quote}&rdquo;
                    </p>
                  </div>

                  <div
                    className={`pt-3 border-t transition-colors duration-300 ${
                      isBrand
                        ? "border-white/15 group-hover:border-white/25"
                        : "border-slate-100 group-hover:border-white/20"
                    }`}
                  >
                    <div
                      className={`text-xs font-bold transition-colors duration-300 ${
                        isBrand
                          ? "text-amber-300"
                          : "text-ridoh-navy group-hover:text-amber-300"
                      }`}
                    >
                      {t.name}
                    </div>
                    <div
                      className={`text-[11px] font-medium transition-colors duration-300 ${
                        isBrand
                          ? "text-emerald-300"
                          : "text-emerald-700 group-hover:text-emerald-300"
                      }`}
                    >
                      {t.role}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </section>
  );
}
