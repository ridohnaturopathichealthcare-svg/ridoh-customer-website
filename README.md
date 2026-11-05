# RIDOH Customer Website & Enquiry System

An independent, professional, responsive customer-facing website and registration intake system for **RIDOH Naturopathic Healthcare Ltd.**

## Architecture & Stack

- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS with custom RIDOH healthcare branding palette
- **Icons:** Lucide React
- **Integration:** Google Sheets API v4 (`googleapis` JWT) and fallback Webhook support
- **Hosting Target:** Netlify / Vercel (Independent preview URL, keeping existing official website untouched)

## Key Features

1. **Official Brand Continuity:** Integrates the authentic RIDOH Naturopathy crest, official color palette (deep navy blue, medicinal forest green, warm crimson accent), typography, and verified contact details from `https://ridohhealthcare.com.ng/`.
2. **Complete Content Coverage:**
   - Hero with clear call-to-actions
   - About RIDOH (10-year natural medicine history)
   - Core Services (Holistic Consultations, Custom Herbal Remedies, Personalized Nutrition, Natural Stress Reduction & Detox)
   - Structured Care Programmes (Neuro Recovery Package 3-phase overview, Premium Treatment Plan)
   - Vital Kits Formulation Showcase (Vital Tonic, Vital Liquid, Vital Capsule, T.form)
   - Why Choose RIDOH & Verified Testimonials
   - Interactive FAQ Accordion
   - Complete 11-field Customer Registration & Enquiry Form
   - Direct Contact Section (Lagos clinic address, telephone lines, WhatsApp quick link)
   - Legal Medical Disclaimer & Privacy Protection Footer
3. **Secure Server-Side Form Handling:**
   - Server-side input validation
   - Unique reference ID generation (`RID-REG-YYYYMMDD-XXXX`)
   - Server-side timestamping
   - Deduplication protection window (preventing accidental double-submissions)
   - Anti-spam honeypot trap
   - Service account keys protected on server (never exposed to client browser)
   - Honest error handling (distinguishes network errors, validation failures, and missing Google credentials without fake success indicators)

## Google Spreadsheet Structure

When configured, submissions append a new row to the designated sheet tab (default: `Enquiries`):

| Column Index | Field Name | Description |
|---|---|---|
| A | Registration Reference | e.g. `RID-REG-20261105-4819` |
| B | Submitted At | ISO 8601 UTC timestamp |
| C | Lagos Local Time | Formatted date/time (WAT) |
| D | Full Name | Customer's full name |
| E | Phone | Primary telephone number |
| F | WhatsApp | WhatsApp number (if provided) |
| G | Email | Customer email (if provided) |
| H | Location | City, state or region |
| I | Customer Type | New Customer or Existing Customer |
| J | Interest | Selected programme or service |
| K | Enquiry Type | Nature of customer inquiry |
| L | Preferred Contact | WhatsApp, Phone Call, or Email |
| M | Referral Source | Social media, referral, search, etc. |
| N | Consent | Privacy consent acknowledgement |

## Local Development & Build

```bash
# Run development server
npm run dev

# Run production build
npm run build
```
