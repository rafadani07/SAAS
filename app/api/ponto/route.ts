import { NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
import { timeclockEventSchema } from '@/lib/validators/timeclock';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { nextStatus, validateTransition, type StaffStatus } from '@/lib/timeclock/rules';
import { getPlanLimits } from '@/lib/billing/feature-gates';

function hashPin(pin: string) {
  return createHash('sha256').update(pin).digest('hex');
}

export async function POST(req: Request) {
  const parsed = timeclockEventSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const data = parsed.data;

  const { data: link } = await supabaseAdmin
    .from('booking_links')
    .select('id,business_id,type,expires_at,preset,businesses(plan,slug)')
    .eq('token', data.token)
    .eq('type', 'timeclock_qr')
    .maybeSingle();

  if (!link) return NextResponse.json({ error: 'QR do ponto inválido.' }, { status: 404 });
  if (link.expires_at && new Date(link.expires_at) < new Date()) {
    return NextResponse.json({ error: 'QR do ponto expirado.' }, { status: 410 });
  }

  const business = Array.isArray(link.businesses) ? link.businesses[0] : link.businesses;
  if (!business || business.slug !== data.businessSlug) {
    return NextResponse.json({ error: 'Business inválido para esse QR.' }, { status: 400 });
  }

  const limits = getPlanLimits(business.plan);
  if (!limits.fullTimeclock && ['BREAK_START', 'BREAK_END'].includes(data.action)) {
    return NextResponse.json({ error: 'Plano atual não permite pausas no ponto.' }, { status: 403 });
  }

  const allowedActions = Array.isArray(link.preset?.allowed_actions)
    ? (link.preset.allowed_actions as string[])
    : ['IN', 'OUT', 'BREAK_START', 'BREAK_END'];

  if (!allowedActions.includes(data.action)) {
    return NextResponse.json({ error: 'Ação não permitida para este QR.' }, { status: 403 });
  }

  const { data: barber } = await supabaseAdmin
    .from('staff')
    .select('id,pin_hash,active')
    .eq('id', data.staffId)
    .eq('business_id', link.business_id)
    .eq('active', true)
    .maybeSingle();

  if (!barber) return NextResponse.json({ error: 'Profissional inválido/inativo.' }, { status: 404 });

  if (barber.pin_hash) {
    if (!data.pin || hashPin(data.pin) !== barber.pin_hash) {
      return NextResponse.json({ error: 'PIN inválido.' }, { status: 401 });
    }
  }

  const { data: events } = await supabaseAdmin
    .from('timeclock_events')
    .select('action,occurred_at')
    .eq('business_id', link.business_id)
    .eq('staff_id', data.staffId)
    .order('occurred_at', { ascending: false })
    .limit(1);

  const lastAction = events?.[0]?.action as 'IN' | 'OUT' | 'BREAK_START' | 'BREAK_END' | undefined;
  const current: StaffStatus = !lastAction || lastAction === 'OUT' ? 'OFF_DUTY' : lastAction === 'BREAK_START' ? 'ON_BREAK' : 'ON_DUTY';

  validateTransition(current, data.action);

  const { data: inserted, error } = await supabaseAdmin
    .from('timeclock_events')
    .insert({
      business_id: link.business_id,
      staff_id: data.staffId,
      action: data.action,
      source: data.source,
      occurred_at: new Date().toISOString(),
      meta: { timezone: 'America/Sao_Paulo', qr_link_id: link.id }
    })
    .select('id,occurred_at')
    .single();

  if (error || !inserted) {
    return NextResponse.json({ error: 'Falha ao registrar ponto.' }, { status: 500 });
  }

  await supabaseAdmin.from('qr_scan_log').insert({
    business_id: link.business_id,
    link_id: link.id,
    kind: 'timeclock_qr',
    user_agent: req.headers.get('user-agent')
  });

  return NextResponse.json({
    ok: true,
    eventId: inserted.id,
    occurredAt: inserted.occurred_at,
    status: nextStatus(data.action)
  });
}
