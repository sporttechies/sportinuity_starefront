"use client";

import { useEffect, useState } from "react";
import { ArrowRight, FileText } from "lucide-react";
import { getTransport, openTransportPdf, type TeamTransport } from "../lib/api";
import { formatDate } from "../lib/format";

const LABELS: Record<string, string> = {
  flight: "Flight",
  transfer: "Transfer",
  coach: "Coach",
  train: "Train",
  ferry: "Ferry",
  other: "Transport",
};

/** Confirmed transport for one request. Renders nothing until legs are confirmed. */
export default function TeamTransportSection({ reference }: { reference: string }) {
  const [plan, setPlan] = useState<TeamTransport | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getTransport(reference)
      .then((p) => !cancelled && setPlan(p))
      .catch(() => {}); // optional section: never block the page
    return () => {
      cancelled = true;
    };
  }, [reference]);

  if (!plan || plan.legs.length === 0) return null;

  return (
    <section className="rounded-3xl bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 className="text-lg font-black">Transport</h2>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError("");
            try {
              await openTransportPdf(reference);
            } catch (e) {
              setError(e instanceof Error ? e.message : "Could not open the transport plan.");
            } finally {
              setBusy(false);
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-bold hover:bg-slate-50 disabled:opacity-60"
        >
          <FileText className="size-4" /> {busy ? "Opening…" : "PDF"}
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </p>
      )}

      <ul className="mt-4 space-y-3">
        {plan.legs.map((l) => (
          <li key={l.id} className="rounded-2xl border border-slate-200 p-4">
            <p className="text-xs font-black uppercase tracking-wide text-[#007cc2]">{LABELS[l.mode]}</p>
            <p className="mt-0.5 flex flex-wrap items-center gap-1.5 font-bold">
              {l.from} <ArrowRight className="size-4 text-slate-400" /> {l.to}
            </p>
            <p className="text-sm text-slate-600">
              {formatDate(l.departDate)}
              {l.departTime && ` · ${l.departTime}`}
              {(l.arriveDate || l.arriveTime) && (
                <span className="text-slate-500">
                  {" "}
                  → {l.arriveDate && l.arriveDate !== l.departDate ? `${formatDate(l.arriveDate)} ` : ""}
                  {l.arriveTime}
                </span>
              )}
            </p>
            <dl className="mt-2 grid gap-x-4 gap-y-0.5 text-sm sm:grid-cols-[auto_1fr]">
              {[
                ["Carrier", l.carrier],
                ["Booking ref", l.bookingReference],
                ["Vehicle", l.vehicle],
                ["Driver", [l.driverName, l.driverPhone].filter(Boolean).join(" · ")],
                ["Meeting point", l.meetingPoint],
              ]
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k as string} className="contents">
                    <dt className="text-slate-500">{k}</dt>
                    <dd className="font-semibold">{v}</dd>
                  </div>
                ))}
            </dl>
            <p className="mt-2 text-xs text-slate-500">
              {l.passengers
                ? `${l.passengerCount} of ${plan.travellerCount} travelling: ${l.passengers.join(", ")}`
                : `Everyone travelling (${l.passengerCount})`}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
