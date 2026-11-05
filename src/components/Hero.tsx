import React from "react";
import Image from "next/image";
import { ArrowRight, ShieldCheck, HeartPulse, Sparkles, MapPin } from "lucide-react";

export default function Hero() {
  return (
    <section id="hero" className="relative overflow-hidden pt-12 pb-20 md:pt-20 md:pb-28 bg-gradient-to-b from-emerald-50/50 via-white to-[#fbfcf9]">
      {/* Decorative background blurs */}
      <div className="absolute top-10 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-gradient-to-r from-emerald-200/20 via-sky-200/20 to-teal-200/20 rounded-full blur-3xl pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Left Text Column */}
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
            {/* Pill Tag */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100/80 border border-emerald-200 text-emerald-900 text-xs font-semibold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
              <span>Evidence-Informed Naturopathy &amp; Holistic Medicine</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold text-ridoh-navy tracking-tight leading-[1.15]">
              Empowering Your Health Journey Through{" "}
              <span className="text-emerald-700 relative">
                Nature’s Wisdom
                <svg
                  className="absolute left-0 -bottom-1.5 w-full h-3 text-red-500/80 -z-10"
                  viewBox="0 0 100 20"
                  preserveAspectRatio="none"
                >
                  <path d="M0,15 Q50,0 100,15" stroke="currentColor" strokeWidth="4" fill="none" />
                </svg>
              </span>
            </h1>

            {/* Subheading */}
            <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto lg:mx-0 leading-relaxed font-normal">
              RIDOH Naturopathic Healthcare provides personalized clinical consultations,
              custom herbal wellness remedies, nutrition therapy, and restorative health plans.
              We partner with you to support your body’s innate healing capacity.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
              <a
                href="#register"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full text-base font-semibold text-white bg-ridoh-navy hover:bg-ridoh-navy-light shadow-md hover:shadow-lg transition-all hover:-translate-y-0.5"
              >
                <span>Register Your Interest / Enquire</span>
                <ArrowRight className="w-4 h-4 text-emerald-300" />
              </a>
              <a
                href="#services"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full text-base font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 shadow-xs transition-all hover:-translate-y-0.5"
              >
                <span>Explore Services</span>
              </a>
            </div>

            {/* Quick Proof Badges */}
            <div className="pt-6 border-t border-slate-200/80 grid grid-cols-2 sm:grid-cols-3 gap-4 text-left max-w-lg mx-auto lg:mx-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-emerald-100/60 text-emerald-800">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">10+ Years</div>
                  <div className="text-xs text-slate-500">Natural Practice</div>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-sky-100/60 text-sky-800">
                  <HeartPulse className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">Personalized</div>
                  <div className="text-xs text-slate-500">Care Protocols</div>
                </div>
              </div>

              <div className="col-span-2 sm:col-span-1 flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-amber-100/60 text-amber-800">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">Ipaja, Lagos</div>
                  <div className="text-xs text-slate-500">Physical &amp; Remote</div>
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
