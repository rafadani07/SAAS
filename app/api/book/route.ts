import { NextResponse } from 'next/server';
import { bookingRequestSchema } from '@/lib/validators/booking';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { canUseServiceQr, getPlanLimits } from '@/lib/billing/feature-gates';
import { sendSmsOrFallback } from '@/lib/sms/send';

export async function POST(req: Request) {
  const parsed = bookingRequestSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const data = parsed.data;

  const { data: link } = await supabaseAdmin
    .from('booking_links')
    .select('id,business_id,type,expires_at,preset,businesses(plan,slug)')
    .eq('token', data.token)
    .in('type', ['booking', 'service_qr'])
    .maybeSingle();

  if (!link) return NextResponse.json({ error: 'Token inválido.' }, { status: 404 });
  if (link.expires_at && new Date(link.expires_at) < new Date()) {
    return NextResponse.json({ error: 'Link expirado.' }, { status: 410 });
  }

  const business = Array.isArray(link.businesses) ? link.businesses[0] : link.businesses;
  if (!business || business.slug !== data.businessSlug) {
    return NextResponse.json({ error: 'Business inválido para o token.' }, { status: 400 });
  }

  if (link.type === 'service_qr' && !canUseServiceQr(business.plan)) {
    return NextResponse.json({ error: 'Plano atual não permite QR por serviço.' }, { status: 403 });
  }

  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);

  const { count: monthlyBookings } = await supabaseAdmin
    .from('appointments')
    .select('id', { count: 'exact', head: true })
    .eq('business_id', link.business_id)
    .gte('created_at', monthStart.toISOString());

  const limits = getPlanLimits(business.plan);
  if ((monthlyBookings ?? 0) >= limits.bookingsPerMonth) {
    return NextResponse.json({ error: 'Limite de agendamentos do plano atingido.' }, { status: 403 });
  }

  const { data: service } = await supabaseAdmin
    .from('services')
    .select('id,duration_min,active')
    .eq('id', data.serviceId)
    .eq('business_id', link.business_id)
    .eq('active', true)
    .maybeSingle();

  if (!service) return NextResponse.json({ error: 'Serviço inválido ou inativo.' }, { status: 400 });

  if (link.type === 'service_qr' && link.preset?.service_id && link.preset.service_id !== data.serviceId) {
    return NextResponse.json({ error: 'Serviço não corresponde ao QR selecionado.' }, { status: 400 });
  }

  const startAt = new Date(data.startAt);
  const endAt = new Date(startAt.getTime() + service.duration_min * 60 * 1000);

  if (data.staffId) {
    const { data: overlapping } = await supabaseAdmin
      .from('appointments')
      .select('id')
      .eq('business_id', link.business_id)
      .eq('staff_id', data.staffId)
      .in('status', ['pending', 'confirmed'])
      .lt('start_at', endAt.toISOString())
      .gt('end_at', startAt.toISOString())
      .limit(1);

    if (overlapping && overlapping.length > 0) {
      return NextResponse.json({ error: 'Horário indisponível para esse profissional.' }, { status: 409 });
    }
  }

  const { data: customer, error: customerError } = await supabaseAdmin
    .from('customers')
    .upsert(
      {
        business_id: link.business_id,
        name: data.name,
        phone_e164: data.phoneE164,
        email: data.email
      },
      { onConflict: 'business_id,phone_e164' }
    )
    .select('id,email,phone_e164')
    .single();

  if (customerError || !customer) {
    return NextResponse.json({ error: 'Falha ao salvar cliente.' }, { status: 500 });
  }

  const { data: appointment, error: appointmentError } = await supabaseAdmin
    .from('appointments')
    .insert({
      business_id: link.business_id,
      service_id: data.serviceId,
      staff_id: data.staffId,
      customer_id: customer.id,
      start_at: startAt.toISOString(),
      end_at: endAt.toISOString(),
      status: 'pending',
      source: link.type
    })
    .select('id')
    .single();

  if (appointmentError || !appointment) {
    return NextResponse.json({ error: 'Falha ao criar agendamento.' }, { status: 500 });
  }

  const smsResult = await sendSmsOrFallback({
    to: data.phoneE164,
    body: `AurumBooking: seu agendamento foi criado para ${startAt.toLocaleString('pt-BR')}. Responda 1 para confirmar ou 0 para cancelar.`,
    email: data.email
  });

  await supabaseAdmin.from('message_log').insert({
    business_id: link.business_id,
    appointment_id: appointment.id,
    to_phone: data.phoneE164,
    direction: 'outbound',
    channel: smsResult.channel,
    body: 'confirmação de agendamento',
    provider_sid: 'providerSid' in smsResult ? smsResult.providerSid : null,
    status: 'sent'
  });

  return NextResponse.json({ ok: true, appointmentId: appointment.id, status: 'pending_confirmation' });
}
