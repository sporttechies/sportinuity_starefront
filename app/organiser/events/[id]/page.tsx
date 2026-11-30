"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { ApiError, organiserApi, type OrgEvent } from "../../../lib/api";
import OrganiserShell from "../../../components/organiser-shell";
import OrganiserEventForm from "../../../components/organiser-event-form";
import OrganiserTickets from "../../../components/organiser-tickets";
import { ORG_STATUS as STATUS } from "../../../lib/constants";

function Editor() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [event, setEvent] = useState<OrgEvent | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    organiserApi.get(id).then(setEvent).catch((e) => {
      if (e instanceof ApiError && (e.status === 404 || e.status === 400)) setMissing(true);
      else setError(e instanceof Error ? e.message : "Could not load this event.");
    });
  }, [id]);

  if (missing) return <p className="rounded-2xl bg-white p-7 shadow-xl">We couldn&apos;t find that event. <Link href="/organiser" className="font-bold text-[#007cc2] hover:underline">Back to your events</Link></p>;
  if (!event) return error ? <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p> : <p className="text-slate-500" aria-busy="true">Loading…</p>;

  const draft = event.status === "draft";
  const s = STATUS[event.status];

  async function act(fn: () => Promise<OrgEvent>, msg: string) {
    setError("");
    setNotice("");
    try {
      setEvent(await fn());
      setNotice(msg);
    } catch (e) {
      setError(e instanceof Error ? e.message : "That didn't work.");
    }
  }

  return (
    <div className="space-y-5">
      <Link href="/organiser" className="inline-flex items-center gap-1 text-sm font-bold text-[#007cc2] hover:underline"><ChevronLeft className="size-4" />Your events</Link>
      <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-5 shadow-xl sm:p-6">
        <h2 className="text-2xl font-black">{event.title}</h2>
        <span className={`rounded-full px-3.5 py-1.5 text-sm font-bold ${s.cls}`}>{s.label}</span>
      </div>
      {event.status === "draft" && event.reviewNote && <p className="rounded-xl border border-[#f1dba0] bg-[#fff8e6] px-4 py-3 text-sm text-[#7a5200]"><strong>Changes needed:</strong> {event.reviewNote}</p>}
      {event.status === "pending_review" && <p className="rounded-xl bg-white px-4 py-3 text-slate-600 ring-1 ring-slate-200">This event is being reviewed, so it can&apos;t be edited. Withdraw it if you need to change something.</p>}
      {event.status === "published" && <p className="rounded-xl bg-white px-4 py-3 text-slate-600 ring-1 ring-slate-200">This event is live. To change anything, contact our team.</p>}
      {notice && <p role="status" className="rounded-xl border border-[#d6ecdf] bg-[#eaf5ee] px-4 py-3 text-sm font-medium text-[#1c673e]">{notice}</p>}
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}

      <OrganiserEventForm
        key={event.id + event.status}
        event={event}
        readOnly={!draft}
        submitLabel="Save changes"
        onSubmit={async (input) => {
          setNotice("");
          setEvent(await organiserApi.update(id, input));
          setNotice("Saved.");
        }}
      />
      <OrganiserTickets event={event} editable={draft} onChange={setEvent} />

      <div className="flex flex-wrap gap-3">
        {draft && <button onClick={() => act(() => organiserApi.submit(id), "Submitted. We'll email you when it has been reviewed.")} className="rounded-xl bg-[#d0ee27] px-6 py-3 font-black uppercase tracking-wide text-[#102331] hover:bg-[#c1df1b]">Submit for review</button>}
        {event.status === "pending_review" && <button onClick={() => act(() => organiserApi.withdraw(id), "Withdrawn. You can edit it again.")} className="rounded-xl bg-slate-100 px-6 py-3 font-bold text-slate-700 hover:bg-slate-200">Withdraw to edit</button>}
        {event.status === "published" && event.slug && <Link href={`/events/${event.slug}`} className="rounded-xl bg-[#007cc2] px-6 py-3 font-bold text-white hover:bg-[#006ba8]">View public page</Link>}
        <button onClick={() => router.push("/organiser")} className="rounded-xl px-6 py-3 font-bold text-slate-600 hover:bg-slate-100">Done</button>
      </div>
    </div>
  );
}

export default function EditEventPage() {
  return <OrganiserShell title="Your event"><Editor /></OrganiserShell>;
}
