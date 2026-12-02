import React from "react";
import { Phone, MapPin, Clock, MessageCircle, ExternalLink } from "lucide-react";
import {
  OFFICIAL_CLINIC_NAME,
  OFFICIAL_CLINIC_ADDRESS,
  OFFICIAL_CLINIC_PHONE,
  OFFICIAL_CLINIC_SECONDARY_PHONE,
  OFFICIAL_CLINIC_TEL_URL,
} from "@/lib/clinic-info";

export default function ContactSection() {
  return (
    <section id="contact" className="relative overflow-hidden py-20 bg-[#f6f9f7] border-t border-emerald-100">
      {/* Soft Dimmed Clinic Sanctuary Background */}
      <div
        className="absolute inset-0 bg-cover bg-center pointer-events-none"
        style={{ backgroundImage: "url('/images/sections/hero-naturopathy-bg.jpg')", opacity: 0.14 }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(180deg, rgba(255, 255, 255, 0.88) 0%, rgba(244, 248, 246, 0.82) 50%, rgba(255, 255, 255, 0.90) 100%)",
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="max-w-3xl mx-auto text-center space-y-3 mb-16">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-800 bg-emerald-100/60 px-3.5 py-1 rounded-full">
            Direct Communication
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-ridoh-navy tracking-tight">
            Reach Out to Our Clinical Team
          </h2>
          <p className="text-base text-slate-600 leading-relaxed">
            Whether you prefer an in-person visit to our Lagos facility or a remote telemedicine consultation from anywhere, we are ready to assist.
          </p>
        </div>

        {/* 3 Alternating White & Brand Contact Cards with Dynamic Hover Transformation */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Card 1: Physical Clinic (White -> Brand Navy/Emerald on Hover) */}
          <div className="group bg-white hover:bg-gradient-to-br hover:from-[#163459] hover:to-[#135332] text-slate-800 hover:text-white rounded-3xl border-2 border-emerald-200 hover:border-amber-400 p-8 shadow-md hover:shadow-2xl flex flex-col justify-between transition-all duration-300 cursor-pointer hover:-translate-y-2 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-ridoh-navy via-emerald-600 to-amber-400" />
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 group-hover:bg-amber-400 text-emerald-800 group-hover:text-slate-950 flex items-center justify-center transition-all duration-300 group-hover:scale-110">
                <MapPin className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-extrabold text-ridoh-navy group-hover:text-amber-300 transition-colors duration-300">
                {OFFICIAL_CLINIC_NAME}
              </h3>
              <p className="text-sm text-slate-600 group-hover:text-slate-100 leading-relaxed transition-colors duration-300">
                {OFFICIAL_CLINIC_ADDRESS}
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-200/80 group-hover:border-white/20 text-xs text-emerald-800 group-hover:text-amber-300 font-bold transition-colors duration-300">
              Serving patients across Lagos and nationwide.
            </div>
          </div>

          {/* Card 2: Telephone Enquiries (Brand Navy/Emerald -> Illuminated on Hover, Vice-Versa!) */}
          <div
            className="group text-white rounded-3xl border-2 border-amber-400/70 hover:border-emerald-300 p-8 shadow-xl hover:shadow-2xl flex flex-col justify-between transition-all duration-300 cursor-pointer hover:-translate-y-2 relative overflow-hidden"
            style={{
              background: "linear-gradient(135deg, #102948 0%, #163459 52%, #125131 100%)",
            }}
          >
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-400 via-emerald-300 to-amber-400" />
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-white/15 group-hover:bg-amber-400 text-amber-300 group-hover:text-slate-950 border border-white/20 flex items-center justify-center transition-all duration-300 group-hover:scale-110">
                <Phone className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-extrabold text-white group-hover:text-amber-300 transition-colors duration-300">
                Telephone Enquiries
              </h3>
              <p className="text-sm text-slate-200 leading-relaxed">
                Speak directly with a consultation representative:
              </p>
              <div className="space-y-2 pt-1">
                <a
                  href={OFFICIAL_CLINIC_TEL_URL}
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-amber-400 text-sm font-extrabold text-amber-300 hover:text-slate-950 border border-white/15 transition-all duration-200 w-full"
                >
                  <span>📞 {OFFICIAL_CLINIC_PHONE}</span>
                </a>
                <a
                  href="tel:08142251274"
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-amber-400 text-sm font-extrabold text-amber-300 hover:text-slate-950 border border-white/15 transition-all duration-200 w-full"
                >
                  <span>📞 {OFFICIAL_CLINIC_SECONDARY_PHONE}</span>
                </a>
              </div>
            </div>
            <div className="mt-6 pt-4 border-t border-white/15 text-xs text-emerald-200 font-semibold">
              Lines open Monday to Saturday.
            </div>
          </div>

          {/* Card 3: WhatsApp & Hours (White -> Brand Emerald/Navy on Hover) */}
          <div className="group bg-white hover:bg-gradient-to-br hover:from-[#135332] hover:to-[#163459] text-slate-800 hover:text-white rounded-3xl border-2 border-emerald-200 hover:border-amber-400 p-8 shadow-md hover:shadow-2xl flex flex-col justify-between transition-all duration-300 cursor-pointer hover:-translate-y-2 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-emerald-600 via-ridoh-navy to-amber-400" />
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 group-hover:bg-amber-400 text-emerald-800 group-hover:text-slate-950 flex items-center justify-center transition-all duration-300 group-hover:scale-110">
                <MessageCircle className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-extrabold text-ridoh-navy group-hover:text-amber-300 transition-colors duration-300">
                WhatsApp &amp; Hours
              </h3>
              <div className="space-y-2 text-xs text-slate-600 group-hover:text-slate-100 transition-colors duration-300">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-emerald-700 group-hover:text-amber-300 transition-colors" />
                  <span>Mon – Sat: 8:00 AM – 6:00 PM (WAT)</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-slate-400 group-hover:text-emerald-200 transition-colors" />
                  <span>Sunday: By appointment only</span>
                </div>
              </div>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-200/80 group-hover:border-white/20 transition-colors duration-300">
              <a
                href="https://wa.me/2347082421144"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-extrabold text-white bg-emerald-700 group-hover:bg-amber-400 group-hover:text-slate-950 transition-all duration-300 shadow-sm"
              >
                <span>Message on WhatsApp</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}
