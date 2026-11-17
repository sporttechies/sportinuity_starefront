"use client";

/* eslint-disable @next/next/no-img-element */
import { Check, Users } from "lucide-react";
import type { Player } from "../lib/api";

export const TRAVELLER_CLASSES = [
  { value: "regular", label: "Regular" },
  { value: "vip", label: "VIP" },
  { value: "vvip", label: "VVIP" },
  { value: "staff", label: "Staff" },
];

/**
 * Pick the travelling players from the team's saved squad. Picked players are
 * Regular by default; the class can be changed right on the tile.
 */
export default function SquadPicker({
  players,
  classes,
  onToggle,
  onClass,
  onSelectAll,
  onClear,
}: {
  players: Player[];
  /** playerId -> class of players already added as travellers */
  classes: Record<string, string>;
  onToggle: (player: Player) => void;
  onClass: (player: Player, type: string) => void;
  onSelectAll: () => void;
  onClear: () => void;
}) {
  const selected = players.filter((p) => p.id in classes).length;
  return (
    <div className="mt-4 rounded-3xl border border-[#cfe6f4] bg-[#f3f9fd] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-full bg-[#007cc2] text-white">
            <Users className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-lg font-black">Add from your squad</h3>
            <p className="text-sm text-slate-600">
              Tap the players who are travelling. They&apos;re added as Regular; change
              the class if someone is VIP.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-sm font-bold">
          <span className="rounded-full bg-white px-3 py-1.5 text-[#007cc2]">
            {selected} / {players.length} selected
          </span>
          {selected < players.length && (
            <button
              type="button"
              onClick={onSelectAll}
              className="rounded-lg px-3 py-1.5 text-[#007cc2] hover:bg-white"
            >
              Select all
            </button>
          )}
          {selected > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="rounded-lg px-3 py-1.5 text-slate-500 hover:bg-white"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {players.map((p) => {
          const on = p.id in classes;
          return (
            <li
              key={p.id}
              className={`rounded-2xl border-2 bg-white p-3 transition ${
                on ? "border-[#007cc2] shadow-sm" : "border-transparent hover:border-slate-200"
              }`}
            >
              <button
                type="button"
                onClick={() => onToggle(p)}
                aria-pressed={on}
                className="flex w-full items-center gap-3 text-left"
              >
                <span className="relative shrink-0">
                  {p.photoUrl ? (
                    <img src={p.photoUrl} alt="" className="size-12 rounded-full object-cover" />
                  ) : (
                    <span className="flex size-12 items-center justify-center rounded-full bg-slate-100 text-sm font-black text-slate-500">
                      {p.fullName.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  {on && (
                    <span className="absolute -bottom-1 -right-1 flex size-5 items-center justify-center rounded-full bg-[#007cc2] text-white ring-2 ring-white">
                      <Check className="size-3" strokeWidth={3} aria-hidden="true" />
                    </span>
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-bold">{p.fullName}</span>
                  <span className="block truncate text-xs text-slate-500">
                    {[p.jerseyNumber && `#${p.jerseyNumber}`, p.position].filter(Boolean).join(" · ") ||
                      "Player"}
                  </span>
                </span>
              </button>
              {on && (
                <select
                  aria-label={`Class for ${p.fullName}`}
                  value={classes[p.id]}
                  onChange={(e) => onClass(p, e.target.value)}
                  className="mt-3 w-full rounded-lg border border-[#007cc2] bg-white px-3 py-1.5 text-sm font-bold text-[#007cc2] outline-none focus:ring-4 focus:ring-[#007cc2]/15"
                >
                  {TRAVELLER_CLASSES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
