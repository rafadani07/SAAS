import { NextResponse } from 'next/server';
import twilio from 'twilio';
import { env } from '@/lib/env';
import { supabaseAdmin } from '@/lib/supabase/admin';

export async function POST(req: Request) {
  const signature = req.headers.get('x-twilio-signature') ?? '';
  const bodyText = await req.text();
  const params = new URLSearchParams(bodyText);

  const valid = twilio.validateRequest(
    env.TWILIO_AUTH_TOKEN,
    signature,
    req.url,
    Object.fromEntries(params.entries())
  );

  if (!valid) {
    return NextResponse.json({ error: 'Assinatura inválida' }, { status: 401 });
  }

  const from = params.get('From') ?? '';
  const body = (params.get('Body') ?? '').trim();
  const normalized = body.toUpperCase();

  if (!['1', '0', 'SIM', 'NAO', 'NÃO'].includes(normalized)) {
    return new NextResponse('<Response></Response>', {
      headers: { 'Content-Type': 'text/xml' }
    });
  }

  const { data: customer } = await supabaseAdmin
    .from('customers')
    .select('id,business_id')
    .eq('phone_e164', from)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!customer) {
    return new NextResponse('<Response></Response>', {
      headers: { 'Content-Type': 'text/xml' }
    });
  }

  const { data: appointment } = await supabaseAdmin
    .from('appointments')
    .select('id,business_id,status')
    .eq('business_id', customer.business_id)
    .eq('customer_id', customer.id)
    .in('status', ['pending', 'confirmed'])
    .gte('start_at', new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString())
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (appointment) {
    const nextStatus = normalized === '1' || normalized === 'SIM' ? 'confirmed' : 'cancelled';
    await supabaseAdmin.from('appointments').update({ status: nextStatus }).eq('id', appointment.id);

    await supabaseAdmin.from('message_log').insert({
      business_id: appointment.business_id,
      appointment_id: appointment.id,
      to_phone: from,
      direction: 'inbound',
      channel: 'sms',
      body,
      status: 'processed'
    });
  }

  return new NextResponse('<Response></Response>', {
    headers: { 'Content-Type': 'text/xml' }
  });
}
