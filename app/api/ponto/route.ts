import { NextResponse } from 'next/server';
import { timeclockEventSchema } from '@/lib/validators/timeclock';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { nextStatus, validateTransition, type StaffStatus } from '@/lib/timeclock/rules';

export async function POST(req: Request) {
  const parsed = timeclockEventSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const data = parsed.data;

  const { data: link } = await supabaseAdmin
    .from('booking_links')
    .select('id,business_id,type')
    .eq('token', data.token)
    .eq('type', 'timeclock_qr')
    .maybeSingle();

  if (!link) return NextResponse.json({ error: 'QR do ponto inválido.' }, { status: 404 });

  const { data: events } = await supabaseAdmin
    .from('timeclock_events')
    .select('action')
    .eq('business_id', link.business_id)
    .eq('staff_id', data.staffId)
    .order('occurred_at', { ascending: false })
    .limit(1);

  const lastAction = events?.[0]?.action as 'IN' | 'OUT' | 'BREAK_START' | 'BREAK_END' | undefined;
  const current: StaffStatus = !lastAction || lastAction === 'OUT' ? 'OFF_DUTY' : lastAction === 'BREAK_START' ? 'ON_BREAK' : 'ON_DUTY';

  validateTransition(current, data.action);

  const { data: inserted } = await supabaseAdmin
    .from('timeclock_events')
    .insert({
      business_id: link.business_id,
      staff_id: data.staffId,
      action: data.action,
      source: data.source,
      occurred_at: new Date().toISOString(),
      meta: { timezone: 'America/Sao_Paulo' }
    })
    .select('id')
    .single();

  return NextResponse.json({ ok: true, eventId: inserted?.id, status: nextStatus(data.action) });
}
