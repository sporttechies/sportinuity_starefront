"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { orderTickets, type PublicEventDetail } from "../lib/api";
import { formatMoney } from "../lib/format";
import PhoneField from "./phone-field";

const field =
  "mt-1.5 h-12 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-base outline-none transition focus:border-[#007cc2] focus:ring-4 focus:ring-[#007cc2]/15";

export default function EventTicketForm({ event }: { event: PublicEventDetail }) {
  const [qty, setQty] = useState<Record<string, number>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ reference: string; status: "pending" | "confirmed"; totalCents: number; email: string | null } | null>(null);

  const tickets = event.tickets;
  const total = tickets.reduce((n, t) => n + (qty[t.id] ?? 0) * t.priceCents, 0);
  const count = tickets.reduce((n, t) => n + (qty[t.id] ?? 0), 0);

  const step = (id: string, delta: number, max: number) =>
    setQty((cur) => ({ ...cur, [id]: Math.min(max, Math.max(0, (cur[id] ?? 0) + delta)) }));

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const items = tickets.filter((t) => (qty[t.id] ?? 0) > 0).map((t) => ({ ticketTypeId: t.id, quantity: qty[t.id] }));
    if (items.length === 0) return setError("Choose at least one ticket.");
    const f = new FormData(e.currentTarget);
    const text = (k: string) => String(f.get(k) || "").trim() || null;
    const email = text("email");
    const phone = text("phone");
    if (!email && !phone) return setError("Please enter an email address or a phone number so we can reach you.");
    setBusy(true);
    setError("");
    try {
      const r = await orderTickets(event.slug, {
        contactName: String(f.get("name") || "").trim(),
        contactEmail: email,
        contactPhone: phone,
        organisation: text("organisation"),
        notes: text("notes"),
        items,
      });
      setDone({ reference: r.reference, status: r.status, totalCents: r.totalCents, email });
    } catch (err) {
      setError(err instanceof Error ? err.message : "We couldn't place your order. Please try again.");
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200" role="status">
        <CheckCircle2 className="size-10 text-[#17633e]" />
        <h3 className="mt-3 text-2xl font-black">{done.status === "confirmed" ? "Your tickets are ready" : "Order received"}</h3>
        <p className="mt-2 text-slate-600">
          Your reference is <strong className="text-[#102331]">{done.reference}</strong>.{" "}
          {done.status === "confirmed" ? (
            <>Your free tickets are confirmed{done.email ? <> and on their way to {done.email}</> : null}. You can also download them from your order page.</>
          ) : (
            <>
              Your tickets are held for you. We&apos;ll send an invoice for <strong>{formatMoney(done.totalCents, event.currency)}</strong>
              {done.email ? <> to {done.email}</> : null}, and your tickets as soon as the bank transfer is confirmed.
            </>
          )}
        </p>
        <p className="mt-3 text-sm text-slate-500">Keep your reference. You&apos;ll need it with your email or phone number to see your order.</p>
        <Link href={`/events/order/${done.reference}`} className="mt-5 inline-block rounded-xl bg-[#007cc2] px-6 py-3 font-bold text-white hover:bg-[#006ba8]">
          View your order
        </Link>
      </div>
    );
  }

  if (event.cancelled) {
    return (
      <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <h3 className="text-xl font-black">This event was cancelled</h3>
        <p className="mt-2 text-slate-600">If you already hold tickets, <Link href="/events/order" className="font-bold text-[#007cc2] hover:underline">check your order</Link>, or <Link href="/#book" className="font-bold text-[#007cc2] hover:underline">contact us</Link>.</p>
      </div>
    );
  }

  if (tickets.length === 0) {
    return (
      <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <h3 className="text-xl font-black">Tickets</h3>
        <p className="mt-2 text-slate-600">
          {event.websiteUrl ? (
            <>Tickets for this event are sold by the organiser. <a href={event.websiteUrl} target="_blank" rel="noreferrer" className="font-bold text-[#007cc2] hover:underline">Visit the event website</a>.</>
          ) : (
            "Tickets for this event aren't sold through Sportinuity."
          )}
        </p>
      </div>
    );
  }

  return (
    <form id="tickets" onSubmit={submit} className="space-y-5 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-7">
      <h3 className="text-2xl font-black">Get tickets</h3>

      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
        {tickets.map((t) => {
          const max = Math.min(t.maxPerOrder, t.available ?? t.maxPerOrder);
          const n = qty[t.id] ?? 0;
          const note = t.soldOut ? "Sold out" : t.notYetOnSale ? "Not on sale yet" : t.saleEnded ? "Sales have ended" : t.available !== null ? `Only ${t.available} left` : null;
          return (
            <li key={t.id} className="flex items-center gap-3 px-4 py-3.5">
              <div className="min-w-0 flex-1">
                <p className="font-bold">{t.name}</p>
                {t.description && <p className="text-sm text-slate-500">{t.description}</p>}
                <p className="text-sm">
                  <span className="font-semibold">{t.priceCents === 0 ? "Free" : formatMoney(t.priceCents, event.currency)}</span>
                  {note && <span className={`ml-2 ${t.onSale ? "text-[#a36a00]" : "text-red-600"} font-semibold`}>{note}</span>}
                </p>
              </div>
              {t.onSale ? (
                <div className="flex items-center gap-1.5" role="group" aria-label={`${t.name} quantity`}>
                  <button type="button" aria-label={`Fewer ${t.name}`} disabled={n === 0} onClick={() => step(t.id, -1, max)} className="size-9 rounded-lg border border-slate-200 text-lg font-bold disabled:opacity-30">−</button>
                  <span className="w-7 text-center font-bold" aria-live="polite">{n}</span>
                  <button type="button" aria-label={`More ${t.name}`} disabled={n >= max} onClick={() => step(t.id, 1, max)} className="size-9 rounded-lg border border-slate-200 text-lg font-bold disabled:opacity-30">+</button>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-bold">
          Your name
          <input name="name" required minLength={2} maxLength={120} autoComplete="name" className={field} />
        </label>
        <label className="block text-sm font-bold">
          Organisation <span className="font-normal text-slate-400">(optional)</span>
          <input name="organisation" maxLength={160} autoComplete="organization" className={field} />
        </label>
        <label className="block text-sm font-bold">
          Email
          <input name="email" type="email" maxLength={200} autoComplete="email" className={field} />
        </label>
        <div className="text-sm font-bold">
          <span className="block">Phone</span>
          <div className="mt-1.5"><PhoneField name="phone" /></div>
        </div>
      </div>
      <p className="-mt-2 text-sm text-slate-500">We need at least an email or a phone number. Your tickets are sent by email, so an email is best.</p>

      <label className="block text-sm font-bold">
        Anything we should know? <span className="font-normal text-slate-400">(optional)</span>
        <textarea name="notes" rows={2} maxLength={2000} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-3 text-base outline-none focus:border-[#007cc2] focus:ring-4 focus:ring-[#007cc2]/15" />
      </label>

      <div className="flex items-center justify-between rounded-xl bg-[#f4f7f8] px-4 py-3.5">
        <span className="text-slate-600">{count} ticket{count === 1 ? "" : "s"}</span>
        <span className="text-xl font-black">{total === 0 ? (count ? "Free" : formatMoney(0, event.currency)) : formatMoney(total, event.currency)}</span>
      </div>
      {total > 0 && <p className="text-sm text-slate-500">Nothing is charged now. We&apos;ll hold your tickets, email an invoice to pay by bank transfer, and send the tickets once it&apos;s paid.</p>}

      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}
      <button disabled={busy || count === 0} className="w-full rounded-xl bg-[#d0ee27] px-6 py-3.5 text-base font-black uppercase tracking-wide text-[#102331] hover:bg-[#c1df1b] disabled:opacity-60">
        {busy ? "Placing order…" : total === 0 && count > 0 ? "Get free tickets" : "Request tickets"}
      </button>
    </form>
  );
}
