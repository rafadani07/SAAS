import { NextResponse } from 'next/server';
import { env } from '@/lib/env';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { sendSmsOrFallback } from '@/lib/sms/send';
import { canSendReminderSms } from '@/lib/billing/feature-gates';

type ReminderMode = '24h' | '2h';

async function processWindow(mode: ReminderMode, startIso: string, endIso: string) {
  const { data: appointments } = await supabaseAdmin
    .from('appointments')
    .select('id,business_id,start_at,customers(phone_e164,email),businesses(plan),reminder_flags(reminder_24h_sent_at,reminder_2h_sent_at)')
    .eq('status', 'confirmed')
    .gte('start_at', startIso)
    .lte('start_at', endIso)
    .limit(300);

  let sent = 0;

  for (const apt of appointments ?? []) {
    const customer = Array.isArray(apt.customers) ? apt.customers[0] : apt.customers;
    const business = Array.isArray(apt.businesses) ? apt.businesses[0] : apt.businesses;
    const flags = Array.isArray(apt.reminder_flags) ? apt.reminder_flags[0] : apt.reminder_flags;

    if (!customer?.phone_e164 || !canSendReminderSms(business?.plan)) continue;

    const alreadySent = mode === '24h' ? Boolean(flags?.reminder_24h_sent_at) : Boolean(flags?.reminder_2h_sent_at);
    if (alreadySent) continue;

    await sendSmsOrFallback({
      to: customer.phone_e164,
      email: customer.email ?? undefined,
      body: mode === '24h' ? 'Lembrete AurumBooking: seu horário é amanhã.' : 'Lembrete AurumBooking: seu horário é em 2 horas.'
    });

    await supabaseAdmin.from('reminder_flags').upsert({
      appointment_id: apt.id,
      business_id: apt.business_id,
      reminder_24h_sent_at: mode === '24h' ? new Date().toISOString() : flags?.reminder_24h_sent_at ?? null,
      reminder_2h_sent_at: mode === '2h' ? new Date().toISOString() : flags?.reminder_2h_sent_at ?? null
    });

    sent += 1;
  }

  return sent;
}

export async function POST(req: Request) {
  if (req.headers.get('x-cron-secret') !== env.CRON_SECRET) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const now = new Date();

  const sent24 = await processWindow(
    '24h',
    new Date(now.getTime() + 23.5 * 60 * 60 * 1000).toISOString(),
    new Date(now.getTime() + 24.5 * 60 * 60 * 1000).toISOString()
  );

  const sent2 = await processWindow(
    '2h',
    new Date(now.getTime() + 1.5 * 60 * 60 * 1000).toISOString(),
    new Date(now.getTime() + 2.5 * 60 * 60 * 1000).toISOString()
  );

  return NextResponse.json({ ok: true, sent24, sent2, total: sent24 + sent2 });
}
