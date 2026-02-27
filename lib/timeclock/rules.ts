export type TimeclockAction = 'IN' | 'OUT' | 'BREAK_START' | 'BREAK_END';
export type StaffStatus = 'ON_DUTY' | 'ON_BREAK' | 'OFF_DUTY';

export function nextStatus(action: TimeclockAction): StaffStatus {
  if (action === 'IN' || action === 'BREAK_END') return 'ON_DUTY';
  if (action === 'BREAK_START') return 'ON_BREAK';
  return 'OFF_DUTY';
}

export function validateTransition(current: StaffStatus, action: TimeclockAction) {
  const invalid =
    (action === 'IN' && current !== 'OFF_DUTY') ||
    (action === 'OUT' && current === 'OFF_DUTY') ||
    (action === 'BREAK_START' && current !== 'ON_DUTY') ||
    (action === 'BREAK_END' && current !== 'ON_BREAK');

  if (invalid) {
    throw new Error(`Transição inválida: status atual ${current}, ação ${action}.`);
  }
}
