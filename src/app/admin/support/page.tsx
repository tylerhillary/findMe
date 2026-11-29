import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Bot, Headset, Inbox, Mail, User } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { requireUser } from "@/lib/auth";
import { isAdmin } from "@/lib/admin";
import { db } from "@/lib/firebase-admin";
import { getNow } from "@/lib/queries";
import { cn } from "@/components/ui";
import type { ChatDoc } from "@/app/chat-actions";
import { AdminNav } from "../admin-nav";
import { ChatControls } from "./chat-controls";

export const metadata: Metadata = { title: "Support · Admin", robots: { index: false } };

export default function AdminSupportPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        <Suspense fallback={<div className="skeleton h-64 rounded-2xl" />}>
          <Content />
        </Suspense>
      </main>
    </>
  );
}

function ago(ts: number, now: number) {
  const m = Math.max(1, Math.round((now - ts) / 60000));
  return m < 60 ? `${m}m ago` : m < 1440 ? `${Math.floor(m / 60)}h ago` : `${Math.floor(m / 1440)}d ago`;
}

const GROUPS = [
  { status: "waiting", title: "Waiting for an agent", tone: "bg-amber-50 text-amber-800 ring-amber-200" },
  { status: "open", title: "In conversation", tone: "bg-sky-50 text-sky-800 ring-sky-200" },
  { status: "closed", title: "Closed", tone: "bg-zinc-100 text-zinc-600 ring-zinc-200" },
] as const;

async function Content() {
  const user = await requireUser("/admin/support");
  if (!(await isAdmin(user.id, user.email))) notFound();
  const now = await getNow();
  const snap = await db().collection("chats").orderBy("updatedAt", "desc").limit(150).get();
  const chats = snap.docs.map((d) => ({ id: d.id, ...(d.data() as ChatDoc) }));

  return (
    <div>
      <AdminNav current="/admin/support" />
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-600">Admin</p>
      <h1 className="mt-1 font-display text-[1.6rem] font-extrabold tracking-tight sm:text-3xl">Support chats</h1>
      <p className="mt-1 text-sm text-muted">People who asked the findMe chatbot for a person. Your reply shows in their chat at once and goes to their email.</p>

      {chats.length === 0 && (
        <div className="mt-8 rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
          <Inbox className="mx-auto size-7 text-brand-500" />
          <p className="mt-2 font-semibold">No chats yet</p>
          <p className="text-sm text-muted">When someone taps &ldquo;Talk to an agent&rdquo; in the help chat, it appears here and you get an email.</p>
        </div>
      )}

      {GROUPS.map((g) => {
        const list = chats.filter((c) => c.status === g.status);
        if (!list.length) return null;
        return (
          <section key={g.status} className="mt-8">
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted">{g.title} ({list.length})</h2>
            <ul className="mt-3 space-y-3">
              {list.map((c) => (
                <li key={c.id} id={c.id} className={cn("card scroll-mt-24 rounded-2xl p-4 sm:p-5", c.status === "closed" && "opacity-80")}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold">{c.name}</p>
                      <p className="flex items-center gap-1 text-xs text-muted">
                        <Mail className="size-3.5" /> <a href={`mailto:${c.email}`} className="hover:underline">{c.email}</a> · {c.userId ? "has an account" : "visitor"} · {ago(c.updatedAt, now)}
                      </p>
                    </div>
                    <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-inset", g.tone)}>{g.title}</span>
                  </div>

                  <ol className="mt-3 max-h-96 space-y-2 overflow-y-auto rounded-xl bg-canvas p-3">
                    {c.messages.map((m, i) => (
                      <li key={i} className={cn("flex gap-2", m.from === "agent" && "flex-row-reverse")}>
                        <span className={cn("mt-0.5 grid size-6 shrink-0 place-items-center rounded-full", m.from === "user" ? "bg-brand-100 text-brand-700" : m.from === "agent" ? "bg-emerald-100 text-emerald-700" : "bg-zinc-200 text-zinc-600")}>
                          {m.from === "user" ? <User className="size-3.5" /> : m.from === "agent" ? <Headset className="size-3.5" /> : <Bot className="size-3.5" />}
                        </span>
                        <div className={cn("max-w-[80%] rounded-xl px-3 py-2 text-sm", m.from === "agent" ? "bg-emerald-600 text-white" : m.from === "bot" ? "border border-line bg-white text-ink-soft" : "bg-white text-ink ring-1 ring-line")}>
                          <p className="whitespace-pre-wrap">{m.text}</p>
                          <p className={cn("mt-1 text-[11px]", m.from === "agent" ? "text-white/75" : "text-muted")}>
                            {m.from === "user" ? c.name.split(" ")[0] : m.from === "agent" ? m.agent ?? "findMe" : "Bot"} · {ago(m.at, now)}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>

                  <ChatControls id={c.id} closed={c.status === "closed"} firstName={c.name.split(" ")[0]} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
