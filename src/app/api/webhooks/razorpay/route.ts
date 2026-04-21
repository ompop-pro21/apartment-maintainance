import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  return NextResponse.json({ status: 'ok' });
}

export async function POST(request: NextRequest) {
  const crypto = await import('crypto');

  const rawBody = await request.text();
  const signature = request.headers.get('x-razorpay-signature');

  if (!signature) {
    return NextResponse.json({ error: 'Missing signature' }, { status: 400 });
  }

  // ── SECURITY: Verify webhook authenticity ──
  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET!)
    .update(rawBody)
    .digest('hex');

  if (expectedSignature !== signature) {
    console.error('[Webhook] Signature mismatch — possible spoofed request');
    return NextResponse.json({ error: 'Invalid signature' }, { status: 403 });
  }

  const event = JSON.parse(rawBody);

  if (event.event !== 'payment.captured') {
    // Acknowledge non-handled events
    return NextResponse.json({ received: true });
  }

  const payment = event.payload.payment.entity;
  const razorpayPaymentId: string = payment.id;
  const razorpayOrderId: string = payment.order_id;
  const amountInPaise: number = payment.amount;
  const invoiceId: string = payment.notes?.invoice_id;

  if (!invoiceId) {
    console.error('[Webhook] Missing invoice_id in payment notes');
    return NextResponse.json({ error: 'Missing invoice_id' }, { status: 400 });
  }

  // Import service client directly (no cookies needed in webhook)
  const { createClient: createSupabaseClient } = await import('@supabase/supabase-js');
  const serviceClient = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  // ── IDEMPOTENCY: Check if this payment was already processed ──
  const { data: existingTxn } = await serviceClient
    .from('transactions')
    .select('id')
    .eq('razorpay_payment_id', razorpayPaymentId)
    .maybeSingle();

  if (existingTxn) {
    console.log(`[Webhook] Duplicate event for payment ${razorpayPaymentId} — skipping`);
    return NextResponse.json({ received: true }); // Acknowledge to stop retries
  }

  // ── STATE MUTATION: Update invoice and create transaction ──
  const { error: updateError } = await serviceClient
    .from('invoices')
    .update({ status: 'Paid' })
    .eq('id', invoiceId)
    .in('status', ['Pending', 'Overdue']); // Safety: don't overwrite already-Paid

  if (updateError) {
    console.error('[Webhook] Invoice update failed:', updateError);
    return NextResponse.json({ error: 'DB update failed' }, { status: 500 });
  }

  const { error: txnError } = await serviceClient.from('transactions').insert({
    invoice_id: invoiceId,
    razorpay_order_id: razorpayOrderId,
    razorpay_payment_id: razorpayPaymentId,
    method: 'Razorpay',
    amount: amountInPaise / 100,
  });

  if (txnError) {
    console.error('[Webhook] Transaction insert failed:', txnError);
    // Don't return 500 — invoice already marked Paid. Log and return 200.
  }

  console.log(`[Webhook] Payment ${razorpayPaymentId} processed for invoice ${invoiceId}`);
  return NextResponse.json({ received: true });
}
