// One-time Microsoft sign-in so findMe can send email from its Outlook account.
// Microsoft no longer lets apps send from Outlook.com with a password, so findMe signs in with
// Microsoft instead. Run: node scripts/outlook-login.mjs
// Needs OUTLOOK_USER and OUTLOOK_CLIENT_ID in .env.local. It saves OUTLOOK_REFRESH_TOKEN there
// (copy that value to Vercel) and sends a test email to the Outlook inbox.
import { readFileSync, writeFileSync } from "node:fs";
import nodemailer from "nodemailer";

const ENV = new URL("../.env.local", import.meta.url);
const env = readFileSync(ENV, "utf8");
for (const line of env.split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z_]+)\s*=\s*"?(.*?)"?\s*$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
}
const user = process.env.OUTLOOK_USER, clientId = process.env.OUTLOOK_CLIENT_ID;
if (!user || !clientId) { console.error("Add OUTLOOK_USER and OUTLOOK_CLIENT_ID to .env.local first."); process.exit(1); }

const BASE = "https://login.microsoftonline.com/consumers/oauth2/v2.0";
const SCOPE = "https://outlook.office.com/SMTP.Send offline_access";
const post = async (url, body) => (await fetch(url, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(body) })).json();

const code = await post(`${BASE}/devicecode`, { client_id: clientId, scope: SCOPE });
if (!code.device_code) { console.error("Microsoft refused:", code.error_description ?? code); process.exit(1); }
console.log(`\n1. Open ${code.verification_uri}\n2. Enter the code: ${code.user_code}\n3. Sign in as ${user} and accept.\n\nWaiting for you to sign in...`);

let token;
for (const end = Date.now() + code.expires_in * 1000; Date.now() < end; ) {
  await new Promise((r) => setTimeout(r, (code.interval ?? 5) * 1000));
  const t = await post(`${BASE}/token`, { client_id: clientId, grant_type: "urn:ietf:params:oauth:grant-type:device_code", device_code: code.device_code });
  if (t.access_token) { token = t; break; }
  if (t.error !== "authorization_pending" && t.error !== "slow_down") { console.error("Sign-in failed:", t.error_description ?? t.error); process.exit(1); }
}
if (!token?.refresh_token) { console.error("Sign-in timed out. Run the script again."); process.exit(1); }

const line = `OUTLOOK_REFRESH_TOKEN=${token.refresh_token}`;
writeFileSync(ENV, /^OUTLOOK_REFRESH_TOKEN=.*$/m.test(env) ? env.replace(/^OUTLOOK_REFRESH_TOKEN=.*$/m, line) : `${env.replace(/\s*$/, "")}\n${line}\n`);
console.log("Signed in. Saved OUTLOOK_REFRESH_TOKEN in .env.local.");

const t = nodemailer.createTransport({ host: "smtp-mail.outlook.com", port: 587, secure: false, requireTLS: true, auth: { type: "OAuth2", user, accessToken: token.access_token } });
try {
  const info = await t.sendMail({ from: { name: "findMe", address: user }, to: user, subject: "findMe test email", text: "If you can read this, findMe can send email from Outlook." });
  console.log("Test email sent:", info.response);
} catch (e) {
  console.error("Test email FAILED:", e.responseCode ?? "", e.response ?? e.message);
  process.exit(1);
}
