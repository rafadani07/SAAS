import { bookingRequestSchema } from '@/lib/validators/booking';

export default function BookingPage({ params, searchParams }: { params: { slug: string }; searchParams: { token?: string } }) {
  const preview = bookingRequestSchema.safeParse({
    businessSlug: params.slug,
    token: searchParams.token ?? '',
    name: '',
    phoneE164: '+5511999999999',
    serviceId: '00000000-0000-0000-0000-000000000000',
    startAt: new Date().toISOString()
  });

  return (
    <main className="mx-auto max-w-xl px-6 py-10">
      <h1 className="mb-2 text-2xl font-semibold">Agendar horário</h1>
      <p className="mb-6 text-sm text-muted">Fluxo público com token validado server-side.</p>
      <div className="premium-card p-5 text-sm text-muted">Validação zod ativa: {preview.success ? 'OK' : 'Erro de formato'}</div>
    </main>
  );
}
