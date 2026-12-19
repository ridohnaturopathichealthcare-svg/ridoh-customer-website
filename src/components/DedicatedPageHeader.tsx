"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Phone, Share2, Check, ArrowLeft, FileEdit } from "lucide-react";

interface DedicatedPageHeaderProps {
  programmeTitle: string;
  shareText: string;
  formAnchor?: string;
  ctaLabel?: string;
}

export default function DedicatedPageHeader({
  programmeTitle,
  shareText,
  formAnchor = "#form-section",
  ctaLabel = "Complete Form Below",
}: DedicatedPageHeaderProps) {
  const [copied, setCopied] = useState(false);

  const handleShareWhatsApp = () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    const message = `${shareText}\n${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
  };

  const handleCopyLink = () => {
    if (typeof window !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
      {/* Top Clinic Contact Bar */}
      <div className="bg-ridoh-navy text-white text-xs py-1.5 px-3 sm:px-4 overflow-hidden">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-1.5 min-w-0">
          <div className="flex items-center gap-2 min-w-0 max-w-full">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            <span className="font-medium truncate">{programmeTitle}</span>
          </div>
          <div className="flex items-center gap-4 text-[11px] sm:text-xs">
            <a
              href="https://wa.me/2347082421144"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 hover:text-emerald-300 transition-colors"
            >
              <Phone className="w-3 h-3 text-emerald-400" />
              <span>+234 708 242 1144</span>
            </a>
            <span className="text-slate-500 hidden sm:inline">|</span>
            <a
              href="tel:08142251274"
              className="hidden sm:flex items-center gap-1 hover:text-emerald-300 transition-colors"
            >
              <Phone className="w-3 h-3 text-emerald-400" />
              <span>0814 225 1274</span>
            </a>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 overflow-hidden">
        <div className="flex justify-between items-center h-16 sm:h-20 gap-2 min-w-0">
          {/* Brand Logo */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 shrink">
            <Link href="/" className="flex items-center gap-2 group min-w-0">
              <div className="relative w-9 h-9 sm:w-12 sm:h-12 flex-shrink-0">
                <Image
                  src="/ridoh-logo.png"
                  alt="RIDOH Naturopathic Healthcare"
                  width={48}
                  height={48}
                  priority
                  className="object-contain"
                />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-bold text-sm sm:text-lg tracking-tight text-ridoh-navy leading-none">
                  RIDOH
                </span>
                <span className="text-[9px] sm:text-[11px] font-medium tracking-wide uppercase text-emerald-800 truncate">
                  Naturopathic
                </span>
              </div>
            </Link>

            <Link
              href="/"
              className="hidden md:inline-flex items-center gap-1 ml-3 px-2.5 py-1 rounded-lg text-xs font-medium text-slate-600 hover:text-ridoh-navy hover:bg-slate-100 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Main Website</span>
            </Link>
          </div>

          {/* Share & Form Action Buttons */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleCopyLink}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
              title="Copy direct link to this page"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                  <span className="text-emerald-800">Link Copied</span>
                </>
              ) : (
                <span>Copy Link</span>
              )}
            </button>

            <button
              type="button"
              onClick={handleShareWhatsApp}
              aria-label="Share on WhatsApp"
              className="inline-flex items-center gap-1.5 p-2 sm:px-3.5 sm:py-2 rounded-full text-xs font-bold text-emerald-900 bg-emerald-100 hover:bg-emerald-200 border border-emerald-300 transition-colors cursor-pointer"
              title="Share this form on WhatsApp"
            >
              <Share2 className="w-3.5 h-3.5 text-emerald-800 shrink-0" />
              <span className="hidden sm:inline">Share on WhatsApp</span>
            </button>

            <a
              href={formAnchor}
              className="inline-flex items-center gap-1.5 px-3 py-2 sm:px-5 sm:py-2.5 rounded-full text-[11px] sm:text-sm font-bold text-white bg-ridoh-navy hover:bg-ridoh-navy-light shadow-xs transition-all whitespace-nowrap"
            >
              <FileEdit className="w-3.5 h-3.5 text-emerald-300 hidden sm:inline" />
              <span>{ctaLabel}</span>
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}
