"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { agentReplyAction, closeChatAction } from "@/app/chat-actions";
import { Textarea, btn, cn } from "@/components/ui";

/** Agent's reply box and "Close chat" for one support chat. */
export function ChatControls({ id, closed, firstName }: { id: string; closed: boolean; firstName: string }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const send = () =>
    start(async () => {
      setError("");
      const res = await agentReplyAction(id, text);
      if (res.error) setError(res.error);
      else setText("");
    });

  return (
    <div className="mt-3">
      <Textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        maxLength={2000}
        placeholder={`Reply to ${firstName}…`}
        className="min-h-20"
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && text.trim()) send();
        }}
      />
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted">They see it in the chat and get it by email. Ctrl+Enter sends.</p>
        <div className="flex gap-2">
          {!closed && (
            <button
              type="button"
              disabled={pending}
              onClick={() => start(async () => void (await closeChatAction(id)))}
              className={btn("outline", "sm")}
            >
              <CheckCircle2 className="size-4" /> Close chat
            </button>
          )}
          <button type="button" disabled={pending || !text.trim()} onClick={send} className={cn(btn("primary", "sm"))}>
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Send reply
          </button>
        </div>
      </div>
    </div>
  );
}
