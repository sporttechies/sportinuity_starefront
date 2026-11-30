"use client";

import { useState, type FormEvent } from "react";
import type { OrgEvent, OrgEventInput } from "../lib/api";
import { EVENT_CATEGORIES, EVENT_SERVICES, countryOptions } from "../lib/constants";

const field =
  "mt-1.5 h-12 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-base outline-none transition focus:border-[#007cc2] focus:ring-4 focus:ring-[#007cc2]/15 disabled:bg-slate-50 disabled:text-slate-500";
const area =
  "mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-3 text-base outline-none focus:border-[#007cc2] focus:ring-4 focus:ring-[#007cc2]/15 disabled:bg-slate-50 disabled:text-slate-500";
export const CURRENCIES = ["USD", "KES", "EUR", "GBP", "UGX", "TZS", "ZAR"];

export default function OrganiserEventForm({
  event,
  readOnly,
  submitLabel,
  onSubmit,
}: {
  event?: OrgEvent;
  readOnly?: boolean;
  submitLabel: string;
  onSubmit: (input: OrgEventInput) => Promise<void>;
}) {
  const [services, setServices] = useState<string[]>(event?.services ?? []);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const s = (k: string) => String(f.get(k) || "").trim() || null;
    setBusy(true);
    setError("");
    try {
      await onSubmit({
        title: String(f.get("title") || "").trim(),
        category: String(f.get("category")),
        sport: s("sport"),
        venue: s("venue"),
        city: String(f.get("city") || "").trim(),
        country: s("country"),
        startDate: String(f.get("startDate")),
        endDate: String(f.get("endDate") || f.get("startDate")),
        startTime: s("startTime"),
        summary: s("summary"),
        description: s("description"),
        coverImageUrl: s("coverImageUrl"),
        websiteUrl: s("websiteUrl"),
        currency: String(f.get("currency") || "USD"),
        services,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const d = readOnly;
  return (
    <form onSubmit={submit} className="space-y-5 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-7">
      <fieldset disabled={d || busy} className="space-y-5">
        <label className="block text-sm font-bold">Event name<input name="title" required minLength={3} maxLength={160} defaultValue={event?.title} className={field} /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-bold">Type
            <select name="category" defaultValue={event?.category ?? "match"} className={field}>
              {Object.entries(EVENT_CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label className="block text-sm font-bold">Sport <span className="font-normal text-slate-400">(optional)</span><input name="sport" maxLength={60} defaultValue={event?.sport ?? ""} className={field} /></label>
          <label className="block text-sm font-bold">Venue <span className="font-normal text-slate-400">(optional)</span><input name="venue" maxLength={160} defaultValue={event?.venue ?? ""} className={field} /></label>
          <label className="block text-sm font-bold">City<input name="city" required minLength={2} maxLength={120} defaultValue={event?.city} className={field} /></label>
          <label className="block text-sm font-bold">Country
            <select name="country" defaultValue={event?.country ?? "KE"} className={field}>
              <option value="">Choose a country</option>
              {countryOptions().map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
            </select>
          </label>
          <label className="block text-sm font-bold">Ticket currency
            <select name="currency" defaultValue={event?.currency ?? "USD"} className={field}>
              {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="block text-sm font-bold">Starts<input name="startDate" type="date" required defaultValue={event?.startDate} className={field} /></label>
          <label className="block text-sm font-bold">Ends<input name="endDate" type="date" required defaultValue={event?.endDate} className={field} /></label>
          <label className="block text-sm font-bold">Start time <span className="font-normal text-slate-400">(optional)</span><input name="startTime" type="time" defaultValue={event?.startTime ?? ""} className={field} /></label>
        </div>
        <label className="block text-sm font-bold">Short summary
          <input name="summary" maxLength={300} defaultValue={event?.summary ?? ""} placeholder="One or two lines shown on the events list" className={field} />
        </label>
        <label className="block text-sm font-bold">Full description
          <textarea name="description" rows={6} maxLength={8000} defaultValue={event?.description ?? ""} placeholder="What to expect, who it's for, schedule, rules, how to get there" className={area} />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-bold">Event website <span className="font-normal text-slate-400">(optional)</span><input name="websiteUrl" type="url" placeholder="https://" maxLength={500} defaultValue={event?.websiteUrl ?? ""} className={field} /></label>
          <label className="block text-sm font-bold">Cover image link <span className="font-normal text-slate-400">(optional)</span><input name="coverImageUrl" type="url" placeholder="https://" maxLength={500} defaultValue={event?.coverImageUrl ?? ""} className={field} /></label>
        </div>
        <div>
          <p className="text-sm font-bold">Services visitors may need</p>
          <p className="text-sm text-slate-500">We can help travellers with these. Tick any that apply.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {Object.entries(EVENT_SERVICES).map(([k, v]) => {
              const on = services.includes(k);
              return (
                <button key={k} type="button" aria-pressed={on} onClick={() => setServices(on ? services.filter((x) => x !== k) : [...services, k])}
                  className={`rounded-full px-4 py-1.5 text-sm font-bold ${on ? "bg-[#17633e] text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>{v}</button>
              );
            })}
          </div>
        </div>
      </fieldset>
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}
      {!d && (
        <button disabled={busy} className="rounded-xl bg-[#007cc2] px-6 py-3 font-bold text-white hover:bg-[#006ba8] disabled:opacity-60">
          {busy ? "Saving…" : submitLabel}
        </button>
      )}
    </form>
  );
}
