import React from "react";
import { Phone, MapPin, Clock, MessageCircle, ExternalLink } from "lucide-react";

export default function ContactSection() {
  return (
    <section id="contact" className="py-20 bg-white border-t border-slate-200/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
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

        {/* 3 Contact Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Card 1: Clinic Location */}
          <div className="bg-[#fafcfa] rounded-2xl border border-slate-200 p-8 shadow-xs flex flex-col justify-between">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-emerald-100/80 flex items-center justify-center">
                <MapPin className="w-6 h-6 text-emerald-800" />
              </div>
              <h3 className="text-lg font-bold text-ridoh-navy">
                Physical Clinic
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                67 B H St, Ipaja, Lagos State, 102213, Nigeria.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-200/80 text-xs text-emerald-800 font-semibold">
              Serving patients across Lagos and nationwide.
            </div>
          </div>

          {/* Card 2: Phone Numbers & Direct Call */}
          <div className="bg-[#fafcfa] rounded-2xl border border-slate-200 p-8 shadow-xs flex flex-col justify-between">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-blue-100/80 flex items-center justify-center">
                <Phone className="w-6 h-6 text-blue-800" />
              </div>
              <h3 className="text-lg font-bold text-ridoh-navy">
                Telephone Enquiries
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Speak directly with a consultation representative:
              </p>
              <div className="space-y-1.5 pt-1">
                <a
                  href="tel:07082421144"
                  className="block text-sm font-bold text-ridoh-navy hover:text-emerald-700 transition-colors"
                >
                  📞 0708 242 1144
                </a>
                <a
                  href="tel:08142251274"
                  className="block text-sm font-bold text-ridoh-navy hover:text-emerald-700 transition-colors"
                >
                  📞 0814 225 1274
                </a>
              </div>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-200/80 text-xs text-slate-500">
              Lines open Monday to Saturday.
            </div>
          </div>

          {/* Card 3: WhatsApp & Hours */}
          <div className="bg-[#fafcfa] rounded-2xl border border-slate-200 p-8 shadow-xs flex flex-col justify-between">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-emerald-100/80 flex items-center justify-center">
                <MessageCircle className="w-6 h-6 text-emerald-800" />
              </div>
              <h3 className="text-lg font-bold text-ridoh-navy">
                WhatsApp &amp; Hours
              </h3>
              <div className="space-y-2 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-emerald-700" />
                  <span>Mon – Sat: 8:00 AM – 6:00 PM (WAT)</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-slate-400" />
                  <span>Sunday: By appointment only</span>
                </div>
              </div>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-200/80">
              <a
                href="https://wa.me/2347082421144"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 transition-colors shadow-2xs"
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
