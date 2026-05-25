'use server';

import { createClient, createServiceClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import crypto from 'crypto';
import Razorpay from 'razorpay';

// ─────────────────────────────────────────────
// AUTH ACTIONS
// ─────────────────────────────────────────────

export async function loginAction(formData: FormData) {
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: error.message };

  const role = data.user?.user_metadata?.role ?? 'resident';
  redirect(role === 'admin' ? '/admin' : '/resident');
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/login');
}

// ─────────────────────────────────────────────
// RAZORPAY ORDER CREATION (Server Action)
// ─────────────────────────────────────────────

export async function createRazorpayOrder(invoiceId: string) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) return { error: 'Unauthorized' };

  // Fetch the invoice — RLS ensures resident can only see their own
  const { data: invoice, error: invError } = await supabase
    .from('invoices')
    .select('*, flats(*)')
    .eq('id', invoiceId)
    .single();

  if (invError || !invoice) return { error: 'Invoice not found' };
  if (invoice.status === 'Paid') return { error: 'Invoice already paid' };

  const totalAmount = invoice.base_amount + invoice.penalty_amount;

  const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID!,
    key_secret: process.env.RAZORPAY_KEY_SECRET!,
  });

  const order = await razorpay.orders.create({
    amount: Math.round(totalAmount * 100), // in paise
    currency: 'INR',
    receipt: invoiceId,
    notes: {
      invoice_id: invoiceId,
      flat_number: invoice.flats?.flat_number ?? '',
    },
  });

  return {
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    invoiceId,
    keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
  };
}

// ─────────────────────────────────────────────
// CASH OTP FLOW (Server Actions)
// ─────────────────────────────────────────────

export async function generateCashOtp(invoiceId: string, residentPhone: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.user_metadata?.role !== 'admin') return { error: 'Unauthorized' };

  // Generate 6-digit OTP
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const otpHash = crypto.createHash('sha256').update(otp).digest('hex');

  const serviceClient = createServiceClient();

  // Delete any existing unused OTP for this invoice
  await serviceClient.from('cash_otp_cache').delete().eq('invoice_id', invoiceId).eq('used', false);

  // Set invoice to Pending_Cash_Approval
  await serviceClient.from('invoices').update({ status: 'Pending_Cash_Approval' }).eq('id', invoiceId);

  // Store hashed OTP (10 min expiry handled by expires_at column default)
  const { error } = await serviceClient.from('cash_otp_cache').insert({
    invoice_id: invoiceId,
    admin_id: user.id,
    otp_hash: otpHash,
  });

  if (error) return { error: 'Failed to generate OTP' };

  // MOCK SMS — replace with real MSG91 API call
  console.log(`[SMS MOCK] Sending OTP ${otp} to ${residentPhone}`);
  console.log(`[SMS MOCK] Message: "Dear Resident, your cash payment OTP is ${otp}. Valid for 10 minutes. Share ONLY with your society admin."`);

  return { success: true, message: `OTP sent to resident's phone (${residentPhone})` };
}

export async function verifyCashOtp(invoiceId: string, enteredOtp: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.user_metadata?.role !== 'admin') return { error: 'Unauthorized' };

  const serviceClient = createServiceClient();

  // Fetch valid OTP record
  const { data: otpRecord, error } = await serviceClient
    .from('cash_otp_cache')
    .select('*')
    .eq('invoice_id', invoiceId)
    .eq('used', false)
    .gt('expires_at', new Date().toISOString())
    .single();

  if (error || !otpRecord) return { error: 'OTP expired or not found. Please regenerate.' };

  const enteredHash = crypto.createHash('sha256').update(enteredOtp.trim()).digest('hex');
  if (enteredHash !== otpRecord.otp_hash) return { error: 'Invalid OTP. Please try again.' };

  // Mark OTP as used
  await serviceClient.from('cash_otp_cache').update({ used: true }).eq('id', otpRecord.id);

  // Fetch invoice to get total amount
  const { data: invoice } = await serviceClient
    .from('invoices')
    .select('base_amount, penalty_amount')
    .eq('id', invoiceId)
    .single();

  const totalAmount = (invoice?.base_amount ?? 0) + (invoice?.penalty_amount ?? 0);

  // Mark invoice as Paid and insert transaction using service_role
  const { error: updateError } = await serviceClient
    .from('invoices')
    .update({ status: 'Paid' })
    .eq('id', invoiceId);

  if (updateError) return { error: 'Failed to update invoice status' };

  await serviceClient.from('transactions').insert({
    invoice_id: invoiceId,
    method: 'Cash',
    amount: totalAmount,
  });

  revalidatePath('/admin');
  return { success: true };
}

// ─────────────────────────────────────────────
// EXPENSE UPLOAD (Admin only)
// ─────────────────────────────────────────────

export async function addExpense(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.user_metadata?.role !== 'admin') return { error: 'Unauthorized' };

  const category = formData.get('category') as string;
  const amount = parseFloat(formData.get('amount') as string);
  const description = formData.get('description') as string;
  const file = formData.get('bill') as File | null;

  let bill_file_url: string | null = null;

  if (file && file.size > 0) {
    const fileName = `${Date.now()}-${file.name}`;
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('bills')
      .upload(fileName, file, { contentType: file.type });

    if (!uploadError && uploadData) {
      const { data: urlData } = supabase.storage.from('bills').getPublicUrl(uploadData.path);
      bill_file_url = urlData.publicUrl;
    }
  }

  const serviceClient = createServiceClient();
  const { error } = await serviceClient.from('expenses').insert({
    admin_id: user.id,
    category,
    amount,
    description,
    bill_file_url,
  });

  if (error) return { error: 'Failed to save expense' };

  revalidatePath('/admin');
  return { success: true };
}
