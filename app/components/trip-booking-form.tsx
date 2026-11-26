"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, Plus, Trash2 } from "lucide-react";
import { bookTrip, type CustomerType, type PublicTripDetail, type TripBookingInput } from "../lib/api";
import { formatMoney } from "../lib/format";
import PhoneField from "./phone-field";

const field =
  "mt-1.5 h-12 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-base outline-none transition focus:border-[#007cc2] focus:ring-4 focus:ring-[#007cc2]/15";
const small =
  "h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-[15px] outline-none focus:border-[#007cc2] focus:ring-4 focus:ring-[#007cc2]/15";

type Person = TripBookingInput["travellers"][number];
const blank = (): Person => ({ firstName: "", lastName: "", category: "adult", documentNumber: null, dietary: null, singleRoom: false });
const TYPE_FOR: Record<string, CustomerType> = { fans: "fan", groups: "group", organisers: "organiser" };
const TYPE_LABEL: Record<CustomerType, string> = { fan: "Fan or individual", group: "Group or club", organiser: "Event organiser" };

export default function TripBookingForm({ trip }: { trip: PublicTripDetail }) {
  const types = trip.audiences.map((a) => TYPE_FOR[a]);
  const [type, setType] = useState<CustomerType>(types[0] ?? "fan");
  const [people, setPeople] = useState<Person[]>([blank()]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ reference: string; totalCents: number; email: string | null } | null>(null);

  const max = trip.seatsLeft ?? 200;
  const singles = people.filter((p) => p.singleRoom).length;
  const total = people.length * trip.priceCents + singles * trip.singleSupplementCents;
  const set = (i: number, patch: Partial<Person>) => setPeople((cur) => cur.map((p, n) => (n === i ? { ...p, ...patch } : p)));

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const text = (k: string) => String(f.get(k) || "").trim() || null;
    const email = text("email");
    const phone = text("phone");
    if (!email && !phone) return setError("Please enter an email address or a phone number so we can reach you.");
    setBusy(true);
    setError("");
    try {
      const result = await bookTrip(trip.slug, {
        customerType: type,
        contactName: String(f.get("name") || "").trim(),
        contactEmail: email,
        contactPhone: phone,
        organisation: type === "fan" ? null : text("organisation"),
        notes: text("notes"),
        travellers: people.map((p) => ({ ...p, firstName: p.firstName.trim(), lastName: p.lastName.trim() })),
      });
      setDone({ reference: result.reference, totalCents: result.totalCents, email });
    } catch (err) {
      setError(err instanceof Error ? err.message : "We couldn't send your booking. Please try again.");
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200" role="status">
        <CheckCircle2 className="size-10 text-[#17633e]" />
        <h3 className="mt-3 text-2xl font-black">Booking received</h3>
        <p className="mt-2 text-slate-600">
          Your reference is <strong className="text-[#102331]">{done.reference}</strong>. Our team will confirm your booking and send an invoice for{" "}
          <strong>{formatMoney(done.totalCents, trip.currency)}</strong>
          {done.email ? <> to {done.email}</> : null}. You pay by bank transfer once you have the invoice.
        </p>
        <p className="mt-3 text-sm text-slate-500">Keep your reference. You&apos;ll need it with your email or phone number to check on your booking.</p>
        <Link href={`/travel/booking/${done.reference}`} className="mt-5 inline-block rounded-xl bg-[#007cc2] px-6 py-3 font-bold text-white hover:bg-[#006ba8]">
          View your booking
        </Link>
      </div>
    );
  }

  if (!trip.bookingOpen) {
    return (
      <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <h3 className="text-xl font-black">Booking is closed</h3>
        <p className="mt-2 text-slate-600">
          {trip.seatsLeft === 0 ? "This trip is fully booked." : "This trip is no longer taking bookings."} Browse our{" "}
          <Link href="/travel" className="font-bold text-[#007cc2] hover:underline">other trips</Link> or{" "}
          <Link href="/#book" className="font-bold text-[#007cc2] hover:underline">ask us for something custom</Link>.
        </p>
      </div>
    );
  }

  return (
    <form id="book" onSubmit={submit} className="space-y-5 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-7">
      <h3 className="text-2xl font-black">Book this trip</h3>

      {types.length > 1 && (
        <label className="block text-sm font-bold">
          I&apos;m booking as
          <select value={type} onChange={(e) => setType(e.target.value as CustomerType)} className={field}>
            {types.map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}
          </select>
        </label>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-bold">
          Your name
          <input name="name" required minLength={2} maxLength={120} autoComplete="name" className={field} />
        </label>
        {type !== "fan" && (
          <label className="block text-sm font-bold">
            {type === "group" ? "Group or club name" : "Organisation"}
            <input name="organisation" required maxLength={160} autoComplete="organization" className={field} />
          </label>
        )}
        <label className="block text-sm font-bold">
          Email
          <input name="email" type="email" maxLength={200} autoComplete="email" className={field} />
        </label>
        <div className="text-sm font-bold">
          <span className="block">Phone</span>
          <div className="mt-1.5"><PhoneField name="phone" /></div>
        </div>
      </div>
      <p className="-mt-2 text-sm text-slate-500">We need at least an email or a phone number.</p>

      <div>
        <p className="text-sm font-bold">Who is travelling?</p>
        <div className="mt-2 space-y-3">
          {people.map((p, i) => (
            <div key={i} className="rounded-xl border border-slate-200 p-3.5">
              <div className="grid gap-2 sm:grid-cols-[1fr_1fr_7rem]">
                <input aria-label={`Traveller ${i + 1} first name`} placeholder="First name" required maxLength={80} value={p.firstName} onChange={(e) => set(i, { firstName: e.target.value })} className={small} />
                <input aria-label={`Traveller ${i + 1} last name`} placeholder="Last name" required maxLength={80} value={p.lastName} onChange={(e) => set(i, { lastName: e.target.value })} className={small} />
                <select aria-label={`Traveller ${i + 1} age group`} value={p.category} onChange={(e) => set(i, { category: e.target.value as "adult" | "child" })} className={small}>
                  <option value="adult">Adult</option>
                  <option value="child">Child</option>
                </select>
              </div>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <input aria-label={`Traveller ${i + 1} passport or ID`} placeholder="Passport / ID (optional)" maxLength={60} value={p.documentNumber ?? ""} onChange={(e) => set(i, { documentNumber: e.target.value || null })} className={small} />
                <input aria-label={`Traveller ${i + 1} dietary needs`} placeholder="Dietary needs (optional)" maxLength={200} value={p.dietary ?? ""} onChange={(e) => set(i, { dietary: e.target.value || null })} className={small} />
              </div>
              <div className="mt-2 flex items-center justify-between">
                {trip.singleSupplementCents > 0 ? (
                  <label className="flex items-center gap-2 text-sm text-slate-600">
                    <input type="checkbox" checked={p.singleRoom} onChange={(e) => set(i, { singleRoom: e.target.checked })} className="size-4 accent-[#007cc2]" />
                    Single room (+{formatMoney(trip.singleSupplementCents, trip.currency)})
                  </label>
                ) : <span />}
                {people.length > 1 && (
                  <button type="button" aria-label={`Remove traveller ${i + 1}`} onClick={() => setPeople((c) => c.filter((_, n) => n !== i))} className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600">
                    <Trash2 className="size-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
        <button
          type="button"
          disabled={people.length >= max}
          onClick={() => setPeople((c) => [...c, blank()])}
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-[#007cc2] hover:underline disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline"
        >
          <Plus className="size-4" /> Add another traveller
        </button>
        {trip.seatsLeft !== null && <p className="mt-1 text-sm text-slate-500">{trip.seatsLeft} seat{trip.seatsLeft === 1 ? "" : "s"} left on this trip.</p>}
      </div>

      <label className="block text-sm font-bold">
        Anything we should know? <span className="font-normal text-slate-400">(optional)</span>
        <textarea name="notes" rows={3} maxLength={2000} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-3 text-base outline-none focus:border-[#007cc2] focus:ring-4 focus:ring-[#007cc2]/15" />
      </label>

      <div className="flex items-center justify-between rounded-xl bg-[#f4f7f8] px-4 py-3.5">
        <span className="text-slate-600">{people.length} traveller{people.length === 1 ? "" : "s"}</span>
        <span className="text-xl font-black">{formatMoney(total, trip.currency)}</span>
      </div>
      <p className="text-sm text-slate-500">Nothing is charged now. We&apos;ll confirm your booking and email you an invoice to pay by bank transfer.</p>

      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}
      <button disabled={busy} className="w-full rounded-xl bg-[#d0ee27] px-6 py-3.5 text-base font-black uppercase tracking-wide text-[#102331] hover:bg-[#c1df1b] disabled:opacity-60">
        {busy ? "Sending…" : "Request booking"}
      </button>
    </form>
  );
}
