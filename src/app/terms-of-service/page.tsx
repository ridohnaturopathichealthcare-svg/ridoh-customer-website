import type { Metadata } from "next";
import Link from "next/link";
import { FileText, AlertTriangle, ArrowLeft, ShieldCheck } from "lucide-react";
import DedicatedPageHeader from "@/components/DedicatedPageHeader";
import Footer from "@/components/Footer";
import {
  OFFICIAL_CLINIC_NAME,
  OFFICIAL_CLINIC_LEGAL_NAME,
  OFFICIAL_CLINIC_ADDRESS,
  OFFICIAL_CLINIC_PHONE,
  OFFICIAL_CLINIC_WEBSITE,
  OFFICIAL_CLINIC_EMAIL,
} from "@/lib/clinic-info";

export const metadata: Metadata = {
  title: `Terms of Service | ${OFFICIAL_CLINIC_NAME}`,
  description:
    "Terms and conditions governing use of RIDOH Naturopathic Healthcare Center digital consultations, intake portals, and informational content.",
};

export default function TermsOfServicePage() {
  const effectiveDate = "December 1, 2026";

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f8f5]">
      <DedicatedPageHeader
        programmeTitle="Terms of Service & Clinical Notice"
        shareText="RIDOH Naturopathic Healthcare Center — Terms of Service:"
        formAnchor="/enquiry"
        ctaLabel="Contact Clinic"
      />

      <main className="flex-grow py-12 sm:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-8">
            {/* Header */}
            <div className="border-b border-slate-200 pb-6 space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-ridoh-navy text-xs font-bold uppercase tracking-wider">
                <FileText className="w-3.5 h-3.5 text-emerald-700" />
                <span>Website Terms &amp; Conditions</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold text-ridoh-navy tracking-tight">
                Terms of Service
              </h1>
              <p className="text-xs sm:text-sm text-slate-600">
                <strong>Effective Date:</strong> {effectiveDate} &nbsp;|&nbsp;{" "}
                <strong>Clinic Operator:</strong> {OFFICIAL_CLINIC_NAME} ({OFFICIAL_CLINIC_LEGAL_NAME})
              </p>
            </div>

            <div className="space-y-6 text-sm text-slate-700 leading-relaxed">
              <section className="space-y-2">
                <h2 className="text-lg font-extrabold text-ridoh-navy">
                  1. Acceptance of Terms
                </h2>
                <p>
                  By accessing {OFFICIAL_CLINIC_WEBSITE} or submitting any consultation request, enquiry, or digital clinical assessment form operated by {OFFICIAL_CLINIC_NAME}, you agree to be bound by these Terms of Service and our{" "}
                  <Link href="/privacy-policy" className="text-emerald-800 underline font-medium">
                    Privacy Policy
                  </Link>
                  .
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-lg font-extrabold text-ridoh-navy flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-600" />
                  <span>2. Healthcare Disclaimer &amp; Urgent Care Notice</span>
                </h2>
                <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 text-amber-950 space-y-2 text-xs sm:text-sm">
                  <p>
                    Information published on this website is provided strictly for educational, informational, and holistic wellness support purposes. Naturopathic consultations, nutritional protocols, and herbal Vital Kits formulations are not a substitute for emergency hospital care, formal medical diagnosis, or prescribed clinical management by a licensed medical physician.
                  </p>
                  <p>
                    {OFFICIAL_CLINIC_NAME} does <strong>not</strong> claim to cure autism, ADHD, speech delays, or neurological conditions. Never disregard professional medical advice or stop prescribed medications without consulting the prescribing physician. In any emergency (seizure, sudden regression, breathing difficulty, or acute hydration crisis), seek immediate emergency medical attention.
                  </p>
                </div>
              </section>

              <section className="space-y-2">
                <h2 className="text-lg font-extrabold text-ridoh-navy">
                  3. Accuracy of Submissions &amp; Guardian Authority
                </h2>
                <p>
                  When submitting a form, you confirm that all contact details (including a valid email address and phone number) and clinical history are accurate to the best of your knowledge. Where a submission concerns a minor or dependent child, you represent that you are the child&apos;s parent or lawful guardian authorized to provide health information and consent to follow-up coordination.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-lg font-extrabold text-ridoh-navy">
                  4. Consultations, Assessments &amp; Scope Confirmation
                </h2>
                <p>
                  Submitting an enquiry or intake form does not establish an automated treatment guarantee or bind a scheduled fee online. Our clinical coordination team reviews suitability, allergies, and medical history directly with you and confirms appointment schedules, programme scope, and applicable fees in writing prior to formal enrollment.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-lg font-extrabold text-ridoh-navy">
                  5. Acceptable Use &amp; Security of Staff Portals
                </h2>
                <p>
                  You agree not to upload malicious files, attempt automated scraping or spam submissions, probe authentication endpoints, or seek unauthorized access to protected clinical portals (<code>/staff</code>). All access to protected records is monitored and logged under applicable law.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-lg font-extrabold text-ridoh-navy">
                  6. Intellectual Property &amp; Governing Law
                </h2>
                <p>
                  All clinical guides, brand marks, formulations descriptions, and site content belong to {OFFICIAL_CLINIC_LEGAL_NAME} and may not be reproduced commercially without prior written consent. These Terms are governed by the laws of the Federal Republic of Nigeria (Lagos State).
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-lg font-extrabold text-ridoh-navy">
                  7. Contact Us
                </h2>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm space-y-1">
                  <p className="font-bold text-ridoh-navy">{OFFICIAL_CLINIC_NAME}</p>
                  <p>{OFFICIAL_CLINIC_ADDRESS}</p>
                  <p>Call / WhatsApp: {OFFICIAL_CLINIC_PHONE}</p>
                  <p>Email: {OFFICIAL_CLINIC_EMAIL}</p>
                  <p>Website: {OFFICIAL_CLINIC_WEBSITE}</p>
                </div>
              </section>
            </div>

            <div className="pt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs font-semibold">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-ridoh-navy hover:text-emerald-700 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Return to Home</span>
              </Link>
              <Link
                href="/privacy-policy"
                className="inline-flex items-center gap-1.5 text-emerald-800 hover:underline"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Read Privacy Policy</span>
              </Link>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
