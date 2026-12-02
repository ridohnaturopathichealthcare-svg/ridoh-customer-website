"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Menu, X, Phone, CalendarCheck } from "lucide-react";
import {
  OFFICIAL_CLINIC_NAME,
  OFFICIAL_CLINIC_ADDRESS,
  OFFICIAL_CLINIC_PHONE,
  OFFICIAL_CLINIC_SECONDARY_PHONE,
  OFFICIAL_CLINIC_TEL_URL,
} from "@/lib/clinic-info";

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { label: "Home", href: "#hero" },
    { label: "About", href: "#about" },
    { label: "Services", href: "#services" },
    { label: "Programmes", href: "#programmes" },
    { label: "Vital Kits", href: "#vital-kits" },
    { label: "Why RIDOH", href: "#why-ridoh" },
    { label: "FAQ", href: "#faq" },
    { label: "Contact", href: "#contact" },
  ];

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
      {/* Top emergency / quick phone announcement bar */}
      <div className="bg-ridoh-navy text-white text-xs py-1.5 px-4 hidden md:block">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>{OFFICIAL_CLINIC_NAME} • {OFFICIAL_CLINIC_ADDRESS}</span>
          </div>
          <div className="flex items-center gap-6">
            <a
              href={OFFICIAL_CLINIC_TEL_URL}
              className="flex items-center gap-1.5 hover:text-emerald-300 transition-colors"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>{OFFICIAL_CLINIC_PHONE}</span>
            </a>
            <span className="text-slate-400">|</span>
            <a
              href="tel:08142251274"
              className="flex items-center gap-1.5 hover:text-emerald-300 transition-colors"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>{OFFICIAL_CLINIC_SECONDARY_PHONE}</span>
            </a>
          </div>
        </div>
      </div>

      {/* Main navigation */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          {/* Logo & Brand title */}
          <Link href="#hero" className="flex items-center gap-3 group">
            <div className="relative w-12 h-12 flex-shrink-0 transition-transform group-hover:scale-105">
              <Image
                src="/ridoh-logo.png"
                alt="RIDOH Naturopathic Healthcare"
                width={48}
                height={48}
                priority
                className="object-contain"
              />
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-lg md:text-xl tracking-tight text-ridoh-navy leading-none">
                RIDOH
              </span>
              <span className="text-[11px] font-medium tracking-wide uppercase text-emerald-800">
                Naturopathic Healthcare
              </span>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-700">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="hover:text-emerald-700 transition-colors relative py-1"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Header Action Button */}
          <div className="hidden sm:flex items-center gap-3">
            <a
              href="#register"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold text-white bg-ridoh-navy hover:bg-ridoh-navy-light shadow-sm transition-all hover:shadow hover:-translate-y-0.5 active:translate-y-0"
            >
              <CalendarCheck className="w-4 h-4 text-emerald-300" />
              <span>Register / Enquire</span>
            </a>
          </div>

          {/* Mobile menu button */}
          <div className="flex lg:hidden items-center gap-2">
            <a
              href="#register"
              className="sm:hidden px-3 py-1.5 rounded-full text-xs font-semibold text-white bg-ridoh-navy"
            >
              Enquire
            </a>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 focus:outline-none"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 space-y-2 shadow-lg animate-fadeIn">
          {navLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-base font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 transition-colors"
            >
              {link.label}
            </a>
          ))}
          <div className="pt-4 border-t border-slate-100 flex flex-col gap-2">
            <a
              href="#register"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full text-center py-3 rounded-lg text-sm font-semibold text-white bg-ridoh-navy shadow-sm"
            >
              Register / Enquire Online
            </a>
            <div className="flex justify-around pt-2 text-xs text-slate-600">
              <a href={OFFICIAL_CLINIC_TEL_URL} className="flex items-center gap-1 font-semibold text-emerald-800">
                <Phone className="w-3.5 h-3.5" /> {OFFICIAL_CLINIC_PHONE}
              </a>
              <a href="tel:08142251274" className="flex items-center gap-1 font-semibold text-emerald-800">
                <Phone className="w-3.5 h-3.5" /> {OFFICIAL_CLINIC_SECONDARY_PHONE}
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
