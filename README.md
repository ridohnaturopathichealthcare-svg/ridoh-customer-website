# RIDOH Customer Website & Clinical CRM

An independent, responsive customer-facing healthcare website, multi-pathway clinical intake system, and secure Staff Portal for **RIDOH Naturopathic Healthcare Ltd.** (`67 B H St, Ipaja, Lagos State 102213, Nigeria`).

For complete migration instructions (new GitHub account & new Netlify account), database setup, and environment variable documentation, see **[MIGRATION_AND_SETUP_GUIDE.md](./MIGRATION_AND_SETUP_GUIDE.md)**.

---

## Key Pathways & Routes

| Route | Purpose |
| :--- | :--- |
| `/` | Main RIDOH Naturopathic Healthcare website, services, programmes, Vital Kits, interactive 3-Phase Protocol & Therapeutic Diet Guide, and programme directory |
| `/autism-care` | Dedicated **Premium Personalized Autism Care Program** (3 Months) page & 11-section digital clinical intake form (no prices, no upfront payment) |
| `/core-holistic` | Dedicated **Core Holistic Program** (Three-Phase Package) page & 12-section parent & child assessment form (no prices) |
| `/enquiry` | Dedicated **Book a Consultation with the Doctor** & general product/programme enquiry page |
| `/staff` | Protected **Clinical Staff Portal** for viewing submissions and generating lightweight clinical PDFs on demand |

---

## Quick Start (Any Computer)

```bash
# 1. Install dependencies (Node.js >= 20.0.0)
npm install

# 2. Create local environment file from template
cp .env.example .env.local
# (Set STAFF_INTAKE_TOKEN in .env.local for local /staff login)

# 3. Start local development server
npm run dev

# 4. Run automated verification suites
node tests/verify-autism-intake.js
node tests/verify-enquiry.js

# 5. Build for production
npm run build
```
