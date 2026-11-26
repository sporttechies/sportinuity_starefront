"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { FileText } from "lucide-react";
import { downloadTripInvoice, lookupTripBooking, type MyTripBooking } from "../lib/api";
import { formatDate, formatDateRange, formatMoney } from "../lib/format";

const field =
  "mt-1.5 h-12 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-base outline-none transition focus:border-[#007cc2] focus:ring-4 focus:ring-[#007cc2]/15";

const STATUS: Record<string, { label: string; cls: string; note: string }> = {
  pending: { label: "Awaiting confirmation", cls: "bg-[#fff4dc] text-[#a36a00]", note: "Our team is reviewing your booking and will confirm it shortly." },
  confirmed: { label: "Confirmed", cls: "bg-[#eaf5ee] text-[#17633e]", note: "Your booking is confirmed." },
  completed: { label: "Completed", cls: "bg-slate-100 text-slate-600", note: "This trip has taken place. Thank you for travelling with us." },
  cancelled: { label: "Cancelled", cls: "bg-slate-100 text-slate-500", note: "This booking was cancelled." },
};
const INVOICE: Record<string, string> = { issued: "Awaiting payment", paid: "Paid", void: "Void" };

export default function TripBookingLookup({ initialReference = "" }: { initialReference?: string }) {
  const [reference, setReference] = useState(initialReference);
  const [contact, setContact] = useState("");
  const [booking, setBooking] = useState<MyTripBooking | null>(null);
  const [asked, setAsked] = useState({ reference: "", contact: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const ref = reference.trim().toUpperCase();
      const result = await lookupTripBooking(ref, contact.trim());
      setBooking(result);
      setAsked({ reference: ref, contact: contact.trim() });
    } catch (err) {
      setBooking(null);
      setError(err instanceof Error ? err.message : "Could not look up your booking.");
    } finally {
      setBusy(false);
    }
  }

  async function invoice() {
    if (!booking?.invoice) return;
    setError("");
    try {
      await downloadTripInvoice(asked.reference, asked.contact, booking.invoice.number);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not download the invoice.");
    }
  }

  if (!booking) {
    return (
      <form onSubmit={submit} className="space-y-4 rounded-2xl bg-white p-6 shadow-xl sm:p-7">
        <h2 className="text-2xl font-black">Find your booking</h2>
        <label className="block text-sm font-bold">
          Booking reference
          <input value={reference} onChange={(e) => setReference(e.target.value)} required placeholder="TB-1001" autoCapitalize="characters" className={field} />
        </label>
        <label className="block text-sm font-bold">
          Email or phone number used to book
          <input value={contact} onChange={(e) => setContact(e.target.value)} required minLength={3} maxLength={200} placeholder="you@example.com or +254 712 345 678" className={field} />
        </label>
        <p className="text-sm text-slate-500">For a phone number, include the country code.</p>
        {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}
        <button disabled={busy} className="rounded-xl bg-[#007cc2] px-6 py-3 font-bold text-white hover:bg-[#006ba8] disabled:opacity-60">
          {busy ? "Looking…" : "View booking"}
        </button>
      </form>
    );
  }

  const s = STATUS[booking.status];
  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-white p-6 shadow-xl sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-bold uppercase tracking-[.15em] text-[#17633e]">{booking.reference}</p>
            <h2 className="mt-1 text-2xl font-black">{booking.package.title}</h2>
            <p className="mt-1 text-slate-600">{booking.package.destination} · {formatDateRange(booking.package.startDate, booking.package.endDate)}</p>
          </div>
          <span className={`rounded-full px-3.5 py-1.5 text-sm font-bold ${s.cls}`}>{s.label}</span>
        </div>
        <p className="mt-4 text-slate-600">{s.note}{booking.status === "cancelled" && booking.cancelReason ? ` ${booking.cancelReason}` : ""}</p>
        {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <h3 className="text-lg font-black">Travellers ({booking.seats})</h3>
          <ul className="mt-3 divide-y divide-slate-100">
            {booking.travellers.map((t, i) => (
              <li key={i} className="py-2.5 text-sm">
                <span className="font-semibold">{t.firstName} {t.lastName}</span>
                <span className="ml-2 text-slate-500">{[t.category === "child" && "Child", t.singleRoom && "Single room", t.dietary].filter(Boolean).join(" · ")}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <h3 className="text-lg font-black">Payment</h3>
          <p className="mt-3 text-3xl font-black">{formatMoney(booking.totalCents, booking.currency)}</p>
          {!booking.invoice ? (
            <p className="mt-2 text-sm text-slate-600">
              {booking.status === "cancelled" ? "No invoice was issued." : "We'll email your invoice once your booking is reviewed. You pay by bank transfer."}
            </p>
          ) : (
            <div className="mt-3 space-y-1 text-sm">
              <p><span className="font-bold">{booking.invoice.number}</span> · {INVOICE[booking.invoice.status]}</p>
              <p className="text-slate-600">
                Issued {formatDate(booking.invoice.issuedAt)}
                {booking.invoice.dueDate && booking.invoice.status === "issued" ? ` · pay by ${formatDate(booking.invoice.dueDate)}` : ""}
                {booking.invoice.paidAt ? ` · paid ${formatDate(booking.invoice.paidAt)}` : ""}
              </p>
              <button onClick={invoice} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-[#007cc2] px-5 py-2.5 font-bold text-white hover:bg-[#006ba8]">
                <FileText className="size-4" /> Download invoice
              </button>
            </div>
          )}
        </div>
      </div>

      <p className="text-sm text-slate-600">
        Need to change something? Reply to your confirmation email or{" "}
        <Link href="/#book" className="font-bold text-[#007cc2] hover:underline">contact us</Link> and quote {booking.reference}.
      </p>
    </div>
  );
}
