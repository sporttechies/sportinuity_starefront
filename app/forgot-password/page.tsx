"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import AuthCard from "../components/auth-card";
import { forgotTeamPassword } from "../lib/api";

const input = "h-12 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-base text-[#102331] outline-none transition focus:border-[#007cc2] focus:ring-4 focus:ring-[#007cc2]/15";
const button = "inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#007cc2] font-bold text-white transition hover:bg-[#006ba8] disabled:cursor-not-allowed disabled:opacity-60";

export default function ForgotPasswordPage() {
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError("");
    try { setDone((await forgotTeamPassword(String(new FormData(e.currentTarget).get("email") || "").trim())).message); }
    catch (err) { setError(err instanceof Error ? err.message : "Something went wrong"); }
    finally { setBusy(false); }
  }
  return (
    <AuthCard title="Forgot your password?">
      {done ? <p role="status" className="rounded-xl bg-green-50 p-4 text-sm font-semibold text-green-800">{done} The link works for 1 hour.</p> : (
        <form onSubmit={submit} className="space-y-4">
          <p className="text-sm text-slate-600">Enter the email you registered your team with and we&apos;ll send you a link to choose a new password.</p>
          <label className="block text-sm font-bold">Email<input name="email" type="email" required autoComplete="email" className={`${input} mt-1.5`} /></label>
          {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm font-medium text-red-700">{error}</p>}
          <button disabled={busy} className={button}>{busy ? "Sending…" : "Send reset link"}</button>
        </form>
      )}
      <p className="mt-5 text-center text-sm"><Link href="/team-login" className="font-bold text-[#17633e] hover:underline">Back to sign in</Link></p>
    </AuthCard>
  );
}
