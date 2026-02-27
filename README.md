# AurumBooking

SaaS B2B para barbearias/salões com **agendamento por link/QR**, **confirmação e reminders por SMS**, e **controle de ponto por QR**.

## Stack
- Next.js 14 App Router + TypeScript strict
- TailwindCSS + design premium preto/dourado
- Framer Motion para microinterações
- Supabase (Auth + Postgres + RLS multi-tenant)
- Twilio SMS + fallback email via Resend
- Stripe Billing com feature gating backend
- Vercel + Vercel Cron

## Estrutura de pastas

```txt
app/
  page.tsx (landing)
  login/page.tsx
  signup/page.tsx
  book/[slug]/page.tsx
  ponto/[businessSlug]/page.tsx
  (app)/
    dashboard/agenda/links-qr/servicos/clientes/ponto/mensagens/relatorios/configuracoes/billing
  api/
    book/route.ts
    ponto/route.ts
    twilio/webhook/route.ts
    cron/reminders/route.ts
    cron/autocleanup/route.ts
    stripe/webhook/route.ts
lib/
  env.ts
  validators/*
  sms/send.ts
  timeclock/rules.ts
  billing/feature-gates.ts
  supabase/{client,admin}.ts
supabase/migrations/001_init.sql
scripts/seed.ts
```

## Setup local

1. Instale dependências:
   ```bash
   npm install
   ```
2. Configure variáveis em `.env.local` copiando `.env.example`.
3. Rode migrations no Supabase SQL Editor (arquivo `supabase/migrations/001_init.sql`).
4. Execute seed:
   ```bash
   npm run db:seed
   ```
5. Inicie app:
   ```bash
   npm run dev
   ```

## Variáveis de ambiente
Ver `.env.example`:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `TWILIO_ACCOUNT_SID`
- `TWILIO_AUTH_TOKEN`
- `TWILIO_FROM_NUMBER`
- `RESEND_API_KEY`
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `CRON_SECRET`

## Webhooks
- Twilio inbound SMS: `POST /api/twilio/webhook`
- Stripe: `POST /api/stripe/webhook`

## Cron
Configurado em `vercel.json`:
- `POST /api/cron/reminders` a cada 10 min
- `POST /api/cron/autocleanup` a cada 15 min

Envie header `x-cron-secret: $CRON_SECRET` em chamadas manuais.

## Regras de produto implementadas (essencial)
- Feature gating backend por plano (`lib/billing/feature-gates.ts`)
- Booking público com validação de token e zod (`/api/book`)
- Ponto público com transições anti-erro (`/api/ponto`, `lib/timeclock/rules.ts`)
- Inbound SMS para confirmar/cancelar (`/api/twilio/webhook`)
- Reminder job com flags (`/api/cron/reminders`)
- RLS por `business_id` e visibilidade restrita de `timeclock_events`

## Deploy Vercel
1. Conectar repositório na Vercel.
2. Definir variáveis de ambiente.
3. Configurar webhooks (Twilio/Stripe) para URL de produção.
4. Validar jobs cron e logs.
