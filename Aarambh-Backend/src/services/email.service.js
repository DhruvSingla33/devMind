import { Resend } from 'resend';
import nodemailer from 'nodemailer';
import { PRO_PLANS } from '../constants/plans.js';
import { COUPONS } from '../constants/coupons.js';

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const FROM = process.env.EMAIL_FROM || 'Aarambh Learning <onboarding@resend.dev>';

// Split an RFC-5322-ish "Name <email@host>" (or a bare address) into its parts.
// Brevo's API wants the sender name and email as separate fields, unlike
// Resend which takes the combined string, so we parse FROM once here.
const parseSender = (from) => {
  const match = /^\s*(.*?)\s*<\s*([^>]+)\s*>\s*$/.exec(from);
  if (match) return { name: match[1] || 'Aarambh', email: match[2] };
  return { name: 'Aarambh', email: from.trim() };
};

const layout = (title, body) => `
  <div style="font-family: Arial, sans-serif; padding: 24px; background-color: #f4f6f8;">
    <div style="max-width: 500px; margin: 0 auto; background: #ffffff; padding: 24px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
      <h2 style="color: #4aa3ff; margin-top: 0;">${title}</h2>
      ${body}
      <p style="font-size: 12px; color: #999; margin-top: 24px;">— Team Aarambh</p>
    </div>
  </div>
`;

const otpBlock = (otpCode) => `
  <div style="text-align: center; margin: 24px 0;">
    <span style="font-size: 32px; font-weight: bold; letter-spacing: 4px; color: #111; background: #eef5ff; padding: 12px 24px; border-radius: 6px; display: inline-block;">
      ${otpCode}
    </span>
  </div>
  <p style="font-size: 14px; color: #666;">This code is valid for 10 minutes. Do not share this OTP with anyone.</p>
`;

/**
 * Email templates
 */
// Current Aarambh Pro prices for the reminder email, built from the server's
// own PRO_PLANS + COUPONS so the email never drifts from what checkout charges.
const rupees = (paise) => `₹${(paise / 100).toLocaleString('en-IN')}`;
const proPricingHtml = () => {
  const { month, half, year } = PRO_PLANS;
  const yearCoupon = Object.entries(COUPONS).find(([, c]) => c.plans.includes('year'));
  const rows = [
    `Monthly — <strong>${rupees(month.amount)}</strong>`,
    `6 months — <strong>${rupees(half.amount)}</strong>`,
    yearCoupon
      ? `Yearly — <s>${rupees(year.amount)}</s> <strong>${rupees(year.amount - yearCoupon[1].discountPaise)}</strong> with code <strong>${yearCoupon[0]}</strong>`
      : `Yearly — <strong>${rupees(year.amount)}</strong>`,
  ];
  return `
      <p style="font-size: 16px; color: #333; margin-bottom: 4px;"><strong>Aarambh Pro plans</strong></p>
      <ul style="font-size: 16px; color: #333; margin-top: 0; padding-left: 20px;">
        ${rows.map((r) => `<li>${r}</li>`).join('')}
      </ul>`;
};

export const emailTemplates = {
  otp: (otpCode) => ({
    subject: 'Your Aarambh Verification OTP Code',
    html: layout('Aarambh Verification', `
      <p style="font-size: 16px; color: #333;">Your 6-digit OTP code for authentication is:</p>
      ${otpBlock(otpCode)}
    `),
  }),
  resetPassword: (otpCode) => ({
    subject: 'Reset your Aarambh password',
    html: layout('Password Reset', `
      <p style="font-size: 16px; color: #333;">Use this code to reset your password:</p>
      ${otpBlock(otpCode)}
      <p style="font-size: 14px; color: #666;">If you didn't request this, you can ignore this email.</p>
    `),
  }),
  welcome: (name = 'there') => ({
    subject: 'Welcome to Aarambh!',
    html: layout(`Welcome, ${name}!`, `
      <p style="font-size: 16px; color: #333;">Your account is ready. Start learning today with Aarambh.</p>
    `),
  }),
  // Reminder for an order that was created but the payment wasn't completed.
  abandonedPayment: (name = 'there', label = 'Aarambh Pro', amount = null) => ({
    subject: `Complete your ${label} purchase`,
    html: layout('Almost there!', `
      <p style="font-size: 16px; color: #333;">Hi ${name},</p>
      <p style="font-size: 16px; color: #333;">You started getting <strong>${label}</strong>${amount ? ` (₹${amount})` : ''} on Aarambh, but the payment didn't go through.</p>
      <p style="font-size: 16px; color: #333;">Pick up where you left off — open the Aarambh app and complete your purchase in a couple of taps.</p>
      ${label === 'Aarambh Pro' ? proPricingHtml() : ''}
      <p style="font-size: 14px; color: #666;">Faced an issue or have a question? Just reply to this email and we'll help you out.</p>
    `),
  }),
};

/**
 * Try Resend. Returns true only on a confirmed hand-off to the provider.
 * Any missing key, API error or exception returns false so the caller can
 * move on to the next provider in the chain.
 */
const sendViaResend = async ({ to, subject, html }) => {
  if (!resend) return false;
  try {
    const { error } = await resend.emails.send({ from: FROM, to, subject, html });
    if (error) {
      console.error('[Resend Error]:', error.message || error);
      return false;
    }
    console.log(`[Email Sent via Resend] to ${to}`);
    return true;
  } catch (err) {
    console.error('[Resend Service Exception]:', err.message);
    return false;
  }
};

/**
 * Fallback provider: Brevo (ex-Sendinblue) transactional email API.
 * Enabled when BREVO_API_KEY is set. The sender address must be a verified
 * sender/domain in the Brevo account, otherwise Brevo rejects the send.
 */
const sendViaBrevo = async ({ to, subject, html }) => {
  if (!process.env.BREVO_API_KEY) return false;
  const sender = parseSender(process.env.BREVO_SENDER || FROM);
  try {
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': process.env.BREVO_API_KEY,
        'Content-Type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify({
        sender,
        to: [{ email: to }],
        subject,
        htmlContent: html,
      }),
    });
    if (!response.ok) {
      let detail = '';
      try {
        detail = JSON.stringify(await response.json());
      } catch {
        detail = `HTTP ${response.status}`;
      }
      console.error('[Brevo Error]:', detail);
      return false;
    }
    console.log(`[Email Sent via Brevo] to ${to}`);
    return true;
  } catch (err) {
    console.error('[Brevo Service Exception]:', err.message);
    return false;
  }
};

/**
 * Fallback provider: generic SMTP via nodemailer. Works with Brevo's SMTP
 * relay (host smtp-relay.brevo.com, the "Login" email as SMTP_USER and the
 * xsmtpsib-... SMTP key as SMTP_PASS) or any other SMTP server. The transport
 * is built once and reused. The From address (SMTP_FROM, else EMAIL_FROM) must
 * be a sender/domain the SMTP provider has verified, or the send is rejected.
 */
let smtpTransport = null;
const getSmtpTransport = () => {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) return null;
  if (!smtpTransport) {
    const port = Number(process.env.SMTP_PORT) || 587;
    smtpTransport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465, // 465 = implicit TLS; 587 = STARTTLS
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return smtpTransport;
};

const sendViaSmtp = async ({ to, subject, html }) => {
  const transport = getSmtpTransport();
  if (!transport) return false;
  try {
    await transport.sendMail({ from: process.env.SMTP_FROM || FROM, to, subject, html });
    console.log(`[Email Sent via SMTP] to ${to}`);
    return true;
  } catch (err) {
    console.error('[SMTP Error]:', err.message);
    return false;
  }
};

/**
 * Send an email, trying each configured provider in order (Brevo's HTTP API,
 * then generic SMTP — which is the Brevo SMTP relay — then Resend). Falls back
 * to console logging when none is configured or all fail.
 * @returns {Promise<boolean>} true if any provider accepted the email
 */
export const sendEmail = async ({ to, subject, html }) => {
  const providers = [sendViaBrevo, sendViaSmtp, sendViaResend];
  for (const send of providers) {
    // eslint-disable-next-line no-await-in-loop
    if (await send({ to, subject, html })) return true;
  }

  console.log(
    `📧 [EMAIL LOG] (no provider delivered — set RESEND_API_KEY, BREVO_API_KEY or SMTP_* ) To: ${to} | Subject: ${subject}`
  );
  return false;
};
