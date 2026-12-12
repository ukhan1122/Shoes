"use client";

import { useEffect, useRef, useState } from "react";

import { SITE_NAME } from "@/lib/site";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const SUGGESTIONS = [
  "Which olive oil is best for cooking?",
  "What sizes and prices do you have?",
  "How do I pay with JazzCash?",
];

/** Turns bare URLs in assistant replies into clickable links. */
function Linkified({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s)]+)/g);
  return (
    <>
      {parts.map((part, i) =>
        /^https?:\/\//.test(part) ? (
          <a
            key={i}
            href={part}
            className="font-medium text-lime-700 underline underline-offset-2"
          >
            {part.replace(/^https?:\/\/[^/]+/, "") || part}
          </a>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

export default function ChatAssistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages, open]);

  const send = async (text: string) => {
    const content = text.trim();
    if (!content || busy) return;
    const history: ChatMessage[] = [...messages, { role: "user", content }];
    setMessages([...history, { role: "assistant", content: "" }]);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history }),
      });
      if (!res.ok || !res.body) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || "Something went wrong.");
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let reply = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        reply += decoder.decode(value, { stream: true });
        setMessages([...history, { role: "assistant", content: reply }]);
      }
    } catch (error) {
      setMessages([
        ...history,
        {
          role: "assistant",
          content:
            error instanceof Error ? error.message : "Something went wrong.",
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Close assistant" : "Ask our assistant"}
        className="fixed right-5 bottom-5 z-[60] flex h-14 items-center gap-2 rounded-full bg-stone-900 px-5 text-sm font-medium text-white shadow-[0_15px_35px_-10px_rgba(0,0,0,0.5)] transition-transform hover:scale-105"
      >
        {open ? (
          "Close"
        ) : (
          <>
            <span className="h-2 w-2 animate-pulse rounded-full bg-lime-400" />
            Ask our assistant
          </>
        )}
      </button>

      {open ? (
        <div className="fixed right-5 bottom-24 z-[60] flex h-[min(560px,calc(100vh-8rem))] w-[min(380px,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-[0_30px_80px_-20px_rgba(0,0,0,0.35)]">
          <div className="border-b border-stone-100 bg-stone-900 px-5 py-4 text-white">
            <p className="font-semibold tracking-tight">{SITE_NAME} assistant</p>
            <p className="text-xs text-stone-400">
              Ask about products, prices, payment or delivery
            </p>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.length === 0 ? (
              <div className="space-y-3">
                <p className="rounded-2xl rounded-tl-sm bg-stone-100 px-4 py-3 text-sm text-stone-800">
                  Assalam o Alaikum! 👋 I can help you choose the right natural
                  product. What are you looking for?
                </p>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => void send(s)}
                      className="rounded-full border border-stone-200 px-3 py-1.5 text-xs text-stone-700 transition-colors hover:border-stone-900"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
            {messages.map((m, i) => (
              <div
                key={i}
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === "user"
                    ? "ml-auto rounded-tr-sm bg-stone-900 text-white"
                    : "rounded-tl-sm bg-stone-100 text-stone-800"
                }`}
              >
                {m.content ? (
                  m.role === "assistant" ? <Linkified text={m.content} /> : m.content
                ) : (
                  <span className="inline-flex gap-1">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-stone-400" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-stone-400 [animation-delay:150ms]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-stone-400 [animation-delay:300ms]" />
                  </span>
                )}
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send(input);
            }}
            className="flex gap-2 border-t border-stone-100 p-3"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type your question…"
              maxLength={2000}
              className="flex-1 rounded-full bg-stone-100 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-stone-900"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="rounded-full bg-lime-600 px-4 text-sm font-medium text-white transition-colors hover:bg-lime-700 disabled:opacity-40"
            >
              Send
            </button>
          </form>
        </div>
      ) : null}
    </>
  );
}
