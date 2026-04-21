-- =====================================================================
-- TRUSTLESS SOCIETY MAINTENANCE PORTAL
-- Supabase Initialization SQL
-- Run this entire script in the Supabase SQL Editor (Dashboard)
-- =====================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_cron";
CREATE EXTENSION IF NOT EXISTS "pg_net";

-- =====================================================================
-- 1. CORE TABLES
-- =====================================================================

-- Flats table: represents each apartment unit
CREATE TABLE IF NOT EXISTS public.flats (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  flat_number TEXT NOT NULL UNIQUE,
  owner_id    UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  owner_name  TEXT NOT NULL,
  phone       TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Invoices table: one record per flat per billing cycle
CREATE TABLE IF NOT EXISTS public.invoices (
  id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  flat_id                 UUID NOT NULL REFERENCES public.flats(id) ON DELETE CASCADE,
  month                   INT NOT NULL CHECK (month BETWEEN 1 AND 12),
  year                    INT NOT NULL,
  base_amount             NUMERIC(10, 2) NOT NULL DEFAULT 2000,
  penalty_amount          NUMERIC(10, 2) NOT NULL DEFAULT 0,
  status                  TEXT NOT NULL DEFAULT 'Pending'
                          CHECK (status IN ('Pending','Paid','Overdue','Pending_Cash_Approval')),
  due_date                DATE NOT NULL,
  late_fee_applied_month  TEXT, -- e.g. '2026-04' to ensure idempotency
  created_at              TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(flat_id, month, year)
);

-- Transactions table: immutable payment records
-- razorpay_payment_id has UNIQUE constraint for webhook idempotency
CREATE TABLE IF NOT EXISTS public.transactions (
  id                   UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_id           UUID NOT NULL REFERENCES public.invoices(id) ON DELETE RESTRICT,
  razorpay_order_id    TEXT,
  razorpay_payment_id  TEXT UNIQUE, -- UNIQUE = DB-level idempotency guard
  timestamp            TIMESTAMPTZ DEFAULT NOW(),
  method               TEXT NOT NULL CHECK (method IN ('Razorpay','Cash')),
  receipt_token        UUID DEFAULT uuid_generate_v4() UNIQUE NOT NULL,
  amount               NUMERIC(10, 2) NOT NULL
);

-- Expenses table: vendor bills for the Transparency Board
CREATE TABLE IF NOT EXISTS public.expenses (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  admin_id      UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  category      TEXT NOT NULL, -- e.g. 'Electricity', 'Plumbing', 'Security'
  amount        NUMERIC(10, 2) NOT NULL,
  description   TEXT,
  bill_file_url TEXT, -- Supabase Storage URL
  timestamp     TIMESTAMPTZ DEFAULT NOW()
);

-- Audit logs: append-only, no delete/update rights for anyone
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  actor_id    UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action      TEXT NOT NULL,
  target_table TEXT,
  target_id   UUID,
  old_data    JSONB,
  new_data    JSONB,
  timestamp   TIMESTAMPTZ DEFAULT NOW()
);

-- OTP cache table for Cash payment handshake (10-minute expiry enforced in code)
CREATE TABLE IF NOT EXISTS public.cash_otp_cache (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_id  UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  admin_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  otp_hash    TEXT NOT NULL, -- Hashed OTP (SHA-256), never store raw OTP
  expires_at  TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '10 minutes'),
  used        BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================================
-- 2. ROW LEVEL SECURITY (RLS)
-- =====================================================================

ALTER TABLE public.flats        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cash_otp_cache ENABLE ROW LEVEL SECURITY;

-- Helper function: get current user's role (stored in user metadata)
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS TEXT AS $$
  SELECT COALESCE(
    (auth.jwt() -> 'user_metadata' ->> 'role'),
    'resident'
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- FLATS --
-- Residents can only view their own flat
CREATE POLICY "residents_view_own_flat" ON public.flats
  FOR SELECT USING (owner_id = auth.uid());

-- Admins can view all flats (read-only)
CREATE POLICY "admins_view_all_flats" ON public.flats
  FOR SELECT USING (get_user_role() = 'admin');

-- Only service_role can insert/update/delete (no policy = blocked for anon/user)

-- INVOICES --
CREATE POLICY "residents_view_own_invoices" ON public.invoices
  FOR SELECT USING (
    flat_id IN (SELECT id FROM public.flats WHERE owner_id = auth.uid())
  );

CREATE POLICY "admins_view_all_invoices" ON public.invoices
  FOR SELECT USING (get_user_role() = 'admin');

-- TRANSACTIONS --
CREATE POLICY "residents_view_own_transactions" ON public.transactions
  FOR SELECT USING (
    invoice_id IN (
      SELECT i.id FROM public.invoices i
      JOIN public.flats f ON f.id = i.flat_id
      WHERE f.owner_id = auth.uid()
    )
  );

CREATE POLICY "admins_view_all_transactions" ON public.transactions
  FOR SELECT USING (get_user_role() = 'admin');

-- EXPENSES (all authenticated users can view for transparency) --
CREATE POLICY "all_authenticated_view_expenses" ON public.expenses
  FOR SELECT USING (auth.uid() IS NOT NULL);

-- AUDIT LOGS (admins only, read-only) --
CREATE POLICY "admins_view_audit_logs" ON public.audit_logs
  FOR SELECT USING (get_user_role() = 'admin');

-- =====================================================================
-- 3. AUDIT TRIGGER (Append-only integrity log)
-- =====================================================================

CREATE OR REPLACE FUNCTION public.log_financial_changes()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.audit_logs (actor_id, action, target_table, target_id, old_data, new_data)
  VALUES (
    auth.uid(),
    TG_OP,
    TG_TABLE_NAME,
    COALESCE(NEW.id, OLD.id),
    CASE WHEN TG_OP = 'DELETE' OR TG_OP = 'UPDATE' THEN row_to_json(OLD)::jsonb ELSE NULL END,
    CASE WHEN TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN row_to_json(NEW)::jsonb ELSE NULL END
  );
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Attach trigger to invoices
CREATE OR REPLACE TRIGGER audit_invoices
  AFTER INSERT OR UPDATE OR DELETE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.log_financial_changes();

-- Attach trigger to transactions
CREATE OR REPLACE TRIGGER audit_transactions
  AFTER INSERT OR UPDATE OR DELETE ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.log_financial_changes();

-- =====================================================================
-- 4. OVERDUE NOTIFICATION TRIGGER (fires Supabase Edge Function via pg_net)
-- =====================================================================

CREATE OR REPLACE FUNCTION public.notify_overdue_invoice()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'Overdue' AND OLD.status != 'Overdue' THEN
    PERFORM net.http_post(
      url := current_setting('app.edge_function_url', true) || '/sms-notification',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || current_setting('app.service_role_key', true)
      ),
      body := jsonb_build_object('invoice_id', NEW.id, 'flat_id', NEW.flat_id)
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER overdue_sms_trigger
  AFTER UPDATE OF status ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.notify_overdue_invoice();

-- =====================================================================
-- 5. pg_cron: LATE FEE ENGINE
-- Runs at 18:31 UTC = 00:01 IST every day
-- Idempotent: late_fee_applied_month prevents double-charging
-- Timezone-safe: explicit AT TIME ZONE 'Asia/Kolkata' cast
-- =====================================================================

SELECT cron.schedule(
  'apply-late-fees-daily',      -- job name
  '31 18 * * *',               -- 18:31 UTC = 00:01 IST
  $$
    UPDATE public.invoices
    SET
      penalty_amount = 500,
      status = 'Overdue',
      late_fee_applied_month = TO_CHAR(
        (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata'),
        'YYYY-MM'
      )
    WHERE
      status = 'Pending'
      AND (due_date AT TIME ZONE 'Asia/Kolkata') < (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata')
      AND late_fee_applied_month IS DISTINCT FROM TO_CHAR(
        (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata'),
        'YYYY-MM'
      );
  $$
);

-- =====================================================================
-- 6. SAMPLE DATA (Optional - for local testing)
-- Comment out before production deployment
-- =====================================================================

-- Insert a test admin user's flat entry (replace UUID with real auth.users id)
-- INSERT INTO public.flats (flat_number, owner_name, phone)
-- VALUES ('A-101', 'Rajesh Kumar', '+919876543210');
