export type Plan = 'trial' | 'basic' | 'pro' | 'premium';

const limits = {
  trial: { pros: 1, bookings: 200, fullSms: false, fullTimeclock: false },
  basic: { pros: 1, bookings: 200, fullSms: false, fullTimeclock: false },
  pro: { pros: 3, bookings: 800, fullSms: true, fullTimeclock: true },
  premium: { pros: Number.POSITIVE_INFINITY, bookings: Number.POSITIVE_INFINITY, fullSms: true, fullTimeclock: true }
} as const;

export function getPlanLimits(plan: Plan) {
  return limits[plan];
}

export function canSendReminderSms(plan: Plan) {
  return limits[plan].fullSms;
}
