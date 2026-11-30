"use client";

import { useState, type FormEvent } from "react";
import { Trash2 } from "lucide-react";
import { organiserApi, type OrgEvent, type OrgTicketType } from "../lib/api";
import { formatMoney } from "../lib/format";

const field =
  "mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base outline-none focus:border-[#007cc2] focus:ring-4 focus:ring-[#007cc2]/15";

export default function OrganiserTickets({ event, editable, onChange }: { event: OrgEvent; editable: boolean; onChange: (e: OrgEvent) => void }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const tickets: OrgTicketType[] = event.tickets ?? [];

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const num = (k: string) => (String(f.get(k) || "").trim() === "" ? null : Number(f.get(k)));
    const price = num("price");
    if (price === null || !(price >= 0)) return setError("Enter a price. Use 0 for free tickets.");
    setBusy(true);
    setError("");
    try {
      onChange(
        await organiserApi.addTicket(event.id, {
          name: String(f.get("name") || "").trim(),
          description: String(f.get("description") || "").trim() || null,
          priceCents: Math.round(price * 100),
          capacity: num("capacity"),
          maxPerOrder: num("maxPerOrder") ?? 10,
          salesStart: null,
          salesEnd: null,
          active: true,
        }),
      );
      form.reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add the ticket.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(t: OrgTicketType) {
    if (!confirm(`Remove "${t.name}"?`)) return;
    setError("");
    try {
      onChange(await organiserApi.removeTicket(t.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove the ticket.");
    }
  }

  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-7">
      <h2 className="text-xl font-black">Tickets</h2>
      <p className="mt-1 text-sm text-slate-600">
        Optional. Sportinuity sells these tickets for you: buyers get an invoice and pay by bank transfer, then receive tickets with QR codes. If you don&apos;t add any, the event is listed with your website link only.
      </p>
      {tickets.length > 0 ? (
        <ul className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200">
          {tickets.map((t) => (
            <li key={t.id} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-bold">{t.name}</p>
                <p className="text-sm text-slate-600">
                  {t.priceCents === 0 ? "Free" : formatMoney(t.priceCents, event.currency)} · {t.capacity ? `${t.capacity} available` : "No limit"} · up to {t.maxPerOrder} per order
                </p>
                {t.description && <p className="text-sm text-slate-500">{t.description}</p>}
              </div>
              {editable && (
                <button type="button" onClick={() => remove(t)} aria-label={`Remove ${t.name}`} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600">
                  <Trash2 className="size-5" />
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 rounded-xl bg-[#f4f7f8] px-4 py-3 text-sm text-slate-600">No tickets added yet.</p>
      )}
      {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}
      {editable && (
        <form onSubmit={add} className="mt-5 space-y-3 border-t border-slate-100 pt-5">
          <h3 className="font-bold">Add a ticket type</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-bold">Name<input name="name" required minLength={2} maxLength={120} placeholder="General entry" className={field} /></label>
            <label className="block text-sm font-bold">Price ({event.currency})<input name="price" type="number" min="0" step="0.01" required className={field} /></label>
            <label className="block text-sm font-bold">How many available <span className="font-normal text-slate-400">(blank = no limit)</span><input name="capacity" type="number" min="1" className={field} /></label>
            <label className="block text-sm font-bold">Max per order<input name="maxPerOrder" type="number" min="1" max="100" defaultValue={10} className={field} /></label>
          </div>
          <label className="block text-sm font-bold">Description <span className="font-normal text-slate-400">(optional)</span><input name="description" maxLength={500} className={field} /></label>
          <button disabled={busy} className="rounded-xl bg-[#e8f4fb] px-5 py-2.5 font-bold text-[#007cc2] hover:bg-[#d7ecf8] disabled:opacity-60">{busy ? "Adding…" : "Add ticket type"}</button>
        </form>
      )}
    </div>
  );
}
