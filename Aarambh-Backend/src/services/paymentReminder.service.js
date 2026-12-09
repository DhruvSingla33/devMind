import { Payment } from '../models/payment.model.js';
import { sendEmail, emailTemplates } from './email.service.js';

const MINUTE = 60 * 1000;

// Remind an order only once it has sat unpaid for a while (default 2h), and
// never bother with ancient orders (default older than 3 days). Tunable via env.
const AFTER_MIN = Number(process.env.PAYMENT_REMINDER_AFTER_MIN || 120);
const MAX_DAYS = Number(process.env.PAYMENT_REMINDER_MAX_DAYS || 3);

/**
 * Find orders stuck in "created" (payment started, never completed) and email
 * each payer a one-time reminder. Returns a small summary for logging.
 */
export const runAbandonedPaymentReminders = async () => {
  const now = Date.now();
  const olderThan = new Date(now - AFTER_MIN * MINUTE);
  const notOlderThan = new Date(now - MAX_DAYS * 24 * 60 * MINUTE);

  const candidates = await Payment.find({
    status: 'created',
    reminderSentAt: null,
    createdAt: { $lte: olderThan, $gte: notOlderThan },
  })
    .limit(200)
    .populate('user', 'name email plan planExpiresAt')
    .populate('batch', 'title');

  let sent = 0;
  for (const p of candidates) {
    // Claim the row atomically first so overlapping runs can't double-send.
    const claimed = await Payment.findOneAndUpdate(
      { _id: p._id, reminderSentAt: null },
      { $set: { reminderSentAt: new Date() } }
    );
    if (!claimed) continue;

    const u = p.user;
    if (!u || !u.email) continue;

    // Skip anyone who is already an active Pro — they effectively converted.
    const proActive =
      u.plan === 'pro' && (!u.planExpiresAt || new Date(u.planExpiresAt) > new Date());
    if (proActive) continue;

    const label = p.type === 'batch' ? (p.batch && p.batch.title) || 'your Aarambh batch' : 'Aarambh Pro';
    const tpl = emailTemplates.abandonedPayment(u.name || 'there', label, p.amount);
    const ok = await sendEmail({ to: u.email, ...tpl });
    if (ok) sent += 1;
  }

  return { checked: candidates.length, sent };
};
