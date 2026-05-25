// Supabase Edge Function — SMS Notification
// Deploy via: supabase functions deploy sms-notification
// Triggered by pg_net HTTP POST when invoice turns Overdue

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const { invoice_id, flat_id } = await req.json();

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Fetch flat details
    const { data: flat } = await supabase
      .from('flats')
      .select('*')
      .eq('id', flat_id)
      .single();

    const { data: invoice } = await supabase
      .from('invoices')
      .select('*')
      .eq('id', invoice_id)
      .single();

    if (!flat || !invoice) {
      return new Response(JSON.stringify({ error: 'Flat or invoice not found' }), { status: 404 });
    }

    const monthName = new Date(2000, invoice.month - 1, 1).toLocaleString('en-IN', { month: 'long' });
    const portalUrl = `${Deno.env.get('NEXT_PUBLIC_APP_URL')}/resident`;

    const smsBody = `Dear ${flat.owner_name}, your maintenance for ${monthName} ${invoice.year} is OVERDUE. A late fee of ₹${invoice.penalty_amount} has been applied. Total due: ₹${invoice.base_amount + invoice.penalty_amount}. Pay now: ${portalUrl} -Society Management`;

    // ── MSG91 Integration ──
    const msg91Key = Deno.env.get('MSG91_API_KEY');
    const msg91Sender = Deno.env.get('MSG91_SENDER_ID') ?? 'SOCTYM';
    const msg91Template = Deno.env.get('MSG91_TEMPLATE_ID');

    if (msg91Key && flat.phone) {
      const phone = flat.phone.replace(/\D/g, '').replace(/^0/, '91');
      const response = await fetch(`https://api.msg91.com/api/v5/sendflow`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', authkey: msg91Key },
        body: JSON.stringify({
          template_id: msg91Template,
          short_url: '0',
          recipients: [{ mobiles: phone, owner_name: flat.owner_name, month: monthName, year: invoice.year, amount: invoice.base_amount + invoice.penalty_amount, portal_url: portalUrl }],
        }),
      });

      const result = await response.json();
      console.log('[SMS] MSG91 response:', result);
    } else {
      // MOCK MODE
      console.log(`[SMS MOCK] To: ${flat.phone}`);
      console.log(`[SMS MOCK] Message: ${smsBody}`);
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err) {
    console.error('[SMS Edge Function Error]', err);
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: corsHeaders,
    });
  }
});
