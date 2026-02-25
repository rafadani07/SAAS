import { NextResponse } from 'next/server';
import { bookingRequestSchema } from '@/lib/validators/booking';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { sendSmsOrFallback } from '@/lib/sms/send';

export async function POST(req: Request) {
  const parsed = bookingRequestSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const data = parsed.data;

  const { data: link } = await supabaseAdmin
    .from('booking_links')
    .select('id,business_id,type,expires_at,preset')
    .eq('token', data.token)
    .in('type', ['booking', 'service_qr'])
    .maybeSingle();

  if (!link) return NextResponse.json({ error: 'Token inválido.' }, { status: 404 });
  if (link.expires_at && new Date(link.expires_at) < new Date()) return NextResponse.json({ error: 'Link expirado.' }, { status: 410 });

  const { data: customer } = await supabaseAdmin
    .from('customers')
    .upsert({ business_id: link.business_id, name: data.name, phone_e164: data.phoneE164, email: data.email }, { onConflict: 'business_id,phone_e164' })
    .select('id')
    .single();

  const startAt = new Date(data.startAt);
  const endAt = new Date(startAt.getTime() + 45 * 60 * 1000);

  const { data: appointment } = await supabaseAdmin
    .from('appointments')
    .insert({
      business_id: link.business_id,
      service_id: data.serviceId,
      staff_id: data.staffId,
      customer_id: customer?.id,
      start_at: startAt.toISOString(),
      end_at: endAt.toISOString(),
      status: 'confirmed',
      source: link.type
    })
    .select('id')
    .single();

  await sendSmsOrFallback({
    to: data.phoneE164,
    body: 'AurumBooking: seu agendamento foi confirmado! Responda 1 para confirmar ou 0 para cancelar.',
    email: data.email
  });

  await supabaseAdmin.from('message_log').insert({
    business_id: link.business_id,
    appointment_id: appointment?.id,
    to_phone: data.phoneE164,
    direction: 'outbound',
    channel: 'sms',
    body: 'confirmação de agendamento',
    status: 'sent'
  });

  return NextResponse.json({ ok: true, appointmentId: appointment?.id });
}
