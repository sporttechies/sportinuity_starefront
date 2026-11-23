"use client";

import { useEffect, useState } from "react";
import { FileText, Plus, Trash2 } from "lucide-react";
import {
  getRooming,
  openRoomingPdf,
  saveRoommates,
  type TeamRoomType,
  type TeamRooming,
} from "../lib/api";

const TYPE_LABELS: Record<TeamRoomType, string> = {
  single: "Single",
  double: "Double",
  twin: "Twin",
  triple: "Triple",
  quad: "Quad",
  custom: "Custom",
};
const ASK_TYPES: TeamRoomType[] = ["single", "double", "twin", "triple", "quad"];
const TAGS: Record<string, string> = { vip: "VIP", vvip: "VVIP", staff: "Staff" };

type Group = { ids: string[]; roomType: TeamRoomType | ""; note: string };

const field =
  "rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#007cc2] focus:ring-4 focus:ring-[#007cc2]/15";

/** Roommate requests before the list is final; the rooming list itself afterwards. */
export default function TeamRoomingSection({ reference }: { reference: string }) {
  const [data, setData] = useState<TeamRooming | null>(null);
  const [groups, setGroups] = useState<Group[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const adopt = (r: TeamRooming) => {
    setData(r);
    setGroups(r.proposals.map((p) => ({ ids: p.travellerIds, roomType: p.roomType ?? "", note: p.note ?? "" })));
  };

  useEffect(() => {
    let cancelled = false;
    getRooming(reference)
      .then((r) => !cancelled && adopt(r))
      .catch(() => {}); // optional section: never block the page
    return () => {
      cancelled = true;
    };
  }, [reference]);

  if (!data) return null;
  const name = (t: { firstName: string; lastName: string }) => `${t.firstName} ${t.lastName}`.trim();

  if (data.status === "final") {
    return (
      <section className="rounded-3xl bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-black">Rooming list</h2>
            {data.hotel && <p className="mt-0.5 text-sm text-slate-500">{data.hotel.name}</p>}
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setError("");
              try {
                await openRoomingPdf(reference);
              } catch (e) {
                setError(e instanceof Error ? e.message : "Could not open the rooming list.");
              } finally {
                setBusy(false);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-bold hover:bg-slate-50 disabled:opacity-60"
          >
            <FileText className="size-4" /> {busy ? "Opening…" : "PDF"}
          </button>
        </div>
        {error && <p role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {data.rooms.map((room) => (
            <li key={room.id} className="rounded-2xl border border-slate-200 p-4">
              <p className="font-bold">{room.label}</p>
              <p className="text-xs text-slate-500">
                {TYPE_LABELS[room.roomType]}
                {room.notes ? ` · ${room.notes}` : ""}
              </p>
              <ul className="mt-2 space-y-0.5 text-sm">
                {room.occupants.map((o) => (
                  <li key={o.id} className="font-semibold">
                    {name(o)}
                    {TAGS[o.type] && <span className="ml-1.5 text-xs font-normal text-slate-500">{TAGS[o.type]}</span>}
                  </li>
                ))}
                {room.occupants.length === 0 && <li className="text-slate-400">Empty</li>}
              </ul>
            </li>
          ))}
        </ul>
        {data.unassigned.length > 0 && (
          <p className="mt-3 text-sm text-[#a36a00]">
            Not yet placed: {data.unassigned.map(name).join(", ")}
          </p>
        )}
      </section>
    );
  }

  if (!data.canPropose || data.travellers.length < 2) return null;

  const usedElsewhere = (idx: number) => new Set(groups.flatMap((g, i) => (i === idx ? [] : g.ids)));
  const valid = groups.every((g) => g.ids.length >= 2 || (g.ids.length === 1 && g.roomType === "single"));
  const patch = (idx: number, next: Partial<Group>) =>
    setGroups((gs) => gs.map((g, i) => (i === idx ? { ...g, ...next } : g)));

  async function save() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      adopt(
        await saveRoommates(
          reference,
          groups.map((g) => ({ travellerIds: g.ids, roomType: g.roomType || null, note: g.note.trim() || null })),
        ),
      );
      setNotice("Saved. We'll use this when we plan the rooms.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save your roommate requests.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-3xl bg-white p-5 shadow-sm sm:p-6">
      <h2 className="text-lg font-black">Who shares a room?</h2>
      <p className="mt-1 text-sm text-slate-600">
        Optional. Group the people who should room together and we&apos;ll do our best. We confirm the final rooming list once the hotel is booked.
      </p>

      <div className="mt-4 space-y-3">
        {groups.map((g, idx) => {
          const taken = usedElsewhere(idx);
          return (
            <div key={idx} className="rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-bold">Room {idx + 1}</p>
                <button
                  type="button"
                  onClick={() => setGroups((gs) => gs.filter((_, i) => i !== idx))}
                  aria-label={`Remove room ${idx + 1}`}
                  className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {data.travellers
                  .filter((t) => g.ids.includes(t.id) || !taken.has(t.id))
                  .map((t) => {
                    const on = g.ids.includes(t.id);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => patch(idx, { ids: on ? g.ids.filter((x) => x !== t.id) : [...g.ids, t.id] })}
                        className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${
                          on ? "border-[#007cc2] bg-[#007cc2] text-white" : "border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        {name(t)}
                      </button>
                    );
                  })}
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <select value={g.roomType} onChange={(e) => patch(idx, { roomType: e.target.value as TeamRoomType | "" })} className={field} aria-label="Room type">
                  <option value="">Any room type</option>
                  {ASK_TYPES.map((t) => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
                </select>
                <input value={g.note} maxLength={300} onChange={(e) => patch(idx, { note: e.target.value })} placeholder="Note (optional)" className={field} />
              </div>
              {g.ids.length < 2 && !(g.ids.length === 1 && g.roomType === "single") && (
                <p className="mt-2 text-xs text-[#a36a00]">Pick at least two people, or choose a single room for one person.</p>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        {groups.reduce((n, g) => n + g.ids.length, 0) < data.travellers.length && (
          <button
            type="button"
            onClick={() => setGroups((gs) => [...gs, { ids: [], roomType: "", note: "" }])}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold hover:bg-slate-50"
          >
            <Plus className="size-4" /> Add a room
          </button>
        )}
        <button
          type="button"
          onClick={save}
          disabled={busy || !valid}
          className="rounded-xl bg-[#d0ee27] px-5 py-2.5 text-sm font-black text-[#102331] hover:brightness-95 disabled:opacity-60"
        >
          {busy ? "Saving…" : "Save roommate requests"}
        </button>
      </div>
      {error && <p role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}
      {notice && <p className="mt-3 rounded-xl bg-[#eaf5ee] px-4 py-3 text-sm font-medium text-[#1c673e]">{notice}</p>}
    </section>
  );
}
