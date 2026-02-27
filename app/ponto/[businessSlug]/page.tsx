import { timeclockEventSchema } from '@/lib/validators/timeclock';

export default function TimeclockPublicPage({ params, searchParams }: { params: { businessSlug: string }; searchParams: { token?: string } }) {
  const check = timeclockEventSchema.safeParse({
    businessSlug: params.businessSlug,
    token: searchParams.token ?? '',
    action: 'IN',
    staffId: '00000000-0000-0000-0000-000000000000'
  });

  return (
    <main className="mx-auto max-w-xl px-6 py-10">
      <h1 className="mb-2 text-2xl font-semibold">Ponto via QR</h1>
      <p className="mb-6 text-sm text-muted">Entrada, saída e pausas com proteção anti-erro e timezone America/Sao_Paulo.</p>
      <div className="premium-card p-5 text-sm text-muted">Pré-validação: {check.success ? 'OK' : 'Token/ação inválidos'}</div>
    </main>
  );
}
