import { NextResponse } from 'next/server';
import { env } from '@/lib/env';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { sendSmsOrFallback } from '@/lib/sms/send';

export async function POST(req: Request) {
  if (req.headers.get('x-cron-secret') !== env.CRON_SECRET) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const now = new Date();
  const win24hStart = new Date(now.getTime() + 23.5 * 60 * 60 * 1000).toISOString();
  const win24hEnd = new Date(now.getTime() + 24.5 * 60 * 60 * 1000).toISOString();

  const { data: appointments } = await supabaseAdmin
    .from('appointments')
    .select('id,business_id,start_at,customers(phone_e164,email)')
    .eq('status', 'confirmed')
    .gte('start_at', win24hStart)
    .lte('start_at', win24hEnd)
    .limit(200);

  for (const apt of appointments ?? []) {
    const customer = Array.isArray(apt.customers) ? apt.customers[0] : apt.customers;
    if (!customer?.phone_e164) continue;
    await sendSmsOrFallback({ to: customer.phone_e164, email: customer.email ?? undefined, body: 'Lembrete AurumBooking: seu horário é amanhã.' });
    await supabaseAdmin.from('reminder_flags').upsert({ appointment_id: apt.id, business_id: apt.business_id, reminder_24h_sent_at: new Date().toISOString() });
  }

  return NextResponse.json({ ok: true, processed: appointments?.length ?? 0 });
}
