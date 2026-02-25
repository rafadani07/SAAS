import twilio from 'twilio';
import { Resend } from 'resend';
import { env } from '@/lib/env';

const twilioClient = twilio(env.TWILIO_ACCOUNT_SID, env.TWILIO_AUTH_TOKEN);
const resend = new Resend(env.RESEND_API_KEY);

export async function sendSmsOrFallback(input: { to: string; body: string; email?: string }) {
  try {
    const response = await twilioClient.messages.create({
      from: env.TWILIO_FROM_NUMBER,
      to: input.to,
      body: input.body
    });
    return { channel: 'sms', providerSid: response.sid };
  } catch {
    if (input.email) {
      await resend.emails.send({
        from: 'AurumBooking <noreply@aurumbooking.app>',
        to: input.email,
        subject: 'Atualização do seu agendamento',
        text: input.body
      });
      return { channel: 'email' };
    }
    throw new Error('SMS falhou e não há email fallback.');
  }
}
