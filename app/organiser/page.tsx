"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, MapPin, Plus } from "lucide-react";
import { organiserApi, type OrgEvent } from "../lib/api";
import { ORG_STATUS as STATUS } from "../lib/constants";
import { formatDateRange } from "../lib/format";
import OrganiserShell from "../components/organiser-shell";

function Dashboard() {
  const [events, setEvents] = useState<OrgEvent[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    organiserApi.list().then((d) => { setEvents(d); setError(""); }).catch((e) => setError(e instanceof Error ? e.message : "Could not load your events."));
  }, []);
  useEffect(load, [load]);

  async function act(fn: () => Promise<unknown>) {
    setError("");
    try { await fn(); load(); } catch (e) { setError(e instanceof Error ? e.message : "That didn't work."); }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-5 shadow-xl sm:p-6">
        <div>
          <h2 className="text-2xl font-black">Your events</h2>
          <p className="text-slate-600">Add an event, submit it, and we&apos;ll review it before it goes live.</p>
        </div>
        <Link href="/organiser/events/new" className="inline-flex items-center gap-2 rounded-xl bg-[#d0ee27] px-5 py-3 font-black uppercase tracking-wide text-[#102331] hover:bg-[#c1df1b]">
          <Plus className="size-5" /> Add event
        </Link>
      </div>
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}
      {events === null && !error && <p className="text-slate-500" aria-busy="true">Loading…</p>}
      {events?.length === 0 && <p className="rounded-2xl bg-white p-8 text-center text-slate-600 shadow-sm ring-1 ring-slate-200">You haven&apos;t added any events yet.</p>}
      {events?.map((e) => {
        const s = STATUS[e.status];
        return (
          <article key={e.id} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-xl font-black">{e.title}</h3>
                <p className="mt-1 flex items-center gap-2 text-sm text-slate-600"><MapPin className="size-4" />{e.venue ? `${e.venue}, ` : ""}{e.city}</p>
                <p className="mt-0.5 flex items-center gap-2 text-sm text-slate-600"><CalendarDays className="size-4" />{formatDateRange(e.startDate, e.endDate)}</p>
              </div>
              <span className={`rounded-full px-3.5 py-1.5 text-sm font-bold ${s.cls}`}>{s.label}</span>
            </div>
            {e.status === "draft" && e.reviewNote && (
              <p className="mt-4 rounded-xl border border-[#f1dba0] bg-[#fff8e6] px-4 py-3 text-sm text-[#7a5200]"><strong>Changes needed:</strong> {e.reviewNote}</p>
            )}
            {e.status === "pending_review" && <p className="mt-4 text-sm text-slate-600">Our team is reviewing this event. We&apos;ll email you when there&apos;s a decision.</p>}
            {e.status === "published" && <p className="mt-4 text-sm text-slate-600">Live now{e.ticketsSold > 0 ? ` · ${e.ticketsSold} ticket${e.ticketsSold === 1 ? "" : "s"} sold` : ""}. To change anything, contact our team.</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href={`/organiser/events/${e.id}`} className="rounded-xl bg-[#007cc2] px-4 py-2 text-sm font-bold text-white hover:bg-[#006ba8]">{e.status === "draft" ? "Edit" : "View"}</Link>
              {e.status === "draft" && <button onClick={() => act(() => organiserApi.submit(e.id))} className="rounded-xl bg-[#d0ee27] px-4 py-2 text-sm font-black text-[#102331] hover:bg-[#c1df1b]">Submit for review</button>}
              {e.status === "pending_review" && <button onClick={() => act(() => organiserApi.withdraw(e.id))} className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-200">Withdraw to edit</button>}
              {e.status === "published" && e.slug && <Link href={`/events/${e.slug}`} className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-200">View public page</Link>}
              {e.status === "draft" && <button onClick={() => confirm(`Delete "${e.title}"?`) && act(() => organiserApi.remove(e.id))} className="rounded-xl px-4 py-2 text-sm font-bold text-red-600 hover:bg-red-50">Delete</button>}
            </div>
          </article>
        );
      })}
    </div>
  );
}

export default function OrganiserPage() {
  return <OrganiserShell title="Your events"><Dashboard /></OrganiserShell>;
}
