'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';

const tiers = [
  { name: 'Basic', price: 'R$39/mês', text: '1 profissional, 200 agendamentos, QR + emails, SMS limitado.' },
  { name: 'Pro', price: 'R$59/mês', text: '3 profissionais, 800 agendamentos, SMS completo e ponto completo.' },
  { name: 'Premium', price: 'R$89/mês', text: 'Ilimitado, relatórios avançados, automações e exportações.' }
];

export default function Landing() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <motion.section initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4, ease: 'easeOut' }} className="mb-14 text-center">
        <p className="mb-3 text-gold">SaaS para barbearias/salões</p>
        <h1 className="mb-4 text-4xl font-semibold">Agendamento por QR + confirmação por SMS + controle de ponto</h1>
        <p className="mx-auto mb-8 max-w-2xl text-muted">Reduza faltas, organize a agenda e profissionalize o atendimento com uma operação premium de ponta a ponta.</p>
        <Link href="/signup">
          <Button>Testar grátis (7 dias)</Button>
        </Link>
      </motion.section>

      <section className="mb-12 grid gap-4 md:grid-cols-3">
        {['QR de agendamento e por serviço', 'Reminders automáticos por SMS (24h e 2h)', 'Ponto com QR anti-erro'].map((item) => (
          <div key={item} className="premium-card p-5">
            {item}
          </div>
        ))}
      </section>

      <section className="mb-12 grid gap-4 md:grid-cols-3">
        {tiers.map((tier) => (
          <div key={tier.name} className="premium-card p-6">
            <p className="text-gold">{tier.name}</p>
            <h3 className="my-2 text-2xl font-semibold">{tier.price}</h3>
            <p className="text-sm text-muted">{tier.text}</p>
          </div>
        ))}
      </section>

      <section className="premium-card p-6">
        <h3 className="mb-2 text-xl">FAQ rápido</h3>
        <p className="text-sm text-muted">Integrações nativas com Twilio, Supabase e Stripe. Deploy pronto na Vercel com cron para reminders e manutenção.</p>
      </section>
    </div>
  );
}
