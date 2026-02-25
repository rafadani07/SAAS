import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'AurumBooking',
  description: 'Agendamento por QR + SMS + Ponto para barbearias premium.'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
