"use client";

import { useEffect, useMemo, useState } from "react";
import { FileText } from "lucide-react";
import { getMeals, openMealsPdf, type TeamMealPlan } from "../lib/api";
import { formatDate } from "../lib/format";

const LABELS: Record<string, string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snack: "Snack",
  packed: "Packed meal",
};

/** Confirmed meal plan for one request. Renders nothing until meals are confirmed. */
export default function TeamMeals({ reference }: { reference: string }) {
  const [plan, setPlan] = useState<TeamMealPlan | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getMeals(reference)
      .then((p) => !cancelled && setPlan(p))
      .catch(() => {}); // optional section: never block the page
    return () => {
      cancelled = true;
    };
  }, [reference]);

  const days = useMemo(() => {
    const map = new Map<string, TeamMealPlan["meals"]>();
    (plan?.meals ?? []).forEach((m) => map.set(m.date, [...(map.get(m.date) ?? []), m]));
    return [...map.entries()];
  }, [plan]);

  if (!plan || plan.meals.length === 0) return null;

  return (
    <section className="rounded-3xl bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 className="text-lg font-black">Meals</h2>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError("");
            try {
              await openMealsPdf(reference);
            } catch (e) {
              setError(e instanceof Error ? e.message : "Could not open the meal plan.");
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

      <div className="mt-4 space-y-4">
        {days.map(([date, meals]) => (
          <div key={date}>
            <p className="text-sm font-bold text-slate-500">{formatDate(date)}</p>
            <ul className="mt-2 divide-y divide-slate-100 rounded-2xl border border-slate-200">
              {meals.map((m) => (
                <li key={m.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 px-4 py-3 text-sm">
                  <span className="font-bold">
                    {LABELS[m.type]}
                    {m.time && <span className="ml-2 font-semibold text-slate-500">{m.time}</span>}
                  </span>
                  <span className="text-slate-600">
                    {[m.venue, m.menu].filter(Boolean).join(" · ")}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {plan.dietary.groups.length > 0 && (
        <div className="mt-5 rounded-2xl bg-[#f4f7f8] p-4 text-sm">
          <p className="font-bold">Dietary needs we&apos;ve passed to the caterers</p>
          <ul className="mt-1.5 space-y-0.5 text-slate-600">
            {plan.dietary.groups.map((g) => (
              <li key={g.label}>
                <span className="font-semibold text-slate-800">{g.count} × {g.label}</span> · {g.travellers.map((t) => t.name).join(", ")}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-slate-500">Something missing? Update the traveller details or contact us.</p>
        </div>
      )}
    </section>
  );
}
