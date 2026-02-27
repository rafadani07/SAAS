const team = [
  { name: 'Rafael', status: 'Em serviço', hours: '6h40' },
  { name: 'João', status: 'Em pausa', hours: '4h15' },
  { name: 'Bruno', status: 'Fora', hours: '0h00' }
];

export default function PontoPage() {
  return (
    <div className="space-y-4">
      <div className="premium-card p-5">
        <h3 className="mb-2 text-lg font-semibold">Status do time (tempo real)</h3>
        <p className="text-sm text-muted">Entrada, saída e pausas via QR com regras anti-erro e timezone America/Sao_Paulo.</p>
      </div>

      <div className="grid gap-3">
        {team.map((person) => (
          <div key={person.name} className="premium-card flex items-center justify-between p-4">
            <div>
              <p className="font-medium">{person.name}</p>
              <p className="text-sm text-muted">{person.status}</p>
            </div>
            <p className="text-sm text-zinc-400">Hoje: {person.hours}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
