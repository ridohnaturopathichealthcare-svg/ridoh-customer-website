import React from "react";
import Image from "next/image";
import Link from "next/link";
import { Phone, MapPin, Heart, Lock, Mail } from "lucide-react";
import {
  OFFICIAL_CLINIC_NAME,
  OFFICIAL_CLINIC_LEGAL_NAME,
  OFFICIAL_CLINIC_ADDRESS,
  OFFICIAL_CLINIC_PHONE,
  OFFICIAL_CLINIC_SECONDARY_PHONE,
  OFFICIAL_CLINIC_EMAIL,
  OFFICIAL_CLINIC_WEBSITE,
} from "@/lib/clinic-info";

export default function Footer() {
  return (
    <footer className="bg-ridoh-navy text-slate-300 pt-16 pb-12 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Main Footer Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-slate-700/80">
          
          {/* Col 1: Brand & Bio */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white rounded-xl p-1.5 flex items-center justify-center flex-shrink-0">
                <Image
                  src="/ridoh-logo.png"
                  alt="RIDOH Logo"
                  width={40}
                  height={40}
                  className="object-contain"
                />
              </div>
              <div>
                <span className="font-bold text-lg text-white block leading-tight">
                  RIDOH
                </span>
                <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider block">
                  Naturopathic Healthcare Ltd.
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              Empowering your health journey through nature&apos;s wisdom. Evidence-informed natural medicine, customized herbal remedies, and restorative nutrition in Lagos, Nigeria.
            </p>

            <div className="text-xs text-slate-400 space-y-1.5 pt-2">
              <div className="font-semibold text-white">{OFFICIAL_CLINIC_NAME}</div>
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                <span>{OFFICIAL_CLINIC_ADDRESS}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span>Call/WhatsApp: {OFFICIAL_CLINIC_PHONE} • {OFFICIAL_CLINIC_SECONDARY_PHONE}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <a href={`mailto:${OFFICIAL_CLINIC_EMAIL}`} className="hover:text-emerald-400 transition-colors">
                  {OFFICIAL_CLINIC_EMAIL}
                </a>
              </div>
            </div>
          </div>

          {/* Col 2: Navigation Links */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">
              Navigation
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/" className="hover:text-emerald-400 transition-colors">Home</Link>
              </li>
              <li>
                <Link href="/autism-care" className="hover:text-emerald-400 transition-colors">Premium Autism Care</Link>
              </li>
              <li>
                <Link href="/core-holistic" className="hover:text-emerald-400 transition-colors">Core Holistic Program</Link>
              </li>
              <li>
                <Link href="/enquiry" className="hover:text-emerald-400 transition-colors">Book a Doctor Consultation</Link>
              </li>
              <li>
                <Link href="/#programmes" className="hover:text-emerald-400 transition-colors">Neuro Recovery Package</Link>
              </li>
              <li>
                <Link href="/#vital-kits" className="hover:text-emerald-400 transition-colors">Vital Kits Collection</Link>
              </li>
              <li>
                <Link href="/#faq" className="hover:text-emerald-400 transition-colors">Frequently Asked Questions</Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Enquiries & Booking */}
          <div className="lg:col-span-4 space-y-3">
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">
              Direct Registration Links
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Access our dedicated programme intake and customer enquiry pages directly:
            </p>
            <div className="pt-1 flex flex-wrap gap-2">
              <Link
                href="/autism-care"
                className="inline-flex items-center justify-center py-2 px-4 rounded-full text-xs font-semibold text-ridoh-navy bg-emerald-400 hover:bg-emerald-300 transition-colors shadow-sm"
              >
                Autism Care Intake
              </Link>
              <Link
                href="/core-holistic"
                className="inline-flex items-center justify-center py-2 px-4 rounded-full text-xs font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/20 transition-colors"
              >
                Core Holistic Form
              </Link>
              <Link
                href="/enquiry"
                className="inline-flex items-center justify-center py-2 px-4 rounded-full text-xs font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/20 transition-colors"
              >
                Product Enquiry
              </Link>
            </div>
            <div className="pt-3 text-[11px] text-slate-400">
              Official website:{" "}
              <a
                href={OFFICIAL_CLINIC_WEBSITE}
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-400 underline hover:text-emerald-300"
              >
                {OFFICIAL_CLINIC_WEBSITE}
              </a>
            </div>
          </div>

        </div>

        {/* Legal Healthcare Notice */}
        <div className="py-6 border-b border-slate-700/60 text-[11px] text-slate-400 leading-relaxed">
          <p className="font-semibold text-slate-300 mb-1">
            Important Healthcare Notice:
          </p>
          <p>
            The content published on this website is provided solely for educational, informational, and wellness awareness purposes. It is not intended to be a substitute for professional clinical medical advice, formal medical diagnosis, or treatment by licensed medical physicians. {OFFICIAL_CLINIC_LEGAL_NAME} does not claim to cure autism, ADHD, speech delays, or other complex neurological/medical conditions. Always seek the advice of your qualified healthcare provider with any questions you may have regarding a medical condition.
          </p>
        </div>

        {/* Bottom Bar */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-4">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 sm:gap-4">
            <p>
              &copy; {new Date().getFullYear()} {OFFICIAL_CLINIC_LEGAL_NAME} All rights reserved.
            </p>
            <span className="text-slate-600">•</span>
            <Link href="/privacy-policy" className="hover:text-emerald-400 transition-colors">
              Privacy Policy
            </Link>
            <span className="text-slate-600">•</span>
            <Link href="/terms-of-service" className="hover:text-emerald-400 transition-colors">
              Terms of Service
            </Link>
            <span className="text-slate-600">•</span>
            <Link
              href="/staff"
              className="hover:text-emerald-400 transition-colors inline-flex items-center gap-1 font-medium text-slate-400"
            >
              <Lock className="w-3 h-3 text-emerald-500" />
              <span>Staff Portal</span>
            </Link>
          </div>
          <p className="flex items-center gap-1">
            <span>Healing Naturally, Restoring Balance</span>
            <Heart className="w-3.5 h-3.5 text-red-500 fill-red-500" />
          </p>
        </div>

      </div>
    </footer>
  );
}
