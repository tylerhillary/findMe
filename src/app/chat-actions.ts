"use server";

import { randomBytes, timingSafeEqual } from "node:crypto";
import { refresh } from "next/cache";
import { after } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { db } from "@/lib/firebase-admin";
import { getCurrentUser, requireUser } from "@/lib/auth";
import { emailAdmins, isAdmin, notifyAdminsInApp } from "@/lib/admin";
import { APP_URL, emailLayout, sendEmail } from "@/lib/email";

/**
 * Support chat: the FAQ bot answers on the visitor's device; these actions take over when they
 * ask for a person. A chat lives in chats/{id}; the visitor proves it's theirs with a random token
 * kept in their browser, and findMe's admins answer from /admin/support.
 */
export type ChatMessage = { from: "user" | "bot" | "agent"; text: string; at: number; agent?: string };
export type ChatDoc = {
  token: string;
  userId: string | null;
  name: string;
  email: string;
  status: "waiting" | "open" | "closed";
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
};
export type ChatView = { status: ChatDoc["status"]; messages: ChatMessage[] };

const chats = () => db().collection("chats");
const MAX_MESSAGES = 300;
const clean = (s: unknown, max: number) => String(s ?? "").trim().replace(/\s+\n/g, "\n").slice(0, max);
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** The chat, if the token matches. */
async function loadChat(id: unknown, token: unknown) {
  const ref = chats().doc(clean(id, 64));
  if (!ref.id || ref.id.includes("/")) return null;
  const c = (await ref.get()).data() as ChatDoc | undefined;
  const t = Buffer.from(String(token ?? ""));
  if (!c || t.length !== c.token.length || !timingSafeEqual(t, Buffer.from(c.token))) return null;
  return { ref, c };
}

/** Visitor asked for an agent: open a chat with what they've asked the bot so far, and alert the team. */
export async function startAgentChatAction(input: { name: string; email: string; transcript: { from: "user" | "bot"; text: string }[]; message: string }): Promise<{ id?: string; token?: string; error?: string }> {
  const user = await getCurrentUser();
  const name = clean(input.name, 80) || user?.name || "";
  const email = (clean(input.email, 120) || user?.email || "").toLowerCase();
  const message = clean(input.message, 1000);
  if (name.length < 2) return { error: "Tell us your name." };
  if (!EMAIL_RE.test(email)) return { error: "Add your email so we can reply if you leave the site." };
  const now = Date.now();
  const earlier: ChatMessage[] = (Array.isArray(input.transcript) ? input.transcript : [])
    .slice(-20)
    .map((m, i) => ({ from: m.from === "bot" ? "bot" : "user", text: clean(m.text, 1000), at: now - (20 - i) }))
    .filter((m) => m.text) as ChatMessage[];
  const messages: ChatMessage[] = [...earlier, ...(message ? [{ from: "user" as const, text: message, at: now }] : [])];
  const token = randomBytes(24).toString("hex");
  const ref = await chats().add({ token, userId: user?.id ?? null, name, email, status: "waiting", messages, createdAt: now, updatedAt: now } satisfies ChatDoc);

  const last = [...messages].reverse().find((m) => m.from === "user")?.text ?? "(no message yet)";
  after(() =>
    emailAdmins({
      subject: `Chat: ${name} wants to talk to an agent`,
      title: `${name} is waiting in the support chat`,
      body: "Someone asked the findMe chatbot for a person. Open Support in admin to reply; they see your answer in the chat straight away, and by email.",
      href: `/admin/support#${ref.id}`,
      cta: "Open the chat",
      details: [["Name", name], ["Email", email], ["Account", user ? "Signed in" : "Visitor"]],
      quote: { from: name, text: last },
      replyTo: email,
    }).catch((e) => console.error("[findMe] chat email failed:", e)),
  );
  return { id: ref.id, token };
}

/** Visitor sends a message in an agent chat. A closed chat opens again. */
export async function sendChatAction(id: string, token: string, text: string): Promise<{ ok?: true; error?: string }> {
  const found = await loadChat(id, token);
  if (!found) return { error: "This chat has ended. Start a new one." };
  const msg = clean(text, 1000);
  if (!msg) return { error: "Type a message." };
  if (found.c.messages.length >= MAX_MESSAGES) return { error: `This chat is full. Email us at the address on the Contact page.` };
  const now = Date.now();
  const reopened = found.c.status === "closed";
  await found.ref.update({ messages: FieldValue.arrayUnion({ from: "user", text: msg, at: now } satisfies ChatMessage), status: reopened ? "waiting" : found.c.status, updatedAt: now });
  after(async () => {
    await notifyAdminsInApp(`Chat: ${found.c.name}`, msg.slice(0, 140), `/admin/support#${found.ref.id}`).catch(() => {});
    if (reopened) {
      await emailAdmins({
        subject: `Chat reopened: ${found.c.name}`,
        title: `${found.c.name} wrote again in a closed chat`,
        body: "Open Support in admin to reply.",
        href: `/admin/support#${found.ref.id}`,
        cta: "Open the chat",
        quote: { from: found.c.name, text: msg },
        replyTo: found.c.email,
      }).catch(() => {});
    }
  });
  return { ok: true };
}

/** The visitor's chat, for the widget to show agent replies as they come. */
export async function getChatAction(id: string, token: string): Promise<ChatView | null> {
  const found = await loadChat(id, token);
  return found && { status: found.c.status, messages: found.c.messages };
}

async function requireAdmin() {
  const user = await requireUser("/admin/support");
  if (!(await isAdmin(user.id, user.email))) throw new Error("Only admins can do this.");
  return user;
}

/** Agent (admin) answers. The visitor sees it in the chat, and gets it by email too. */
export async function agentReplyAction(id: string, text: string): Promise<{ ok?: true; error?: string }> {
  let admin;
  try {
    admin = await requireAdmin();
  } catch (e) {
    return { error: (e as Error).message };
  }
  const ref = chats().doc(clean(id, 64));
  const c = (await ref.get()).data() as ChatDoc | undefined;
  if (!c) return { error: "Chat not found." };
  const msg = clean(text, 2000);
  if (!msg) return { error: "Type a reply." };
  const agent = admin.name.split(" ")[0] || "findMe";
  const now = Date.now();
  await ref.update({ messages: FieldValue.arrayUnion({ from: "agent", text: msg, at: now, agent } satisfies ChatMessage), status: "open", updatedAt: now });
  after(() =>
    sendEmail({
      to: c.email,
      subject: "findMe replied to your chat",
      html: emailLayout({
        name: c.name.split(" ")[0],
        title: `${agent} from findMe replied`,
        body: "Here's the answer to your question. You can reply to this email, or carry on in the chat on findMe.",
        href: `${APP_URL}/?chat=1`,
        cta: "Open the chat",
        quote: { from: `${agent}, findMe`, text: msg },
      }),
    }).catch(() => {}),
  );
  refresh();
  return { ok: true };
}

/** Agent marks a chat as dealt with. It opens again if the visitor writes. */
export async function closeChatAction(id: string): Promise<{ ok?: true; error?: string }> {
  try {
    await requireAdmin();
  } catch (e) {
    return { error: (e as Error).message };
  }
  const ref = chats().doc(clean(id, 64));
  const now = Date.now();
  await ref.update({ status: "closed", updatedAt: now, messages: FieldValue.arrayUnion({ from: "bot", text: "This chat was closed by findMe. Write here any time to open it again.", at: now } satisfies ChatMessage) });
  refresh();
  return { ok: true };
}
