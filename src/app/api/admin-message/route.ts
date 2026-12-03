import { after } from "next/server";
import { db } from "@/lib/firebase-admin";
import { redeemAdminPass } from "@/lib/admin-pass";
import { emailConfigured, emailLayout, sendEmail } from "@/lib/email";
import type { UserDoc } from "@/lib/schema";

/**
 * The admin panel's Messages page calls this after it posts a message under people's bell, so the
 * same message also reaches their email from findMe's official mailbox. Needs a one-time admin pass
 * (see lib/admin-pass.ts). Answers at once with how many will be emailed; the sending happens after.
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { pass?: unknown; userIds?: unknown; title?: unknown; body?: unknown; link?: unknown } | null;
  if (!(await redeemAdminPass(body?.pass))) return new Response(null, { status: 401 });

  const title = String(body?.title ?? "").trim().slice(0, 120);
  const text = String(body?.body ?? "").trim().slice(0, 1000);
  const link = String(body?.link ?? "").startsWith("/") ? String(body?.link).slice(0, 200) : "/dashboard";
  const ids = Array.isArray(body?.userIds) ? [...new Set(body.userIds.filter((x): x is string => typeof x === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(x)))].slice(0, 5000) : [];
  if (!title || !text || !ids.length) return Response.json({ error: "Nothing to send." }, { status: 400 });
  if (!emailConfigured()) return Response.json({ ok: true, emailing: 0, configured: false });

  const users = db().collection("users");
  const people: { email: string; name: string }[] = [];
  for (let i = 0; i < ids.length; i += 300) {
    const snaps = await db().getAll(...ids.slice(i, i + 300).map((id) => users.doc(id)), { fieldMask: ["email", "name"] });
    for (const s of snaps) {
      const u = s.data() as Pick<UserDoc, "email" | "name"> | undefined;
      if (u?.email) people.push({ email: u.email, name: u.name ?? "" });
    }
  }

  after(async () => {
    let sent = 0;
    // A few at a time, so a big send doesn't trip the mailbox's rate limit. findMe's inbox gets one
    // copy (with the first email), not one per person.
    for (let i = 0; i < people.length; i += 4) {
      const results = await Promise.all(
        people.slice(i, i + 4).map((p, j) =>
          sendEmail({
            to: p.email,
            subject: title,
            html: emailLayout({ name: p.name, title, body: text, href: link, cta: "Open findMe" }),
            copyInbox: i + j === 0,
          }).catch(() => false),
        ),
      );
      sent += results.filter(Boolean).length;
    }
    console.info(`[admin-message] emailed ${sent} of ${people.length}: "${title}"`);
  });

  return Response.json({ ok: true, emailing: people.length, configured: true });
}
