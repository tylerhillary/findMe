import "server-only";
import nodemailer from "nodemailer";
import { SUPPORT_EMAIL } from "./company";

/**
 * Base URL used in links inside emails: NEXT_PUBLIC_APP_URL if set, otherwise the site's live
 * Vercel address (set automatically by Vercel), otherwise localhost for development.
 */
export const APP_URL = (
  process.env.NEXT_PUBLIC_APP_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")
).replace(/\/$/, "");

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/**
 * Sends an email. Uses whichever is configured, in this order:
 *  - Outlook: OUTLOOK_USER + OUTLOOK_PASSWORD (findMe's official Outlook.com account; an app
 *    password if the account has two-step verification). Free, no domain needed.
 *  - Gmail: GMAIL_USER + GMAIL_APP_PASSWORD (a Google "app password", not your normal password).
 *  - Resend: RESEND_API_KEY + EMAIL_FROM (needs a domain you own).
 * With neither, it does nothing and the app relies on in-app notifications.
 */
/** True when an email service (Gmail or Resend) is set up. */
export const emailConfigured = () =>
  !!(smtpAccount() || (process.env.RESEND_API_KEY && process.env.EMAIL_FROM));

/**
 * Sends one email. Replies go to findMe's official inbox unless `replyTo` says otherwise (a
 * customer's message to findMe is answered by replying straight to the customer).
 */
export async function sendEmail({ to, subject, html, replyTo = SUPPORT_EMAIL }: { to: string; subject: string; html: string; replyTo?: string }): Promise<boolean> {
  const mail: Mail = { to, subject: cleanSubject(subject), html, text: htmlToText(html), replyTo };
  if (smtpAccount()) return sendWithSmtp(mail);
  if (process.env.RESEND_API_KEY && process.env.EMAIL_FROM) return sendWithResend(mail);
  console.info(`[email] skipped (no email service configured): "${subject}"`);
  return false;
}

type Mail = { to: string; subject: string; html: string; text: string; replyTo: string };

/**
 * Headers inbox providers (Gmail, Yahoo, Outlook) look for on genuine automated mail. The
 * unsubscribe header points at findMe's inbox, so anyone who wants fewer emails can ask, instead of
 * pressing "Report spam" (which is what sends a sender's mail to spam for everyone).
 */
const headers = () => ({
  "Auto-Submitted": "auto-generated",
  "List-Unsubscribe": `<mailto:${SUPPORT_EMAIL}?subject=Unsubscribe>`,
  "X-Entity-Ref-ID": crypto.randomUUID(), // stops Gmail folding separate notifications into one thread
});

/** Short, plain subjects: no line breaks, no runs of punctuation or shouting. */
const cleanSubject = (s: string) => s.replace(/\s+/g, " ").replace(/([!?])\1+/g, "$1").trim().slice(0, 140);

/**
 * The plain-text copy sent alongside the HTML. Emails with HTML only score worse with spam
 * filters, and some people read mail as text.
 */
export function htmlToText(html: string) {
  return html
    .replace(/<(style|script|title)[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, (_, href: string, label: string) => {
      const text = label.replace(/<[^>]+>/g, "").trim();
      const url = href.replace(/^mailto:/, "");
      return text && text !== url ? `${text}: ${url}` : url;
    })
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|tr|div|h[1-6]|li)>/gi, "\n")
    .replace(/<\/td>/gi, "  ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** The mailbox findMe signs in to and sends from: Outlook first, then Gmail. */
function smtpAccount() {
  const e = process.env;
  if (e.OUTLOOK_USER && e.OUTLOOK_PASSWORD) return { provider: "Outlook", user: e.OUTLOOK_USER, pass: e.OUTLOOK_PASSWORD, host: "smtp-mail.outlook.com" };
  if (e.GMAIL_USER && e.GMAIL_APP_PASSWORD) return { provider: "Gmail", user: e.GMAIL_USER, pass: e.GMAIL_APP_PASSWORD.replace(/\s/g, ""), host: "smtp.gmail.com" };
  return null;
}

let smtp: nodemailer.Transporter | null = null;

async function sendWithSmtp({ to, subject, html, text, replyTo }: Mail) {
  const { provider, user, pass, host } = smtpAccount()!;
  // Port 587 with STARTTLS works for both Outlook.com and Gmail.
  smtp ??= nodemailer.createTransport({ host, port: 587, secure: false, requireTLS: true, auth: { user, pass } });
  // The provider only vouches (SPF/DKIM) for mail from the account that signs in, so the From
  // address is always that account; EMAIL_FROM can only change the name shown. A different
  // address here is the most common reason mail lands in spam (Outlook rejects it outright).
  const name = (process.env.EMAIL_FROM ?? "").match(/^\s*"?([^"<]+?)"?\s*</)?.[1]?.trim() || "findMe";
  try {
    await smtp.sendMail({ from: { name, address: user }, to, subject, html, text, replyTo: replyTo.toLowerCase() === user.toLowerCase() ? undefined : replyTo, headers: headers() });
    return true;
  } catch (e) {
    console.error(`[email] ${provider} send failed:`, e);
    return false;
  }
}

async function sendWithResend({ to, subject, html, text, replyTo }: Mail) {
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject, html, text, reply_to: replyTo, headers: headers() }),
    });
    if (!res.ok) console.error(`[email] Resend error ${res.status}: ${await res.text()}`);
    return res.ok;
  } catch (e) {
    console.error("[email] send failed", e);
    return false;
  }
}

export type EmailExtras = {
  /** A quoted block, e.g. the client's message. */
  quote?: { from: string; text: string };
  /** Label/value rows, e.g. budget and service. */
  details?: [string, string][];
  /** Small note under the button. */
  footnote?: string;
};

/** A simple, branded, mobile-friendly email. */
export function emailLayout({ name, title, body, href, cta, quote, details, footnote }: { name: string; title: string; body: string; href: string; cta: string } & EmailExtras) {
  const url = /^(https?:|mailto:)/.test(href) ? href : `${APP_URL}${href}`;
  const quoteHtml = quote
    ? `<tr><td style="padding:16px 24px 0"><div style="border-left:3px solid #7c3aed;background:#f6f5fb;border-radius:8px;padding:12px 14px;font-size:15px;line-height:1.55;color:#0f0c1d;white-space:pre-wrap">${esc(quote.text)}</div><div style="padding-top:6px;font-size:13px;color:#77738b">from ${esc(quote.from)}</div></td></tr>`
    : "";
  const detailsHtml = details?.length
    ? `<tr><td style="padding:14px 24px 0"><table role="presentation" cellpadding="0" cellspacing="0" style="font-size:14px;color:#4a4660">${details
        .map(([k, v]) => `<tr><td style="padding:3px 16px 3px 0;color:#77738b">${esc(k)}</td><td style="padding:3px 0;font-weight:600;color:#0f0c1d">${esc(v)}</td></tr>`)
        .join("")}</table></td></tr>`
    : "";
  const footHtml = footnote ? `<tr><td style="padding:0 24px 22px;font-size:13px;color:#77738b">${esc(footnote)}</td></tr>` : "";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title></head><body style="margin:0;background:#f6f5fb;font-family:Segoe UI,Helvetica,Arial,sans-serif;color:#0f0c1d">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;border:1px solid #e9e6f2">
<tr><td style="padding:24px 24px 8px;font-size:20px;font-weight:800;letter-spacing:-0.3px">find<span style="color:#7c3aed">Me</span></td></tr>
<tr><td style="padding:8px 24px 0;font-size:15px;color:#4a4660">Hi ${esc(name.split(" ")[0] || "there")},</td></tr>
<tr><td style="padding:8px 24px 0;font-size:18px;font-weight:700">${esc(title)}</td></tr>
<tr><td style="padding:8px 24px 0;font-size:15px;line-height:1.55;color:#4a4660">${esc(body)}</td></tr>
${quoteHtml}${detailsHtml}
<tr><td style="padding:20px 24px ${footnote ? "12px" : "24px"}"><a href="${esc(url)}" style="display:inline-block;background:#6230f0;color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;padding:12px 22px;border-radius:999px">${esc(cta)}</a></td></tr>
${footHtml}
</table>
<p style="max-width:520px;font-size:12px;color:#77738b;line-height:1.5;margin:14px auto 0">Questions, complaints or verification? Reply to this email or write to <a href="mailto:${SUPPORT_EMAIL}" style="color:#6230f0">${SUPPORT_EMAIL}</a>.<br>You're getting this because you have a findMe account. findMe will never ask for your password, OTP or bank PIN.<br>findMe is brought to you by Radius Technology.</p>
</td></tr></table></body></html>`;
}
