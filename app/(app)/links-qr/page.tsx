'use client';

import { motion } from 'framer-motion';
import { QrCode, Copy, MessageCircle, Link2 } from 'lucide-react';

const items = [
  {
    title: 'Link rápido de agendamento',
    desc: 'Preset por serviço/profissional, expiração e tracking de conversão.',
    metric: '1.248 cliques • 37% conversão'
  },
  {
    title: 'QR por serviço',
    desc: 'QR dedicado para Corte, Barba e combos no balcão com métricas por serviço.',
    metric: '862 scans • 41% conversão'
  },
  {
    title: 'QR do Ponto',
    desc: 'Token seguro por unidade para Entrada/Saída/Pausa com status instantâneo.',
    metric: '302 scans • 0 erros de fluxo'
  }
];

export default function LinksQrPage() {
  return (
    <div className="space-y-4">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="premium-card p-5">
        <h3 className="mb-2 text-lg font-semibold">Gerador de Links & QR</h3>
        <p className="text-sm text-muted">Copie o link, compartilhe no WhatsApp e imprima QR no balcão em segundos.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="premium-btn inline-flex items-center gap-2"><Link2 size={16} /> Criar link</button>
          <button className="rounded-xl border border-zinc-700 px-4 py-2 text-sm text-text hover:border-gold inline-flex items-center gap-2"><Copy size={16} /> Copiar</button>
          <button className="rounded-xl border border-zinc-700 px-4 py-2 text-sm text-text hover:border-gold inline-flex items-center gap-2"><MessageCircle size={16} /> WhatsApp</button>
          <button className="rounded-xl border border-zinc-700 px-4 py-2 text-sm text-text hover:border-gold inline-flex items-center gap-2"><QrCode size={16} /> Gerar QR</button>
        </div>
      </motion.div>

      <div className="grid gap-4 md:grid-cols-3">
        {items.map((item, idx) => (
          <motion.div
            key={item.title}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: idx * 0.04 }}
            className="premium-card p-5"
          >
            <h4 className="mb-1 font-medium text-gold">{item.title}</h4>
            <p className="mb-3 text-sm text-muted">{item.desc}</p>
            <p className="text-xs text-zinc-400">{item.metric}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
