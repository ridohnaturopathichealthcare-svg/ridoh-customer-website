# RIDOH Customer Website & Clinical CRM — Complete Setup, Portability & Migration Guide

This document provides complete instructions for running the **RIDOH Naturopathic Healthcare Customer Website & Clinical CRM** on any computer, configuring its database and environment variables, and migrating the project to a **new GitHub account** and a **new Netlify account**.

---

## 1. Complete Feature & File Inventory

### Customer-Facing Pages & Routes
- **`/` (`src/app/page.tsx`)**: Main homepage featuring:
  - Hero section with realistic dimmed naturopathic sanctuary background (`src/components/Hero.tsx`)
  - About RIDOH section (`src/components/AboutSection.tsx`)
  - Core Clinical Services with alternating white & brand-color cards and hover transformations (`src/components/ServicesSection.tsx`)
  - Specialized Care Programmes (`Neuro Recovery Package` + Flagship `Premium Treatment Plan`) and the interactive 4-tab **Ridoh Neuro-Recovery™ Protocol, 12-Formulation Herbal Guide & Brain-Healing Diet Reader** (`src/components/ProgrammesSection.tsx` & `src/components/ClinicalProtocolGuide.tsx`)
  - Vital Kits & Botanical Formulations (`src/components/VitalKitsSection.tsx`)
  - Why Choose RIDOH & Verified Community Voices (`src/components/WhyChooseUs.tsx`)
  - Interactive FAQ Accordion (`src/components/FaqSection.tsx`)
  - Dedicated Registration & Intake Portal Selector (`src/components/ProgramSelector.tsx`)
  - Direct Contact Section (`67 B H St, Ipaja, Lagos State 102213, Nigeria`) (`src/components/ContactSection.tsx`)
  - Legal Healthcare Disclaimer & Navigation Footer (`src/components/Footer.tsx`)
- **`/autism-care` (`src/app/autism-care/page.tsx`)**: Dedicated shareable page for the **Premium Personalized Autism Care Program** (3 Months) with programme pillars, interactive 3-Phase Protocol & Therapeutic Diet Guide, and the 11-section digital clinical intake form (`src/components/AutismIntakeForm.tsx`). Zero prices and no upfront payment steps.
- **`/core-holistic` (`src/app/core-holistic/page.tsx`)**: Dedicated shareable page for the **Core Holistic Program** (Three-Phase Package) with package components, interactive 3-Phase Protocol & Therapeutic Diet Guide, and the 12-section parent & child assessment form (`src/components/AutismIntakeForm.tsx`). Zero prices.
- **`/enquiry` (`src/app/enquiry/page.tsx`)**: Dedicated shareable page for **Book a Consultation with the Doctor** (and secondary product/programme enquiries) with intelligent conditional fields and live request review summary (`src/components/RegistrationForm.tsx`).
- **`/staff` (`src/app/staff/page.tsx`)**: Protected **RIDOH Clinical Staff Portal** with HTTP-only HMAC session authentication, search/filter by name/phone/reference/programme, full clinical record viewer modal, deep-link support (`/staff?ref=RID-AUT-...`), individual on-demand lightweight PDF (& DOCX) downloads, and bulk multi-select downloads.

### Backend API Routes & Core Libraries
- **`POST /api/intake/autism` (`src/app/api/intake/autism/route.ts`)**: Validates 11-section and 12-section clinical intake submissions, scans uploaded attachments for magic-byte signatures and embedded script threats (`src/lib/upload-security.ts`), persists structured clinical records and private attachments (`src/lib/autism-intake-storage.ts` & `src/lib/supabase-storage.ts`), and dispatches privacy-safe Gmail notifications (`src/lib/email-notifications.ts`).
- **`GET / POST /api/intake/staff` (`src/app/api/intake/staff/route.ts`)**: Handles staff login/logout via cryptographic HMAC-SHA256 session cookies (`ridoh_staff_session`), lists all clinical submissions, returns full individual records with short-lived 15-minute HMAC download tickets, and supports parent download token revocation/rotation.
- **`GET /api/intake/download` (`src/app/api/intake/download/route.ts`)**: Verifies staff HMAC tickets (or valid 7-day parent tokens) and generates lightweight A4 clinical summary PDFs (`src/lib/generate-intake-pdf.ts`) or editable Word DOCX files (`src/lib/generate-intake-docx.ts`) **on demand** from the stored structured answers, or streams private uploaded attachments.
- **`POST /api/enquiry` (`src/app/api/enquiry/route.ts`)**: Handles **Book a Consultation with the Doctor** and product enquiry submissions, records them to Google Sheets (`src/lib/google-sheets.ts`), and sends a privacy-safe Gmail notification to RIDOH.

### Database & Verification Suites
- **`supabase/schema.sql`**: Production PostgreSQL schema for `public.clinical_intakes`, `public.clinical_audit_logs`, private storage bucket `clinical-attachments`, and Row-Level Security (RLS).
- **`tests/verify-autism-intake.js`**: 16-test automated production safety, security, document generation, price-removal, conditional form, Supabase, and email notification verification suite.
- **`tests/verify-enquiry.js`**: 6-test automated verification suite for the Doctor Consultation & Enquiry workflow.

---

## 2. Running the Project on Any Computer (Local Setup)

### Prerequisites
- **Node.js**: Version `20.0.0` or higher (recommended: `20.18.0`, specified in `.node-version` and `package.json`).

### Step 1: Install Dependencies
Open a terminal inside the project folder (`website/`) and run:
```bash
npm install
```

### Step 2: Configure Environment Variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```
*(On Windows PowerShell: `Copy-Item .env.example .env.local`)*

Open `.env.local` and set at least `STAFF_INTAKE_TOKEN` (minimum 16 characters) so you can log into `/staff` locally. When running locally (`NODE_ENV !== "production"`), clinical submissions automatically fall back to local disk (`storage/intakes`) if Supabase credentials are not yet configured.

### Step 3: Start the Local Development Server
```bash
npm run dev
```
Open `http://localhost:3000` (or `http://localhost:3001` if port 3000 is in use) in your browser:
- Homepage: `http://localhost:3000`
- Premium Autism Care Intake: `http://localhost:3000/autism-care`
- Core Holistic Assessment: `http://localhost:3000/core-holistic`
- Book a Doctor Consultation: `http://localhost:3000/enquiry`
- Staff Portal: `http://localhost:3000/staff`

### Step 4: Run Automated Tests & Production Build
```bash
# Run the 16-test Clinical CRM verification suite
node tests/verify-autism-intake.js

# Run the 6-test Doctor Consultation & Enquiry verification suite
node tests/verify-enquiry.js

# Build the optimized production application
npm run build
```

---

## 3. Supabase Database & Private Storage Setup

1. Create or open a project in [Supabase](https://supabase.com/dashboard).
2. Go to **SQL Editor** → **New Query**.
3. Copy and paste the entire contents of `supabase/schema.sql` and click **Run**.
   - This creates `public.clinical_intakes`, `public.clinical_audit_logs`, enables Row-Level Security (RLS), and provisions the private `clinical-attachments` Storage bucket (`public = FALSE`).
4. Go to **Project Settings** → **API** and copy:
   - **Project URL** → set as `SUPABASE_URL`
   - **`service_role` secret key** → set as `SUPABASE_SERVICE_ROLE_KEY` (server-only; never prefix with `NEXT_PUBLIC_`).

---

## 4. Migrating to a New GitHub Account / Repository

To connect this project to a new GitHub account while keeping all existing commit history and preserving old remotes:

1. Log into your **new GitHub account** and create a **new empty repository** (do **not** check "Add a README" or ".gitignore").
2. Copy the new repository's HTTPS URL (e.g. `https://github.com/<new-username>/<new-repo-name>.git`).
3. Inside the `website/` folder, add the new GitHub repository as a new remote (for example, `new-origin`) without deleting the existing `origin` or `company` remotes:
   ```bash
   git remote add new-origin https://github.com/<new-username>/<new-repo-name>.git
   ```
4. Stage and commit the latest completed work when you are ready:
   ```bash
   git add -A
   git commit -m "feat(crm): complete customer intake routes, Supabase storage, clinical guide, and UI refinements"
   ```
5. Push the `main` branch (with full commit history) to your new GitHub repository:
   ```bash
   git push -u new-origin main
   ```

---

## 5. Migrating to a New Netlify Account

### Netlify Build & Runtime Settings (Pre-Configured in `netlify.toml`)
When importing the repository from your new GitHub account into your new Netlify account, Netlify will automatically read `netlify.toml` with these exact settings:

| Setting | Value |
| :--- | :--- |
| **Base directory** | *(Leave empty if repository root is `website/`, or set to `website` if pushing parent folder)* |
| **Build command** | `npm run build` |
| **Publish directory** | `.next` |
| **Runtime / Plugin** | `@netlify/plugin-nextjs` (Next.js Runtime v5) |
| **Node.js Version** | `20` (`20.18.0` via `.node-version` and `NODE_VERSION = "20"`) |
| **Functions Bundled Files** | `node_modules/pdfkit/js/data/**/*` and `node_modules/pdfkit/js/standard-fonts/**/*` (required for on-demand PDF generation) |

### Storage Compatibility (Supabase + Netlify Blobs)
- **Supabase Primary Storage**: Once `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are set in Netlify Environment Variables, all new clinical submissions and uploaded files are stored directly in your Supabase Postgres database and private Supabase Storage bucket (`clinical-attachments`) — independent of which Netlify account hosts the site.
- **Netlify Blobs Automatic Support**: `@netlify/blobs` remains installed and configured so that Netlify Blobs works automatically on any Netlify site as a secondary/fallback store.

### Required Environment Variables in Your New Netlify Account
In your new Netlify account, go to **Site configuration** → **Environment variables** and add:

1. **Staff Portal & Site URL (Required)**:
   - `STAFF_INTAKE_TOKEN`: A strong secret token (at least 16–32 characters) used to log into `/staff`.
   - `NEXT_PUBLIC_SITE_URL`: Your new Netlify site URL (e.g. `https://your-new-ridoh-site.netlify.app`).
2. **Supabase Database & Storage (Recommended Primary Clinical Store)**:
   - `SUPABASE_URL`: `https://<your-project-ref>.supabase.co`
   - `SUPABASE_SERVICE_ROLE_KEY`: Your Supabase `service_role` secret key.
   - `SUPABASE_STORAGE_BUCKET`: `clinical-attachments`
3. **Gmail Notifications (Optional but Recommended)**:
   - `RIDOH_NOTIFICATION_EMAIL`: Destination email address for new submission alerts.
   - `GMAIL_NOTIFICATION_WEBHOOK_URL` (or `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`, `GMAIL_SENDER_ADDRESS`, or `RESEND_API_KEY`).
4. **Google Sheets (For `/enquiry` Doctor Consultation & Product Enquiries)**:
   - `GOOGLE_SERVICE_ACCOUNT_EMAIL`
   - `GOOGLE_PRIVATE_KEY`
   - `GOOGLE_SPREADSHEET_ID`
   - `GOOGLE_SHEET_NAME` (default: `Enquiries`)
