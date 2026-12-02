"use client";

import React, { useState } from "react";
import { ChevronDown, HelpCircle } from "lucide-react";

export default function FaqSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const faqs = [
    {
      q: "What is naturopathy?",
      a: "Naturopathy is an evidence-informed system of healthcare that emphasizes natural therapies, botanical remedies, therapeutic nutrition, and lifestyle improvements to support and stimulate the body’s innate capacity for self-healing.",
    },
    {
      q: "How does a naturopath differ from a traditional medical doctor?",
      a: "Naturopathic practitioners focus on whole-person preventive care, identifying root constitutional causes, and non-invasive herbal/nutritional interventions. Conventional doctors often concentrate on acute diagnosis, pharmaceutical medications, and surgical procedures. At RIDOH, we respect conventional medicine and encourage collaborative care.",
    },
    {
      q: "Can I see a naturopath for complex or developmental health concerns?",
      a: "Yes. Naturopathic medicine provides valuable whole-body support for a wide range of concerns, including childhood developmental delays, digestive imbalances, metabolic fatigue, and chronic health challenges. An initial consultation will evaluate whether our programmes are a suitable match for your situation.",
    },
    {
      q: "Is naturopathic treatment safe for children and adults?",
      a: "Yes. When administered by experienced, trained naturopathic practitioners, natural therapies and herbal compounds are safe and gentle. Our formulas contain no synthetic toxins or harsh chemicals and are carefully dosed according to individual constitution, weight, and tolerance.",
    },
    {
      q: "How long before I see noticeable results from a treatment plan?",
      a: "Every individual's body responds at its own pace. Many clients report positive shifts in digestion, sleep patterns, and energy within the first few weeks, while deeper restorative outcomes develop progressively across our structured 3-month phases.",
    },
    {
      q: "How do I get started with RIDOH?",
      a: "Simply fill out the registration and enquiry form below with your contact details and area of interest. Our care coordination team will reach out directly through your preferred contact method (Phone, WhatsApp, or Email) to schedule your consultation.",
    },
  ];

  return (
    <section id="faq" className="py-20 bg-white">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center space-y-3 mb-16">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-800 bg-emerald-100/60 px-3.5 py-1 rounded-full">
            Frequently Asked Questions
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-ridoh-navy tracking-tight">
            Your Questions Answered
          </h2>
          <p className="text-base text-slate-600 leading-relaxed max-w-2xl mx-auto">
            Clear, honest answers about our natural medicine philosophy, safety, and consultation process.
          </p>
        </div>

        {/* Accordion */}
        <div className="space-y-4">
          {faqs.map((faq, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={idx}
                className="border border-slate-200 rounded-2xl overflow-hidden transition-all bg-[#fafcfa]"
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between p-5 text-left text-base sm:text-lg font-bold text-ridoh-navy hover:text-emerald-800 transition-colors focus:outline-none"
                  aria-expanded={isOpen}
                >
                  <span className="flex items-center gap-3">
                    <HelpCircle className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                    <span>{faq.q}</span>
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-slate-400 transition-transform duration-200 flex-shrink-0 ml-2 ${
                      isOpen ? "transform rotate-180 text-emerald-700" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 pt-1 text-sm text-slate-600 leading-relaxed border-t border-slate-100 bg-white">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Still have questions */}
        <div className="mt-12 text-center p-6 rounded-2xl bg-slate-50 border border-slate-200/80">
          <h4 className="text-base font-bold text-ridoh-navy">
            Have a specific health question not answered here?
          </h4>
          <p className="text-xs text-slate-600 mt-1">
            Our team is available by phone or WhatsApp to assist you directly.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 mt-4 text-xs font-semibold">
            <a href="tel:+2347082421144" className="text-emerald-800 hover:underline">
              Call/WhatsApp: +234 708 242 1144
            </a>
            <span className="text-slate-300">•</span>
            <a href="https://wa.me/2347082421144" target="_blank" rel="noopener noreferrer" className="text-emerald-800 hover:underline">
              WhatsApp Support
            </a>
          </div>
        </div>

      </div>
    </section>
  );
}
