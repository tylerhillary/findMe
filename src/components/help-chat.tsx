"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Bot, Headset, Loader2, MessageCircleQuestion, Send, X } from "lucide-react";
import { getChatAction, sendChatAction, startAgentChatAction, type ChatMessage } from "@/app/chat-actions";
import { STARTERS, answer, wantsAgent, type Faq } from "@/lib/faq";
import { Input, btn, cn } from "./ui";

type BotLine = { from: "user" | "bot"; text: string; faq?: Faq; offerAgent?: boolean };
type Saved = { id: string; token: string; seen: number };

const KEY = "findme:chat";
const noSubscribe = () => () => {};
const readSaved = (): Saved | null => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return v && typeof v.id === "string" && typeof v.token === "string" ? v : null;
  } catch {
    return null;
  }
};
const writeSaved = (v: Saved | null) => {
  try {
    if (v) localStorage.setItem(KEY, JSON.stringify(v));
    else localStorage.removeItem(KEY);
  } catch {}
};

/**
 * findMe help chat. The bot answers common questions instantly from the FAQ list (on the
 * device, no waiting). "Talk to an agent" hands over to the findMe team, who reply from
 * /admin/support; their replies appear here and arrive by email.
 */
export function HelpChat() {
  const pathname = usePathname();
  const params = useSearchParams();
  // Links in emails ("Open the chat") come back with ?chat=1, which opens it until closed.
  const [openState, setOpen] = useState<boolean | null>(null);
  const open = openState ?? params.get("chat") === "1";
  const openRef = useRef(open);
  useEffect(() => {
    openRef.current = open;
  }, [open]);
  const [lines, setLines] = useState<BotLine[]>([
    { from: "bot", text: "Hi! I'm the findMe assistant. Ask me anything about findMe, or pick a question below." },
  ]);
  const [text, setText] = useState("");
  const [askAgent, setAskAgent] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [chat, setChat] = useState<{ status: string; messages: ChatMessage[] } | null>(null);
  // The agent chat this browser has open, if any (kept on the device).
  const stored = useSyncExternalStore(
    noSubscribe,
    () => {
      try {
        return localStorage.getItem(KEY) ?? "";
      } catch {
        return "";
      }
    },
    () => "",
  );
  const [saved, setSavedState] = useState<Saved | null>(null);
  const active = saved ?? (stored ? readSaved() : null);
  const end = useRef<HTMLDivElement>(null);

  const setSaved = (v: Saved | null) => {
    writeSaved(v);
    setSavedState(v);
  };

  const poll = useCallback(async () => {
    if (!active) return;
    const c = await getChatAction(active.id, active.token).catch(() => null);
    if (!c) return setSaved(null);
    setChat(c);
    // Open on screen: the agent's replies count as seen (no unread dot).
    const agentReplies = c.messages.filter((m) => m.from === "agent").length;
    if (openRef.current && agentReplies > (active.seen ?? 0)) setSaved({ ...active, seen: agentReplies });
  }, [active?.id, active?.token, active?.seen]); // eslint-disable-line react-hooks/exhaustive-deps

  // Agent chat: check for replies, often while open, now and then while closed (for the unread dot).
  useEffect(() => {
    if (!active) return;
    const first = setTimeout(poll, 0);
    const t = setInterval(poll, open ? 4000 : 30000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [active?.id, open, poll]); // eslint-disable-line react-hooks/exhaustive-deps

  const agentCount = chat?.messages.filter((m) => m.from === "agent").length ?? 0;
  const unread = !open && !!active && agentCount > (active.seen ?? 0);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [lines, chat?.messages.length, askAgent, open]);

  if (pathname.startsWith("/admin")) return null;

  function ask(q: string) {
    const question = q.trim();
    if (!question) return;
    setText("");
    if (wantsAgent(question)) {
      setLines((l) => [...l, { from: "user", text: question }, { from: "bot", text: "Sure. Someone from the findMe team will reply here.", offerAgent: true }]);
      setAskAgent(true);
      return;
    }
    const f = answer(question);
    setLines((l) => [
      ...l,
      { from: "user", text: question },
      f
        ? { from: "bot", text: f.a, faq: f }
        : { from: "bot", text: "I'm not sure about that one. Someone from the findMe team can help: tap \"Talk to an agent\".", offerAgent: true },
    ]);
  }

  async function startAgent(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const lastQuestion = [...lines].reverse().find((l) => l.from === "user")?.text ?? "";
    const res = await startAgentChatAction({
      name,
      email,
      transcript: lines.slice(1).map((l) => ({ from: l.from, text: l.text })),
      message: text.trim() && text.trim() !== lastQuestion ? text.trim() : "",
    }).catch(() => ({ error: "Couldn't reach findMe. Check your connection and try again." }));
    setBusy(false);
    if ("error" in res && res.error) return setError(res.error);
    if ("id" in res && res.id && res.token) {
      setText("");
      setAskAgent(false);
      setSaved({ id: res.id, token: res.token, seen: 0 });
    }
  }

  async function sendToAgent(e: React.FormEvent) {
    e.preventDefault();
    const msg = text.trim();
    if (!msg || !active) return;
    setText("");
    setChat((c) => c && { ...c, messages: [...c.messages, { from: "user", text: msg, at: Date.now() }] });
    const res = await sendChatAction(active.id, active.token, msg).catch(() => ({ error: "Not sent. Try again." }));
    if ("error" in res && res.error) setError(res.error);
    poll();
  }

  const inAgentChat = !!active;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(!open);
          if (!open && active && agentCount > (active.seen ?? 0)) setSaved({ ...active, seen: agentCount });
        }}
        aria-label={open ? "Close help chat" : "Help chat"}
        aria-expanded={open}
        className={cn(
          "fixed right-4 z-[90] grid size-14 place-items-center rounded-full bg-ink text-white shadow-lift transition hover:scale-105 active:scale-95 sm:right-6",
          "bottom-[calc(5.75rem+env(safe-area-inset-bottom))] lg:bottom-6",
        )}
      >
        {open ? <X className="size-6" /> : <MessageCircleQuestion className="size-6" />}
        {unread && <span className="absolute right-0.5 top-0.5 size-3.5 rounded-full bg-coral-500 ring-2 ring-white" aria-label="New reply" />}
      </button>

      <AnimatePresence>
        {open && (
          <motion.section
            role="dialog"
            aria-label="findMe help"
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className={cn(
              "fixed inset-x-3 z-[90] flex max-h-[min(640px,calc(100dvh-10rem))] flex-col overflow-hidden rounded-3xl border border-line bg-white shadow-lift sm:inset-x-auto sm:right-6 sm:w-[380px]",
              "bottom-[calc(10.25rem+env(safe-area-inset-bottom))] lg:bottom-24",
            )}
          >
            <header className="flex items-center gap-3 border-b border-line bg-ink px-4 py-3.5 text-white">
              <span className="grid size-9 place-items-center rounded-xl bg-white/10">{inAgentChat ? <Headset className="size-[18px]" /> : <Bot className="size-[18px]" />}</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold">findMe help</p>
                <p className="text-xs text-white/70">
                  {!inAgentChat ? "Instant answers · agents on hand" : chat?.status === "waiting" ? "Waiting for an agent…" : chat?.status === "closed" ? "Chat closed · write to reopen" : "Chatting with the findMe team"}
                </p>
              </div>
              {inAgentChat && (
                <button type="button" onClick={() => { setSaved(null); setChat(null); }} className="rounded-full px-2.5 py-1 text-xs font-semibold text-white/80 hover:bg-white/10 hover:text-white">
                  New chat
                </button>
              )}
            </header>

            <div className="flex-1 space-y-3 overflow-y-auto bg-canvas px-3.5 py-4" aria-live="polite">
              {!inAgentChat ? (
                <>
                  {lines.map((l, i) => (
                    <Bubble key={i} from={l.from}>
                      <p className="whitespace-pre-wrap">{l.text}</p>
                      {l.faq?.link && (
                        <Link href={l.faq.link.href} onClick={() => setOpen(false)} className="mt-2 inline-flex items-center gap-1 text-[13px] font-semibold text-brand-700 hover:underline">
                          {l.faq.link.label} <ArrowRight className="size-3.5" />
                        </Link>
                      )}
                      {l.from === "bot" && (l.faq || l.offerAgent) && !askAgent && (
                        <button type="button" onClick={() => setAskAgent(true)} className="mt-2 block text-[12.5px] font-semibold text-ink-soft underline-offset-2 hover:text-ink hover:underline">
                          {l.faq ? "Still need help? Talk to an agent" : "Talk to an agent"}
                        </button>
                      )}
                    </Bubble>
                  ))}
                  {lines.length === 1 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {STARTERS.map((f) => (
                        <button key={f.id} type="button" onClick={() => ask(f.q)} className="rounded-full border border-line bg-white px-3 py-1.5 text-[12.5px] font-medium text-ink-soft transition hover:border-brand-300 hover:text-brand-700">
                          {f.q}
                        </button>
                      ))}
                      <button type="button" onClick={() => setAskAgent(true)} className="rounded-full border border-ink/15 bg-white px-3 py-1.5 text-[12.5px] font-semibold text-ink transition hover:border-ink/40">
                        Talk to an agent
                      </button>
                    </div>
                  )}
                  {askAgent && (
                    <form onSubmit={startAgent} className="space-y-2 rounded-2xl border border-line bg-white p-3">
                      <p className="text-[13px] font-semibold">Talk to the findMe team</p>
                      <p className="text-xs text-muted">We reply here, and by email in case you leave the site.</p>
                      <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="name" maxLength={80} className="h-10" />
                      <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email" type="email" autoComplete="email" maxLength={120} className="h-10" />
                      {error && <p className="text-xs text-red-600">{error}</p>}
                      <div className="flex gap-2">
                        <button type="button" onClick={() => setAskAgent(false)} className={btn("ghost", "sm")}>Cancel</button>
                        <button disabled={busy} className={cn(btn("primary", "sm"), "flex-1")}>
                          {busy ? <Loader2 className="size-4 animate-spin" /> : <><Headset className="size-4" /> Connect me</>}
                        </button>
                      </div>
                    </form>
                  )}
                </>
              ) : (
                <>
                  {(chat?.messages ?? []).map((m, i) => (
                    <Bubble key={i} from={m.from === "user" ? "user" : "bot"} agent={m.from === "agent" ? m.agent ?? "findMe" : undefined}>
                      <p className="whitespace-pre-wrap">{m.text}</p>
                    </Bubble>
                  ))}
                  {chat?.status === "waiting" && (
                    <p className="text-center text-xs text-muted">Someone from findMe will reply soon. You&apos;ll also get the answer by email.</p>
                  )}
                  {!chat && <div className="skeleton h-16 rounded-2xl" />}
                </>
              )}
              <div ref={end} />
            </div>

            {!askAgent && (
              <form onSubmit={inAgentChat ? sendToAgent : (e) => { e.preventDefault(); ask(text); }} className="flex items-center gap-2 border-t border-line bg-white p-2.5">
                <input
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  maxLength={1000}
                  placeholder={inAgentChat ? "Write to the findMe team…" : "Ask a question…"}
                  aria-label="Message"
                  className="h-11 min-w-0 flex-1 rounded-full bg-canvas px-4 text-[15px] outline-none ring-brand-200 focus:ring-2"
                />
                <button aria-label="Send" disabled={!text.trim()} className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-600 text-white transition hover:bg-brand-700 disabled:opacity-40">
                  <Send className="size-4" />
                </button>
              </form>
            )}
            {inAgentChat && error && <p className="bg-white px-4 pb-2 text-xs text-red-600">{error}</p>}
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}

function Bubble({ from, agent, children }: { from: "user" | "bot"; agent?: string; children: React.ReactNode }) {
  const mine = from === "user";
  return (
    <div className={cn("flex", mine ? "justify-end" : "justify-start")}>
      <div className={cn("max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[14px] leading-relaxed", mine ? "rounded-br-md bg-brand-600 text-white" : "rounded-bl-md border border-line bg-white text-ink")}>
        {agent && <p className="mb-0.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700">{agent} · findMe team</p>}
        {children}
      </div>
    </div>
  );
}
