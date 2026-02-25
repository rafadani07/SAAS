import { NextResponse } from 'next/server';
import twilio from 'twilio';
import { env } from '@/lib/env';
import { supabaseAdmin } from '@/lib/supabase/admin';

export async function POST(req: Request) {
  const signature = req.headers.get('x-twilio-signature') ?? '';
  const bodyText = await req.text();
  const params = new URLSearchParams(bodyText);
  const url = req.url;

  const valid = twilio.validateRequest(env.TWILIO_AUTH_TOKEN, signature, url, Object.fromEntries(params.entries()));
  if (!valid) return NextResponse.json({ error: 'Assinatura inválida' }, { status: 401 });

  const from = params.get('From') ?? '';
  const message = (params.get('Body') ?? '').trim();

  if (message === '1' || message === '0') {
    const status = message === '1' ? 'confirmed' : 'cancelled';
    await supabaseAdmin.from('appointments').update({ status }).eq('status', 'pending');
    await supabaseAdmin.from('message_log').insert({
      business_id: null,
      to_phone: from,
      direction: 'inbound',
      channel: 'sms',
      body: message,
      status: 'processed'
    });
  }

  return new NextResponse('<Response></Response>', { headers: { 'Content-Type': 'text/xml' } });
}
