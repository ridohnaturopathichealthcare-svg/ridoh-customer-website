import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, Lock, Mail, ArrowLeft, FileText } from "lucide-react";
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
  title: `Privacy Policy | ${OFFICIAL_CLINIC_NAME}`,
  description:
    "How RIDOH Naturopathic Healthcare Center collects, safeguards, and processes consultation and clinical intake information under the Nigeria Data Protection Act (NDPA) and Google API User Data Policy.",
};

export default function PrivacyPolicyPage() {
  const effectiveDate = "December 1, 2026";

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f8f5]">
      <DedicatedPageHeader
        programmeTitle="Privacy Policy & Data Protection"
        shareText="RIDOH Naturopathic Healthcare Center — Privacy Policy:"
        formAnchor="/enquiry"
        ctaLabel="Contact Clinic"
      />

      <main className="flex-grow py-12 sm:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-8">
            {/* Header */}
            <div className="border-b border-slate-200 pb-6 space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Patient Confidentiality &amp; Data Protection Notice</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold text-ridoh-navy tracking-tight">
                Privacy Policy
              </h1>
              <p className="text-xs sm:text-sm text-slate-600">
                <strong>Effective Date:</strong> {effectiveDate} &nbsp;|&nbsp;{" "}
                <strong>Data Controller:</strong> {OFFICIAL_CLINIC_NAME} ({OFFICIAL_CLINIC_LEGAL_NAME})
              </p>
            </div>

            {/* Sections */}
            <div className="space-y-6 text-sm text-slate-700 leading-relaxed">
              <section className="space-y-2">
                <h2 className="text-lg font-extrabold text-ridoh-navy">
                  1. Who We Are &amp; Contact Information
                </h2>
                <p>
                  {OFFICIAL_CLINIC_NAME} (&ldquo;RIDOH&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;, &ldquo;us&rdquo;) is committed to protecting the confidentiality, integrity, and privacy of every patient, parent, guardian, and website visitor, with data handling practices aligned with <strong>Nigeria Data Protection Act (NDPA 2023)</strong> principles (subject to ongoing formal compliance review).
                </p>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm space-y-1">
                  <p className="font-bold text-ridoh-navy">{OFFICIAL_CLINIC_NAME}</p>
                  <p>{OFFICIAL_CLINIC_ADDRESS}</p>
                  <p>
                    <strong>Call / WhatsApp:</strong> {OFFICIAL_CLINIC_PHONE}
                  </p>
                  <p>
                    <strong>Email:</strong>{" "}
                    <a href={`mailto:${OFFICIAL_CLINIC_EMAIL}`} className="text-emerald-800 underline">
                      {OFFICIAL_CLINIC_EMAIL}
                    </a>
                  </p>
                  <p>
                    <strong>Official Website:</strong>{" "}
                    <a href={OFFICIAL_CLINIC_WEBSITE} className="text-emerald-800 underline">
                      {OFFICIAL_CLINIC_WEBSITE}
                    </a>
                  </p>
                </div>
              </section>

              <section className="space-y-2">
                <h2 className="text-lg font-extrabold text-ridoh-navy">
                  2. Information We Collect
                </h2>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    <strong>Consultation &amp; Product Enquiries (<code>/enquiry</code>):</strong> Name, phone/WhatsApp number, verified email address, city/location, enquiry category, preferred consultation format, timeframe, and optional brief notes. Free-text clinical concerns are intentionally excluded from general enquiry spreadsheets (<code>[Omitted — Clinical Privacy Policy]</code>).
                  </li>
                  <li>
                    <strong>Clinical Intake Assessments (<code>/autism-care</code> &amp; <code>/core-holistic</code>):</strong> Parent or guardian contact details, child developmental/nutritional/wellness history, consent signature, and optional supporting diagnostic reports uploaded voluntarily (PDF, JPG, PNG, or DOCX up to 15 MB per file).
                  </li>
                  <li>
                    <strong>Security &amp; Audit Logs:</strong> Submission reference IDs, timestamps, masked/hashed network identifiers for brute-force protection, and email delivery status metadata (<code>PENDING</code>, <code>SENT</code>, or <code>FAILED</code>). Raw IP addresses are never stored alongside clinical records.
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="text-lg font-extrabold text-ridoh-navy">
                  3. How We Store &amp; Protect Clinical Records
                </h2>
                <p>
                  All sensitive clinical intake records and supporting attachments are transmitted over encrypted HTTPS/TLS and stored exclusively in access-controlled Supabase infrastructure:
                </p>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    <strong>Database Isolation:</strong> Structured intake records reside in PostgreSQL with forced Row Level Security (<code>FORCE ROW LEVEL SECURITY</code>) blocking all anonymous or unauthenticated public reads and writes.
                  </li>
                  <li>
                    <strong>Private File Storage:</strong> Supporting clinical uploads reside in a private storage bucket (<code>clinical-attachments</code>) accessible only through authenticated clinical staff sessions using HTTP-only HMAC cookies and short-lived signed tickets.
                  </li>
                  <li>
                    <strong>No Commercial Sale:</strong> We never sell, rent, trade, or disclose patient or customer information to third-party advertisers, data brokers, or unauthorized parties.
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="text-lg font-extrabold text-ridoh-navy flex items-center gap-2">
                  <Mail className="w-5 h-5 text-emerald-700" />
                  <span>4. Google API &amp; Email Notification Privacy (Zero-PII Policy)</span>
                </h2>
                <p>
                  When you submit a form on {OFFICIAL_CLINIC_WEBSITE}, our automated email service sends:
                </p>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>A privacy-safe acknowledgement receipt to the verified email address you provide, containing only your Submission Reference ID, timestamp, and RIDOH clinic contact information.</li>
                  <li>A zero-PII internal alert to authorized RIDOH coordinators containing only the Submission Reference ID, timestamp, and a link to the restricted enquiry spreadsheet or protected Staff Portal.</li>
                </ul>
                <p>
                  <strong>Zero Clinical Data in Email:</strong> Child names, symptoms, medical histories, free-text clinical notes, and uploaded attachments are <strong>never</strong> transmitted in notification emails.
                </p>
                <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-xs sm:text-sm space-y-1.5">
                  <p className="font-bold text-emerald-950">
                    Google API Services User Data Policy &amp; Limited Use Disclosure
                  </p>
                  <p className="text-emerald-900">
                    RIDOH requests only the narrow Gmail send permission (<code>gmail.send</code>) on our official clinic sender account solely to transmit submission confirmations and alerts. We never read, scan, index, retain, share, or use Gmail inbox messages or Google user data for advertising or artificial intelligence training. Our use and transfer of information received from Google APIs strictly adhere to the{" "}
                    <a
                      href="https://developers.google.com/terms/api-services-user-data-policy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline font-semibold"
                    >
                      Google API Services User Data Policy
                    </a>
                    , including the Limited Use requirements.
                  </p>
                </div>
              </section>

              <section className="space-y-2">
                <h2 className="text-lg font-extrabold text-ridoh-navy">
                  5. Data Retention &amp; Your Rights Under NDPA 2023
                </h2>
                <p>
                  Clinical records and enquiry records are retained only as long as necessary to coordinate care, maintain clinical continuity, and meet applicable Nigerian healthcare record obligations. Subject to applicable law, you have the right to:
                </p>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>Request access to or correction of your contact and clinical intake records;</li>
                  <li>Request revocation of active file access tokens or deletion of eligible personal records;</li>
                  <li>Withdraw marketing or follow-up consent at any time without affecting prior lawful processing.</li>
                </ul>
                <p>
                  To exercise any privacy right or ask a question about this policy, contact us at{" "}
                  <strong>{OFFICIAL_CLINIC_PHONE}</strong> or{" "}
                  <a href={`mailto:${OFFICIAL_CLINIC_EMAIL}`} className="text-emerald-800 underline font-medium">
                    {OFFICIAL_CLINIC_EMAIL}
                  </a>
                  .
                </p>
              </section>
            </div>

            {/* Footer Actions */}
            <div className="pt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs font-semibold">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-ridoh-navy hover:text-emerald-700 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Return to Home</span>
              </Link>
              <Link
                href="/terms-of-service"
                className="inline-flex items-center gap-1.5 text-emerald-800 hover:underline"
              >
                <FileText className="w-4 h-4" />
                <span>Read Terms of Service</span>
              </Link>
              <span className="inline-flex items-center gap-1 text-slate-500 font-normal">
                <Lock className="w-3.5 h-3.5 text-emerald-600" />
                <span>Encrypted HTTPS Submission</span>
              </span>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
