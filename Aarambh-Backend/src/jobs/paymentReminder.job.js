import { runAbandonedPaymentReminders } from '../services/paymentReminder.service.js';

/**
 * Lightweight in-process scheduler for abandoned-payment reminder emails.
 * No external cron dependency — a setInterval is enough for a single backend
 * instance. Set PAYMENT_REMINDERS=off to disable.
 */
export const startPaymentReminderJob = () => {
  if (process.env.NODE_ENV === 'test') return;
  if (process.env.PAYMENT_REMINDERS === 'off') return;

  const intervalMin = Number(process.env.PAYMENT_REMINDER_INTERVAL_MIN || 30);

  const tick = async () => {
    try {
      const res = await runAbandonedPaymentReminders();
      if (res.sent) {
        console.log(`[Payment Reminders] checked ${res.checked}, sent ${res.sent} email(s)`);
      }
    } catch (err) {
      console.error('[Payment Reminders] error:', err.message);
    }
  };

  // First pass a minute after boot (give the DB time to connect), then repeat.
  setTimeout(tick, 60 * 1000);
  setInterval(tick, intervalMin * 60 * 1000);
  console.log(`[Payment Reminders] job started (every ${intervalMin} min)`);
};
