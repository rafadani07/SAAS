export type Plan = 'trial' | 'basic' | 'pro' | 'premium';

export type PlanLimits = {
  professionals: number;
  bookingsPerMonth: number;
  smsImmediate: boolean;
  smsReminders: boolean;
  serviceQr: boolean;
  fullTimeclock: boolean;
  advancedReports: boolean;
};

const LIMITS: Record<Plan, PlanLimits> = {
  trial: {
    professionals: 1,
    bookingsPerMonth: 200,
    smsImmediate: true,
    smsReminders: false,
    serviceQr: false,
    fullTimeclock: false,
    advancedReports: false
  },
  basic: {
    professionals: 1,
    bookingsPerMonth: 200,
    smsImmediate: true,
    smsReminders: false,
    serviceQr: false,
    fullTimeclock: false,
    advancedReports: false
  },
  pro: {
    professionals: 3,
    bookingsPerMonth: 800,
    smsImmediate: true,
    smsReminders: true,
    serviceQr: true,
    fullTimeclock: true,
    advancedReports: false
  },
  premium: {
    professionals: Number.POSITIVE_INFINITY,
    bookingsPerMonth: Number.POSITIVE_INFINITY,
    smsImmediate: true,
    smsReminders: true,
    serviceQr: true,
    fullTimeclock: true,
    advancedReports: true
  }
};

export function getPlanLimits(plan: string | null | undefined): PlanLimits {
  const normalized = (plan ?? 'trial').toLowerCase() as Plan;
  return LIMITS[normalized] ?? LIMITS.trial;
}

export function canSendReminderSms(plan: string | null | undefined) {
  return getPlanLimits(plan).smsReminders;
}

export function canUseServiceQr(plan: string | null | undefined) {
  return getPlanLimits(plan).serviceQr;
}
