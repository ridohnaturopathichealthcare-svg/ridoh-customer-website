import React from "react";
import Image from "next/image";
import { ArrowRight, ShieldCheck, HeartPulse, Sparkles, MapPin } from "lucide-react";

export default function Hero() {
  return (
    <section id="hero" className="relative overflow-hidden pt-14 pb-22 md:pt-22 md:pb-28 bg-ridoh-navy-dark">
      {/* Realistic Naturopathic Clinic & Apothecary Background */}
      <div
        className="absolute inset-0 bg-cover bg-center pointer-events-none"
        style={{ backgroundImage: "url('/images/sections/hero-naturopathy-bg.jpg')" }}
      />
      {/* Guaranteed Dimmed RIDOH Brand Overlay */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(135deg, rgba(8, 22, 42, 0.93) 0%, rgba(22, 52, 89, 0.88) 55%, rgba(13, 62, 41, 0.90) 100%)",
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Left Text Column */}
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
            {/* Pill Tag */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-semibold uppercase tracking-wider backdrop-blur-xs">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Evidence-Informed Naturopathy &amp; Holistic Medicine</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold text-white tracking-tight leading-[1.15]">
              Empowering Your Health Journey Through{" "}
              <span className="text-amber-300 relative">
                Nature’s Wisdom
                <svg
                  className="absolute left-0 -bottom-1.5 w-full h-3 text-emerald-400/90"
                  viewBox="0 0 100 20"
                  preserveAspectRatio="none"
                >
                  <path d="M0,15 Q50,0 100,15" stroke="currentColor" strokeWidth="4" fill="none" />
                </svg>
              </span>
            </h1>

            {/* Subheading */}
            <p className="text-base sm:text-lg text-slate-200 max-w-2xl mx-auto lg:mx-0 leading-relaxed font-normal">
              RIDOH Naturopathic Healthcare provides personalized clinical consultations,
              custom herbal wellness remedies, nutrition therapy, and restorative health plans.
              We partner with you to support your body’s innate healing capacity.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
              <a
                href="#register"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full text-base font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 shadow-lg hover:shadow-xl transition-all hover:-translate-y-0.5"
              >
                <span>Register Your Interest / Enquire</span>
                <ArrowRight className="w-4 h-4 text-slate-950" />
              </a>
              <a
                href="#services"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full text-base font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/25 backdrop-blur-xs shadow-xs transition-all hover:-translate-y-0.5"
              >
                <span>Explore Services</span>
              </a>
            </div>

            {/* Quick Proof Badges */}
            <div className="pt-6 border-t border-white/15 grid grid-cols-2 sm:grid-cols-3 gap-4 text-left max-w-lg mx-auto lg:mx-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-emerald-500/20 border border-emerald-400/30 text-emerald-300">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-white">10+ Years</div>
                  <div className="text-xs text-slate-300">Natural Practice</div>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-sky-500/20 border border-sky-400/30 text-sky-300">
                  <HeartPulse className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-white">Personalized</div>
                  <div className="text-xs text-slate-300">Care Protocols</div>
                </div>
              </div>

              <div className="col-span-2 sm:col-span-1 flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-amber-500/20 border border-amber-400/30 text-amber-300">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-white">House 67, BH St, Shagar Estate</div>
                  <div className="text-xs text-slate-300">Ayobo-Ipaja Rd, Ipaja, Lagos</div>
                </div>
              </div>
            </div>

          </div>

          {/* Right Card / Visual Column */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="relative w-full max-w-md">
              
              {/* Outer decorative ring */}
              <div className="absolute inset-0 bg-gradient-to-tr from-emerald-500/20 to-blue-500/20 rounded-3xl transform rotate-3 scale-102 filter blur-xs -z-10" />

              {/* Main Card */}
              <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-8 text-center relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-ridoh-navy via-emerald-600 to-red-500" />

                {/* Logo badge */}
                <div className="w-28 h-28 mx-auto mb-4 relative p-2 rounded-2xl bg-slate-50 border border-slate-100 shadow-inner flex items-center justify-center">
                  <Image
                    src="/ridoh-logo.png"
                    alt="RIDOH Naturopathic Healthcare"
                    width={100}
                    height={100}
                    className="object-contain"
                  />
                </div>

                <h3 className="text-xl font-bold text-ridoh-navy">
                  RIDOH Naturopathic Healthcare
                </h3>
                <p className="text-xs font-medium text-emerald-800 uppercase tracking-widest mt-1">
                  Healing Naturally • Restoring Balance
                </p>

                <div className="my-6 p-4 rounded-xl bg-slate-50 border border-slate-100 text-left space-y-2.5">
                  <div className="flex items-start gap-2.5 text-xs text-slate-700">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-1.5 flex-shrink-0" />
                    <span>Holistic health consultations tailored to your bodily constitution.</span>
                  </div>
                  <div className="flex items-start gap-2.5 text-xs text-slate-700">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-1.5 flex-shrink-0" />
                    <span>Pure botanical extracts &amp; custom herbal wellness formulas.</span>
                  </div>
                  <div className="flex items-start gap-2.5 text-xs text-slate-700">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-1.5 flex-shrink-0" />
                    <span>Evidence-informed guidance combining nature and clinical insight.</span>
                  </div>
                </div>

                {/* Verified badge */}
                <div className="flex items-center justify-center gap-2 pt-2 text-xs font-semibold text-slate-600">
                  <span className="flex text-amber-500">★★★★★</span>
                  <span>Trusted by families across Nigeria</span>
                </div>

                <a
                  href="#register"
                  className="mt-6 block w-full py-3 px-4 rounded-xl text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 transition-colors shadow-sm"
                >
                  Book Your Holistic Consultation
                </a>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
