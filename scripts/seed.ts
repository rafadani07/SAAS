import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;

async function run() {
  const db = createClient(url, key);
  const slug = 'aurum-demo';

  const { data: biz } = await db
    .from('businesses')
    .upsert({ name: 'Aurum Demo Barbearia', slug, timezone: 'America/Sao_Paulo', plan: 'pro' }, { onConflict: 'slug' })
    .select('id')
    .single();

  if (!biz) throw new Error('business não criado');

  const { data: service } = await db
    .from('services')
    .insert({ business_id: biz.id, name: 'Corte Premium', duration_min: 45, price_cents: 6500 })
    .select('id')
    .single();

  const { data: staff } = await db
    .from('staff')
    .insert({ business_id: biz.id, name: 'Rafael' })
    .select('id')
    .single();

  await db.from('availability').insert({ business_id: biz.id, staff_id: staff?.id, weekday: 1, start_time: '09:00', end_time: '18:00' });

  await db.from('booking_links').upsert([
    { business_id: biz.id, token: 'demo-booking-token-123456', type: 'booking', preset: {} },
    { business_id: biz.id, token: 'demo-service-token-123456', type: 'service_qr', preset: { service_id: service?.id } },
    { business_id: biz.id, token: 'demo-timeclock-token-123456', type: 'timeclock_qr', preset: { allowed_actions: ['IN', 'OUT', 'BREAK_START', 'BREAK_END'] } }
  ]);

  console.log('Seed concluído');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
