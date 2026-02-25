import { NextResponse } from 'next/server';
import { env } from '@/lib/env';
import { supabaseAdmin } from '@/lib/supabase/admin';

export async function POST(req: Request) {
  if (req.headers.get('x-cron-secret') !== env.CRON_SECRET) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { error } = await supabaseAdmin
    .from('booking_links')
    .update({ preset: { expired: true } })
    .lt('expires_at', new Date().toISOString());

  return NextResponse.json({ ok: !error });
}
