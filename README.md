# 🏢 Trustless Society Portal

A mathematically verifiable, zero-trust housing society maintenance portal designed with a high-performance **Neo-Brutalist** aesthetic. 

This application eliminates human error, friction, and fraud from society collections by removing write access from the "Admin" entirely. Instead, the system relies on an autonomous Postgres engine and cryptographically signed webhooks to verify and record financial transactions.

![SOTA Neo-Brutalist UI](https://img.shields.io/badge/UI-Neo_Brutalism-FFD600?style=for-the-badge&logo=css3&logoColor=black)
![Next.js](https://img.shields.io/badge/Next.js_16-000?style=for-the-badge&logo=next.js&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
![Razorpay](https://img.shields.io/badge/Razorpay-02042B?style=for-the-badge&logo=razorpay&logoColor=3395FF)

## ✨ Core Features

### 🛡️ Zero-Trust Architecture
* **Admin Observer Mode**: Admins are strictly read-only observers. They cannot manually click "Mark as Paid", edit amounts, or delete records.
* **Immutable Audit Ledger**: Every mutation to the `invoices` table is hard-logged into an append-only `audit_logs` table via a Postgres DB Trigger (`log_financial_changes`).
* **Cryptographic Vault Tokens**: Upon successful payment, the DB autonomously generates a cryptographic hash. This hash is embedded into a QR code on the Resident's PDF Receipt for mathematically irrefutable proof of payment.

### 💰 Autonomous Financial Engine
* **Idempotent Webhooks**: When Razorpay settles a payment, a webhook hits `/api/webhooks/razorpay`, verifies the `X-Razorpay-Signature`, and updates the database using an `INSERT ... ON CONFLICT DO NOTHING` lock to prevent double-charging.
* **Cron-Driven Late Fees**: A `pg_cron` routine triggers exactly at 00:01 IST daily to sweep the database and apply a flat ₹500 late fee to any invoice that has crossed its due date.

### 🔒 Offline "Cash" Handshake
Since Admins cannot manually log cash payments, collecting physical cash requires a **Secure OTP Handshake**:
1. Admin targets a pending invoice and triggers the handshake.
2. An Edge Function dispatches a secure 6-digit PIN to the Resident's registered phone number.
3. The Admin must retrieve this PIN from the resident in real-time.
4. If verified, the system approves the cash settlement and logs the transaction.

### 🎨 Neo-Brutalist UI/UX
The entire dashboard layout is driven by a bespoke set of Neo-Brutalist Tailwind constants, featuring:
* Heavy `#000000` hard-shadow drops (`shadow-[6px_6px_0px_0px_#000]`).
* Thick `border-[3px]` outlines and dashed internal grids.
* SOTA contrast blocking utilizing `#FFD600`, `#a3e635`, `#c084fc`, and `#f87171`.

---

## 🛠️ Technology Stack
* **Frontend**: Next.js 16 (App Router), React, Tailwind CSS, Lucide Icons.
* **Backend State**: Supabase (PostgreSQL 15), Supabase SSR Auth.
* **Financial Layer**: Razorpay REST API.
* **Document Generation**: `jspdf`, `qrcode.react`, `xlsx`.

---

## 🚀 Deployment Guide (Netlify)

This project is pre-configured with a `netlify.toml` file to ensure the Next.js runtime is perfectly intercepted by Netlify's caching engine.

### Prerequisites
You need a Supabase project and a Razorpay Test/Live account.

### Step 1: Environment Variables
Do **NOT** upload your `.env.local` to GitHub. Instead, manually add the following variables into the Netlify Dashboard under **Site configuration > Environment variables**:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://[YOUR-ID].supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

RAZORPAY_KEY_ID=rzp_test_...
RAZORPAY_KEY_SECRET=your_razorpay_secret
RAZORPAY_WEBHOOK_SECRET=your_secure_webhook_string

NEXT_PUBLIC_APP_URL=https://your-live-netlify-url.netlify.app

# Optional (If testing the Edge Function for SMS)
MSG91_API_KEY=your_msg91_key
```

### Step 2: Database Initialization
Open your Supabase SQL Editor and run the contents of `/supabase/supabase-init.sql`. This single file will construct:
1. All core tables (`flats`, `invoices`, `transactions`, `expenses`, `audit_logs`).
2. All Row Level Security (RLS) policies.
3. The Postgres Functions & Triggers.
4. The `pg_cron` job mapping.

### Step 3: Webhook Configuration
In your Razorpay Dashboard, go to **Account Settings > Webhooks > Add New Webhook**:
* **URL**: `https://your-live-netlify-url.netlify.app/api/webhooks/razorpay`
* **Secret**: The exact string you set for `RAZORPAY_WEBHOOK_SECRET`
* **Active Events**: Check `payment.captured`

---

## 💻 Local Development

If you are pulling this repository down to run locally:

1. Install dependencies:
   ```bash
   npm install
   ```
2. Populate `.env.local` in the root directory.
3. Run the development server:
   ```bash
   npm run dev
   ```
*(Note: To test Razorpay payments locally, you must use a tool like `ngrok` or the Razorpay CLI to expose your `localhost:3000` so Razorpay can send the success webhook).*

---
*Built securely for the modern web.*
