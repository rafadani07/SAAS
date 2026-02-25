'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';

const nav = [
  ['Dashboard', '/dashboard'],
  ['Agenda', '/agenda'],
  ['Links & QR', '/links-qr'],
  ['Serviços', '/servicos'],
  ['Clientes', '/clientes'],
  ['Ponto', '/ponto'],
  ['Mensagens', '/mensagens'],
  ['Relatórios', '/relatorios'],
  ['Configurações', '/configuracoes'],
  ['Billing', '/billing']
] as const;

export function AppShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen grid-cols-[240px_1fr]">
      <aside className="border-r border-zinc-800 bg-surface p-5">
        <h1 className="mb-8 text-xl font-semibold text-gold">AurumBooking</h1>
        <nav className="space-y-2">
          {nav.map(([label, href]) => (
            <Link key={href} href={href} className="block rounded-xl px-3 py-2 text-muted transition hover:bg-zinc-900 hover:text-text">
              {label}
            </Link>
          ))}
        </nav>
      </aside>
      <motion.main
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="p-8"
      >
        <h2 className="mb-6 text-2xl font-semibold">{title}</h2>
        {children}
      </motion.main>
    </div>
  );
}
