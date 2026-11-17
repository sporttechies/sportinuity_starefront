"use client";

import { useState } from "react";
import { DIAL_CODES, flagEmoji } from "../lib/constants";

const cls =
  "h-12 rounded-xl border border-slate-200 bg-white px-3 text-base outline-none transition focus:border-[#007cc2] focus:ring-4 focus:ring-[#007cc2]/15 disabled:opacity-70";

/**
 * Dial-code picker + number. Submits one hidden field `name` with the full
 * international number (e.g. "+254 712345678"), or "" when no number is typed.
 */
export default function PhoneField({
  name,
  defaultCountry = "KE",
  defaultValue = "",
  disabled,
}: {
  name: string;
  defaultCountry?: string;
  defaultValue?: string;
  disabled?: boolean;
}) {
  // Split a saved "+254 712345678" back into code + number.
  const saved = /^\+(\d{1,3})\s*(.*)$/.exec(defaultValue.trim());
  const savedIso = saved && DIAL_CODES.find(([, d]) => d === saved[1])?.[0];
  const [iso, setIso] = useState(
    savedIso || (DIAL_CODES.some(([c]) => c === defaultCountry) ? defaultCountry : "KE"),
  );
  const [number, setNumber] = useState(saved ? saved[2] : defaultValue);
  const dial = DIAL_CODES.find(([c]) => c === iso)?.[1] ?? "254";
  const digits = number.replace(/[^\d]/g, "");

  return (
    <div className="flex gap-2">
      <select
        aria-label="Country code"
        value={iso}
        onChange={(e) => setIso(e.target.value)}
        disabled={disabled}
        className={`${cls} w-[7.5rem] shrink-0`}
      >
        {DIAL_CODES.map(([code, d]) => (
          <option key={code} value={code}>
            {flagEmoji(code)} +{d}
          </option>
        ))}
      </select>
      <input
        type="tel"
        inputMode="tel"
        aria-label="Phone number"
        value={number}
        onChange={(e) => setNumber(e.target.value.replace(/[^\d ()-]/g, ""))}
        disabled={disabled}
        maxLength={16}
        placeholder="e.g. 712 345 678"
        className={`${cls} w-full min-w-0`}
      />
      <input type="hidden" name={name} value={digits ? `+${dial} ${digits}` : ""} />
    </div>
  );
}
