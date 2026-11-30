"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { FileText, Ticket } from "lucide-react";
import {
  downloadOrderInvoice,
  downloadOrderTickets,
  lookupTicketOrder,
  type MyTicketOrder,
} from "../lib/api";
import { formatDate, formatDateRange, formatMoney } from "../lib/format";

const field =
  "mt-1.5 h-12 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-base outline-none transition focus:border-[#007cc2] focus:ring-4 focus:ring-[#007cc2]/15";

const STATUS: Record<string, { label: string; cls: string; note: string }> = {
  pending: { label: "Awaiting payment", cls: "bg-[#fff4dc] text-[#a36a00]", note: "Your tickets are held. They'll be issued as soon as your payment is confirmed." },
  confirmed: { label: "Confirmed", cls: "bg-[#eaf5ee] text-[#17633e]", note: "Your tickets are confirmed. Show the QR code or ticket code at the gate." },
  cancelled: { label: "Cancelled", cls: "bg-slate-100 text-slate-500", note: "This order was cancelled." },
};
const INVOICE: Record<string, string> = { issued: "Awaiting payment", paid: "Paid", void: "Void" };
const errBox = "rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700";

export default function EventOrderLookup({ initialReference = "" }: { initialReference?: string }) {
  const [reference, setReference] = useState(initialReference);
  const [contact, setContact] = useState("");
  const [order, setOrder] = useState<MyTicketOrder | null>(null);
  const [asked, setAsked] = useState({ reference: "", contact: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const ref = reference.trim().toUpperCase();
      const result = await lookupTicketOrder(ref, contact.trim());
      setOrder(result);
      setAsked({ reference: ref, contact: contact.trim() });
    } catch (err) {
      setOrder(null);
      setError(err instanceof Error ? err.message : "Could not look up your order.");
    } finally {
      setBusy(false);
    }
  }

  async function download(kind: "invoice" | "tickets") {
    if (!order) return;
    setError("");
    try {
      if (kind === "invoice" && order.invoice) await downloadOrderInvoice(asked.reference, asked.contact, order.invoice.number);
      if (kind === "tickets") await downloadOrderTickets(asked.reference, asked.contact);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not download the file.");
    }
  }

  if (!order) {
    return (
      <form onSubmit={submit} className="space-y-4 rounded-2xl bg-white p-6 shadow-xl sm:p-7">
        <h2 className="text-2xl font-black">Find your tickets</h2>
        <label className="block text-sm font-bold">
          Order reference
          <input value={reference} onChange={(e) => setReference(e.target.value)} required placeholder="EO-5001" autoCapitalize="characters" className={field} />
        </label>
        <label className="block text-sm font-bold">
          Email or phone number used to order
          <input value={contact} onChange={(e) => setContact(e.target.value)} required minLength={3} maxLength={200} placeholder="you@example.com or +254 712 345 678" className={field} />
        </label>
        <p className="text-sm text-slate-500">For a phone number, include the country code.</p>
        {error && <p role="alert" className={errBox}>{error}</p>}
        <button disabled={busy} className="rounded-xl bg-[#007cc2] px-6 py-3 font-bold text-white hover:bg-[#006ba8] disabled:opacity-60">
          {busy ? "Looking…" : "View order"}
        </button>
      </form>
    );
  }

  const s = STATUS[order.status];
  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-white p-6 shadow-xl sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-bold uppercase tracking-[.15em] text-[#17633e]">{order.reference}</p>
            <h2 className="mt-1 text-2xl font-black">
              <Link href={`/events/${order.event.slug}`} className="hover:text-[#007cc2]">{order.event.title}</Link>
            </h2>
            <p className="mt-1 text-slate-600">
              {order.event.venue ? `${order.event.venue}, ` : ""}{order.event.city} · {formatDateRange(order.event.startDate, order.event.endDate)}
              {order.event.startTime ? ` · ${order.event.startTime.slice(0, 5)}` : ""}
            </p>
          </div>
          <span className={`rounded-full px-3.5 py-1.5 text-sm font-bold ${s.cls}`}>{s.label}</span>
        </div>
        <p className="mt-4 text-slate-600">{s.note}{order.status === "cancelled" && order.cancelReason ? ` ${order.cancelReason}` : ""}</p>
        {error && <p role="alert" className={`mt-4 ${errBox}`}>{error}</p>}
        {order.status === "confirmed" && order.tickets.length > 0 && (
          <button onClick={() => download("tickets")} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#d0ee27] px-6 py-3 font-black uppercase tracking-wide text-[#102331] hover:bg-[#c1df1b]">
            <Ticket className="size-5" /> Download tickets
          </button>
        )}
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <h3 className="text-lg font-black">Your order ({order.ticketCount})</h3>
          <ul className="mt-3 divide-y divide-slate-100">
            {order.items.map((i, n) => (
              <li key={n} className="flex justify-between gap-3 py-2.5 text-sm">
                <span className="font-semibold">{i.quantity} × {i.name}</span>
                <span className="text-slate-600">{i.unitPriceCents === 0 ? "Free" : formatMoney(i.unitPriceCents * i.quantity, order.currency)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex justify-between border-t border-slate-200 pt-3 font-black">
            <span>Total</span><span>{order.totalCents === 0 ? "Free" : formatMoney(order.totalCents, order.currency)}</span>
          </p>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <h3 className="text-lg font-black">Payment</h3>
          {order.totalCents === 0 ? (
            <p className="mt-3 text-sm text-slate-600">This order is free. No payment is needed.</p>
          ) : !order.invoice ? (
            <p className="mt-3 text-sm text-slate-600">{order.status === "cancelled" ? "No invoice is due." : "We'll email your invoice shortly. You pay by bank transfer."}</p>
          ) : (
            <div className="mt-3 space-y-1 text-sm">
              <p><span className="font-bold">{order.invoice.number}</span> · {INVOICE[order.invoice.status]}</p>
              <p className="text-slate-600">
                Issued {formatDate(order.invoice.issuedAt)}
                {order.invoice.dueDate && order.invoice.status === "issued" ? ` · pay by ${formatDate(order.invoice.dueDate)}` : ""}
                {order.invoice.paidAt ? ` · paid ${formatDate(order.invoice.paidAt)}` : ""}
              </p>
              <button onClick={() => download("invoice")} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-[#007cc2] px-5 py-2.5 font-bold text-white hover:bg-[#006ba8]">
                <FileText className="size-4" /> Download invoice
              </button>
            </div>
          )}
        </div>
      </div>

      {order.status === "confirmed" && order.tickets.length > 0 && (
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <h3 className="text-lg font-black">Ticket codes</h3>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {order.tickets.map((t) => (
              <li key={t.code} className="flex items-center justify-between rounded-xl bg-[#f4f7f8] px-4 py-3 text-sm">
                <span><span className="block font-mono text-base font-bold tracking-wider">{t.code}</span><span className="text-slate-500">{t.ticketName}</span></span>
                {t.used && <span className="rounded-full bg-slate-200 px-2.5 py-1 text-xs font-bold text-slate-600">Used</span>}
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="text-sm text-slate-600">
        Need to change something? Reply to your email or <Link href="/#book" className="font-bold text-[#007cc2] hover:underline">contact us</Link> and quote {order.reference}.
      </p>
    </div>
  );
}
