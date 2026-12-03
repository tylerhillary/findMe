import "server-only";
import nodemailer from "nodemailer";
import { SUPPORT_EMAIL } from "./company";
import { db } from "./firebase-admin";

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
 *  - Outlook: OUTLOOK_USER + OUTLOOK_CLIENT_ID + OUTLOOK_REFRESH_TOKEN (findMe's official
 *    Outlook.com account, signed in with Microsoft once by `node scripts/outlook-login.mjs`).
 *    Microsoft turned off password sign-in for Outlook.com mailboxes, so OUTLOOK_PASSWORD only
 *    works for the rare mailbox that still allows it. Free, no domain needed.
 *  - Gmail: GMAIL_USER + GMAIL_APP_PASSWORD (a Google "app password", not your normal password).
 *  - Resend: RESEND_API_KEY + EMAIL_FROM (needs a domain you own).
 * With neither, it does nothing and the app relies on in-app notifications.
 */
/** True when an email service (Outlook, Gmail or Resend) is set up. */
export const emailConfigured = () =>
  !!(smtpAccount() || (process.env.RESEND_API_KEY && process.env.EMAIL_FROM));

/**
 * Sends one email. Replies go to findMe's official inbox unless `replyTo` says otherwise (a
 * customer's message to findMe is answered by replying straight to the customer).
 */
export async function sendEmail({ to, subject, html, replyTo = SUPPORT_EMAIL, copyInbox = true }: { to: string; subject: string; html: string; replyTo?: string; copyInbox?: boolean }): Promise<boolean> {
  // findMe's official inbox gets a hidden copy of everything sent to customers, so the team can see
  // every message that went out (a message to many people copies it once, not once per person).
  const bcc = !copyInbox || to.toLowerCase() === SUPPORT_EMAIL ? undefined : SUPPORT_EMAIL;
  const mail: Mail = { to, bcc, subject: cleanSubject(subject), html, text: htmlToText(html), replyTo };
  if (smtpAccount()) return sendWithSmtp(mail);
  if (process.env.RESEND_API_KEY && process.env.EMAIL_FROM) return sendWithResend(mail);
  console.info(`[email] skipped (no email service configured): "${subject}"`);
  return false;
}

type Mail = { to: string; bcc?: string; subject: string; html: string; text: string; replyTo: string };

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

type SmtpAccount = { provider: string; user: string; host: string } & ({ pass: string } | { oauth: true });

/** The mailbox findMe signs in to and sends from: Outlook first, then Gmail. */
function smtpAccount(): SmtpAccount | null {
  const e = process.env;
  const outlook = "smtp-mail.outlook.com";
  if (e.OUTLOOK_USER && e.OUTLOOK_CLIENT_ID && e.OUTLOOK_REFRESH_TOKEN) return { provider: "Outlook", user: e.OUTLOOK_USER, host: outlook, oauth: true };
  if (e.OUTLOOK_USER && e.OUTLOOK_PASSWORD) return { provider: "Outlook", user: e.OUTLOOK_USER, host: outlook, pass: e.OUTLOOK_PASSWORD };
  if (e.GMAIL_USER && e.GMAIL_APP_PASSWORD) return { provider: "Gmail", user: e.GMAIL_USER, host: "smtp.gmail.com", pass: e.GMAIL_APP_PASSWORD.replace(/\s/g, "") };
  return null;
}

const MS_TOKEN_URL = "https://login.microsoftonline.com/consumers/oauth2/v2.0/token";
const MS_SCOPE = "https://outlook.office.com/SMTP.Send offline_access";
let msToken: { value: string; expires: number } | null = null;

/**
 * A short-lived Microsoft access token for sending from the Outlook account. Microsoft hands out a
 * new refresh token each time; it's kept in Firestore (config/outlook) so the sign-in never runs out
 * as long as findMe sends at least one email every 90 days. OUTLOOK_REFRESH_TOKEN is the first one.
 */
async function outlookAccessToken() {
  if (msToken && msToken.expires > Date.now() + 60_000) return msToken.value;
  const doc = db().collection("config").doc("outlook");
  const saved = (await doc.get()).data()?.refreshToken as string | undefined;
  const tryToken = async (refreshToken: string) => {
    const res = await fetch(MS_TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: process.env.OUTLOOK_CLIENT_ID!, grant_type: "refresh_token", refresh_token: refreshToken, scope: MS_SCOPE }),
    });
    const json = (await res.json()) as { access_token?: string; refresh_token?: string; expires_in?: number; error_description?: string };
    if (!res.ok || !json.access_token) throw new Error(`Microsoft sign-in failed: ${json.error_description ?? res.status}`);
    return json;
  };
  // The saved token is the newest; fall back to the one in Vercel if it was replaced by a fresh sign-in.
  const json = saved ? await tryToken(saved).catch(() => tryToken(process.env.OUTLOOK_REFRESH_TOKEN!)) : await tryToken(process.env.OUTLOOK_REFRESH_TOKEN!);
  if (json.refresh_token) await doc.set({ refreshToken: json.refresh_token, updatedAt: Date.now() }).catch((e) => console.error("[email] couldn't save Outlook token:", e));
  msToken = { value: json.access_token!, expires: Date.now() + (json.expires_in ?? 3600) * 1000 };
  return msToken.value;
}

let smtp: nodemailer.Transporter | null = null;

async function sendWithSmtp({ to, bcc, subject, html, text, replyTo }: Mail) {
  const account = smtpAccount()!;
  const { provider, user, host } = account;
  // The provider only vouches (SPF/DKIM) for mail from the account that signs in, so the From
  // address is always that account; EMAIL_FROM can only change the name shown. A different
  // address here is the most common reason mail lands in spam (Outlook rejects it outright).
  const name = (process.env.EMAIL_FROM ?? "").match(/^\s*"?([^"<]+?)"?\s*</)?.[1]?.trim() || "findMe";
  try {
    // Port 587 with STARTTLS works for both Outlook.com and Gmail. With Microsoft sign-in the
    // access token changes every hour, so that connection is made fresh for each email.
    const transport =
      "oauth" in account
        ? nodemailer.createTransport({ host, port: 587, secure: false, requireTLS: true, auth: { type: "OAuth2", user, accessToken: await outlookAccessToken() } })
        : (smtp ??= nodemailer.createTransport({ host, port: 587, secure: false, requireTLS: true, auth: { user, pass: account.pass } }));
    await transport.sendMail({ from: { name, address: user }, to, bcc, subject, html, text, replyTo: replyTo.toLowerCase() === user.toLowerCase() ? undefined : replyTo, headers: headers() });
    return true;
  } catch (e) {
    console.error(`[email] ${provider} send failed:`, e);
    return false;
  }
}

async function sendWithResend({ to, bcc, subject, html, text, replyTo }: Mail) {
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to, bcc, subject, html, text, reply_to: replyTo, headers: headers() }),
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
