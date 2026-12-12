"use client";

import { useEffect, useRef, useState } from "react";

import { PAYMENT_ACCOUNTS, SITE_NAME } from "@/lib/site";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const SUGGESTIONS = ["Best for cooking?", "Prices", "Delivery time?"];

const PAID_REPLY =
  "Thank you! ✅ I've sent your payment screenshot to our team. You'll get a confirmation on WhatsApp within an hour.";

function PaymentForm({ onDone }: { onDone: (ok: boolean, error?: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input =
    "w-full rounded-xl bg-stone-100 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-stone-900";

  return (
    <form
      className="space-y-2 rounded-2xl border border-stone-200 p-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
          const res = await fetch("/api/payment-proof", {
            method: "POST",
            body: new FormData(e.currentTarget),
          });
          const data = (await res.json().catch(() => null)) as { error?: string } | null;
          if (!res.ok) throw new Error(data?.error || "Upload failed. Please try again.");
          onDone(true);
        } catch (err) {
          setError(err instanceof Error ? err.message : "Upload failed.");
          setBusy(false);
        }
      }}
    >
      <p className="text-xs text-stone-600">
        Send payment to <b>{PAYMENT_ACCOUNTS.jazzcash.number}</b> (JazzCash / Easypaisa), then upload the screenshot.
      </p>
      <input name="name" required placeholder="Your name" className={input} />
      <input name="phone" required inputMode="tel" placeholder="Phone (03xx…)" className={input} />
      <input name="orderId" placeholder="Order ID (optional)" className={input} />
      <input
        name="screenshot"
        type="file"
        accept="image/*"
        required
        className="w-full text-xs file:mr-2 file:rounded-full file:border-0 file:bg-stone-900 file:px-3 file:py-1.5 file:text-white"
      />
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={busy}
          className="flex-1 rounded-full bg-lime-600 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {busy ? "Sending…" : "Send screenshot"}
        </button>
        <button type="button" onClick={() => onDone(false)} className="rounded-full px-3 text-sm text-stone-500">
          Cancel
        </button>
      </div>
    </form>
  );
}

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
            target={part.includes("wa.me/") ? "_blank" : undefined}
            rel={part.includes("wa.me/") ? "noopener noreferrer" : undefined}
            className="font-medium text-lime-700 underline underline-offset-2"
          >
            {part.includes("wa.me/")
              ? "Open WhatsApp"
              : part.replace(/^https?:\/\/[^/]+/, "") || part}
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
  const [paying, setPaying] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages, open, paying]);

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
        className="fixed right-3 bottom-3 z-[60] flex h-12 w-12 items-center justify-center gap-2 rounded-full bg-stone-900 text-sm sm:right-5 sm:bottom-5 sm:h-14 sm:w-auto sm:px-5 font-medium text-white shadow-[0_15px_35px_-10px_rgba(0,0,0,0.5)] transition-transform hover:scale-105"
      >
        {open ? (
          <>
            <span aria-hidden className="text-xl leading-none sm:hidden">×</span>
            <span className="hidden sm:inline">Close</span>
          </>
        ) : (
          <>
            <svg viewBox="0 0 24 24" aria-hidden className="h-5 w-5 fill-none stroke-current stroke-2 sm:hidden">
              <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" strokeLinejoin="round" />
            </svg>
            <span className="absolute top-1 right-1 h-2.5 w-2.5 animate-pulse rounded-full bg-lime-400 sm:static sm:h-2 sm:w-2" />
            <span className="hidden sm:inline">Ask our assistant</span>
          </>
        )}
      </button>

      {open ? (
        <div className="fixed inset-x-3 bottom-[4.5rem] z-[60] flex h-[min(560px,calc(100dvh-6rem))] sm:inset-x-auto sm:right-5 sm:bottom-24 sm:w-[380px] flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-[0_30px_80px_-20px_rgba(0,0,0,0.35)]">
          <div className="border-b border-stone-100 bg-stone-900 px-5 py-4 text-white">
            <p className="font-semibold tracking-tight">{SITE_NAME} assistant</p>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.length === 0 ? (
              <div className="space-y-3">
                <p className="rounded-2xl rounded-tl-sm bg-stone-100 px-4 py-3 text-sm text-stone-800">
                  Assalam o Alaikum! 👋 How can I help?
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
            {paying ? (
              <PaymentForm
                onDone={(ok) => {
                  setPaying(false);
                  if (ok)
                    setMessages((m) => [
                      ...m,
                      { role: "user", content: "📎 Payment screenshot sent" },
                      { role: "assistant", content: PAID_REPLY },
                    ]);
                }}
              />
            ) : (
              <button
                type="button"
                onClick={() => setPaying(true)}
                className="rounded-full bg-lime-50 px-3 py-1.5 text-xs font-medium text-lime-800 ring-1 ring-lime-200 hover:bg-lime-100"
              >
                📎 Send payment screenshot
              </button>
            )}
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
              placeholder="Type a message…"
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
