"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Check, CheckCheck, Send } from "lucide-react";
import { getMessages, postMessage, type TeamMessage } from "../lib/api";
import { formatDateTime } from "../lib/format";

const POLL_MS = 20_000;

/** Conversation with Sportinuity about one request. Opening it marks their replies as read. */
export default function TeamMessages({ reference }: { reference: string }) {
  const [messages, setMessages] = useState<TeamMessage[] | null>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);
  const lastCount = useRef(0);

  const load = useCallback(async () => {
    try {
      setMessages((await getMessages(reference)).messages);
    } catch {
      /* the section is optional: stay quiet if it can't load */
    }
  }, [reference]);

  useEffect(() => {
    load();
    const refresh = () => document.visibilityState === "visible" && load();
    const timer = setInterval(refresh, POLL_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [load]);

  useEffect(() => {
    const n = messages?.length ?? 0;
    if (n > lastCount.current && listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
    lastCount.current = n;
  }, [messages]);

  async function send(e: FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || busy) return;
    setBusy(true);
    setError("");
    try {
      setMessages((await postMessage(reference, body)).messages);
      setText("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send your message.");
    } finally {
      setBusy(false);
    }
  }

  if (!messages) return null;

  return (
    <section className="rounded-3xl bg-white p-5 shadow-sm sm:p-6">
      <h2 className="text-lg font-black">Messages</h2>
      <p className="mt-1 text-sm text-slate-600">Questions about this request? Write to the Sportinuity team here and we&apos;ll reply.</p>

      {messages.length > 0 && (
        <ul ref={listRef} className="mt-4 max-h-96 space-y-3 overflow-y-auto pr-1" aria-live="polite">
          {messages.map((m) => (
            <li key={m.id} className={`flex ${m.mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${m.mine ? "bg-[#007cc2] text-white" : "bg-[#f4f7f8] text-[#102331]"}`}>
                <p className={`text-xs font-bold ${m.mine ? "text-white/80" : "text-slate-500"}`}>{m.mine ? "You" : m.senderName}</p>
                <p className="mt-0.5 whitespace-pre-wrap break-words">{m.body}</p>
                <p className={`mt-1 flex items-center justify-end gap-1 text-[11px] ${m.mine ? "text-white/70" : "text-slate-400"}`}>
                  {formatDateTime(m.createdAt)}
                  {m.mine && (m.read ? <CheckCheck className="size-3.5" aria-label="Read" /> : <Check className="size-3.5" aria-label="Sent" />)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={send} className="mt-4 space-y-2">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) send(e);
          }}
          rows={3}
          maxLength={2000}
          placeholder="Write your message… (Ctrl+Enter to send)"
          aria-label="Message to Sportinuity"
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#007cc2] focus:ring-4 focus:ring-[#007cc2]/15"
        />
        {error && (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </p>
        )}
        <div className="flex justify-end">
          <button
            disabled={busy || !text.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#d0ee27] px-5 py-2.5 text-sm font-black text-[#102331] hover:brightness-95 disabled:opacity-60"
          >
            <Send className="size-4" /> {busy ? "Sending…" : "Send"}
          </button>
        </div>
      </form>
    </section>
  );
}
